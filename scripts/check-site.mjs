// Checks the built site in .vitepress/dist. Run `npm run build` first.
//   npm run check        page metadata, headings, internal links, anchors, assets, sitemap
//   npm run check:links  the same, plus external links (needs a network)
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const SITE = 'https://kefyusuf.github.io'
const dist = process.env.SITE_DIST ?? '.vitepress/dist'
const errors = []

if (!existsSync(join(dist, 'index.html'))) {
  console.error(`No build in ${dist}. Run "npm run build" first.`)
  process.exit(1)
}

const decode = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

const attrs = (tag) =>
  Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]))

const pages = new Map()
for (const file of readdirSync(dist, { recursive: true })) {
  if (!file.endsWith('.html')) continue
  const path = relative(dist, join(dist, file)).split(sep).join('/')
  const html = readFileSync(join(dist, file), 'utf8')
  const tags = [...html.matchAll(/<(a|img|link|meta|script)\b[^>]*>/g)].map((m) => ({
    name: m[1],
    ...attrs(m[0])
  }))
  pages.set(path, {
    html,
    tags,
    ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1])))
  })
}

const urlOf = (path) => `${SITE}/${path.replace(/(^|\/)index\.html$/, '$1')}`

// The file that GitHub Pages serves for a URL path, or undefined.
const resolveFile = (pathname) => {
  const path = decodeURIComponent(pathname).replace(/^\//, '')
  const candidates = path === '' || path.endsWith('/') ? [`${path}index.html`] : [path, `${path}.html`]
  return candidates.find((c) => existsSync(join(dist, c)) && statSync(join(dist, c)).isFile())
}

const seen = { title: new Map(), description: new Map() }
const external = new Map()

for (const [path, { html, tags, ids }] of pages) {
  const fail = (message) => errors.push(`${path}: ${message}`)

  if (path !== '404.html') {
    const metaValues = (key) =>
      [...html.matchAll(/<meta\b[^>]*>/g)]
        .map((m) => attrs(m[0]))
        .filter((a) => a.property === key || a.name === key)
        .map((a) => a.content)
    const one = (key) => {
      const values = metaValues(key)
      if (values.length !== 1 || !values[0]) fail(`expected one ${key}, found ${values.length}`)
      return values[0]
    }

    const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '')
    const description = one('description')
    for (const [kind, value] of Object.entries({ title, description })) {
      if (!value) fail(`no ${kind}`)
      else if (seen[kind].has(value)) fail(`same ${kind} as ${seen[kind].get(value)}`)
      else seen[kind].set(value, path)
    }

    const canonical = tags.filter((t) => t.name === 'link' && t.rel === 'canonical').map((t) => t.href)
    if (canonical.length !== 1 || canonical[0] !== urlOf(path)) fail(`canonical is ${canonical}, expected ${urlOf(path)}`)
    if (one('og:url') !== urlOf(path)) fail('og:url differs from the canonical URL')
    if (one('og:title') !== title) fail('og:title differs from the title')
    if (one('og:description') !== description) fail('og:description differs from the description')
    one('og:type')
    one('twitter:card')
    const image = one('og:image')
    if (!image?.startsWith(`${SITE}/`) || !resolveFile(new URL(image).pathname)) fail(`og:image not found: ${image}`)

    const headings = html.match(/<h1\b/g)?.length ?? 0
    if (headings !== 1) fail(`expected one h1, found ${headings}`)
  }

  for (const tag of tags) {
    const target = tag.href ?? tag.src
    if (!target || /^(mailto:|data:)/.test(target)) continue
    if (tag.name === 'img' && tag.alt === undefined) fail(`image without alt text: ${target}`)
    const url = new URL(target, urlOf(path))
    // Absolute links to this host can lead to the sites of other repositories, such as /tdd-project.
    const otherSite = tag.name === 'a' && target.startsWith(SITE) && !resolveFile(url.pathname)
    if (url.origin !== SITE || otherSite) {
      if (tag.name === 'a') external.set(url.href.replace(/#.*$/, ''), path)
      continue
    }
    const file = resolveFile(url.pathname)
    if (!file) {
      fail(`broken link or asset: ${target}`)
    } else if (tag.name === 'a' && url.hash.length > 1) {
      const targetIds = file === path ? ids : pages.get(file)?.ids
      if (!targetIds?.has(decodeURIComponent(url.hash.slice(1)))) fail(`missing anchor: ${target}`)
    }
  }
}

const sitemapFile = join(dist, 'sitemap.xml')
const listed = existsSync(sitemapFile)
  ? [...readFileSync(sitemapFile, 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]).sort()
  : []
const expected = [...pages.keys()].filter((p) => p !== '404.html').map(urlOf).sort()
if (listed.join() !== expected.join()) errors.push(`sitemap.xml lists ${listed.length} pages, expected ${expected.length}`)

if (process.argv.includes('--external')) {
  const queue = [...external]
  const warnings = []
  const worker = async () => {
    for (let item; (item = queue.pop()); ) {
      const [url, page] = item
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10_000) })
        await res.body?.cancel()
        // Only these mean that the page is gone. Other failures can be temporary or bot protection.
        if (res.status === 404 || res.status === 410) errors.push(`${page}: ${res.status} ${url}`)
        else if (!res.ok) warnings.push(`${res.status} ${url}`)
      } catch (error) {
        warnings.push(`${error.name} ${url}`)
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker))
  for (const warning of warnings) console.warn(`warning: could not confirm ${warning}`)
  console.log(`${external.size} external links requested`)
}

if (errors.length) {
  console.error(errors.map((e) => `error: ${e}`).join('\n'))
  process.exit(1)
}
console.log(`${pages.size} pages checked, no problems`)
