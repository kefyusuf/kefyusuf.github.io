import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { readJson, readPages } from '../lib/files.mjs'
import { assertOneChange, checkAddress, linkNames, resolveDeep, resolveLink, usesOf } from '../lib/links.mjs'
import { probe } from '../lib/probe.mjs'
import { setLink } from '../links.mjs'

const links = { github: 'https://github.com/me', api: 'https://github.com/me/api', 'api-docs': 'https://me.dev/api' }
const hosts = ['github.com']

test('a name becomes its address, with whatever the page adds', () => {
  assert.equal(resolveLink('link:api', links), 'https://github.com/me/api')
  assert.equal(resolveLink('link:api/releases/latest', links), 'https://github.com/me/api/releases/latest')
  assert.equal(resolveLink('link:api#readme', links), 'https://github.com/me/api#readme')
  assert.equal(resolveLink('/about', links), '/about')
})

test('an unknown or malformed name stops the build', () => {
  for (const href of ['link:nope', 'link:', 'link:API', 'link:toString', 'link:api releases']) assert.throws(() => resolveLink(href, links))
})

test('frontmatter values are resolved at any depth and other values stay', () => {
  const date = new Date(0)
  assert.deepEqual(resolveDeep({ hero: { actions: [{ link: 'link:github' }] }, n: 1, date }, links), {
    hero: { actions: [{ link: 'https://github.com/me' }] },
    n: 1,
    date
  })
})

test('an empty link shows its address and a link with text keeps the text', () => {
  class Token {
    constructor(type) {
      this.type = type
      this.attrs = {}
    }
    attrGet(key) {
      return this.attrs[key]
    }
    attrSet(key, value) {
      this.attrs[key] = value
    }
  }
  const open = (href) => Object.assign(new Token('link_open'), { attrs: { href } })
  let rule
  linkNames({ core: { ruler: { push: (_, run) => (rule = run) } } }, links)
  const inline = { type: 'inline', children: [open('link:api'), new Token('link_close'), open('link:api'), Object.assign(new Token('text'), { content: 'code' }), new Token('link_close')] }
  rule({ Token, tokens: [inline] })
  assert.deepEqual(inline.children.filter((t) => t.type === 'text').map((t) => t.content), ['github.com/me/api', 'code'])
  assert.deepEqual(inline.children.filter((t) => t.type === 'link_open').map((t) => t.attrs.href), Array(2).fill('https://github.com/me/api'))
})

test('a wrong address is refused with its reason', () => {
  const refused = {
    'http://github.com/x': /https/,
    'https://evil.example/x': /not an allowed site/,
    'https://github.com.evil.example/x': /not an allowed site/,
    'https://github.com@evil.example/x': /user name/,
    'https://github.com:8443/x': /port/,
    'https://github.com/x?a=1': /\?/,
    'https://github.com/x y': /plain characters/,
    'https://github.com/x\nname=1': /plain characters/,
    'https://github.com/$(id)': /not allowed/,
    'javascript:alert(1)': /https/,
    'github.com/x': /full address/,
    '': /plain characters/,
    'https://github.com/me/api/': /already/
  }
  for (const [address, reason] of Object.entries(refused)) assert.throws(() => checkAddress('api', address, links, hosts), reason, address)
  assert.throws(() => checkAddress('nope', 'https://github.com/x', links, hosts), /not a known link/)
  assert.throws(() => checkAddress('constructor', 'https://github.com/x', links, hosts), /not a known link/)
  assert.equal(checkAddress('api', 'https://github.com/me/new/', links, hosts), 'https://github.com/me/new')
})

test('uses are found per ending and do not mix similar names', () => {
  const pages = [
    { file: 'a.md', text: '[x](link:api) [y](link:api/releases) [z](link:api-docs/one)' },
    { file: 'b.md', text: '      link: link:api\n[r](link:api#readme)' }
  ]
  assert.deepEqual([...usesOf('api', pages)].map(([rest, files]) => [rest, [...files]]), [['', ['a.md', 'b.md']], ['/releases', ['a.md']]])
})

test('the guard accepts one changed value and nothing else', () => {
  assertOneChange({ a: '1', b: '2' }, { a: '3', b: '2' }, 'a')
  for (const after of [{ a: '1', b: '2' }, { a: '3', b: '3' }, { a: '1', b: '3' }, { a: '3' }, { a: '3', b: '2', c: '1' }]) {
    assert.throws(() => assertOneChange({ a: '1', b: '2' }, after, 'a'))
  }
})

test('probe tells present, missing, robot-refusing and unreachable apart', async (t) => {
  let hits = 0
  const server = createServer((request, response) => {
    if (request.url === '/flaky') return response.writeHead(++hits < 2 ? 503 : 200).end()
    if (request.url === '/slow') return
    if (request.url === '/moved') return response.writeHead(302, { location: '/200' }).end()
    response.writeHead(Number(request.url.slice(1))).end()
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  t.after(() => (server.close(), server.closeAllConnections()))
  const at = `http://127.0.0.1:${server.address().port}`
  const state = async (path) => (await probe(at + path, { waitMs: 1, timeoutSeconds: 0.2 })).state
  assert.equal(await state('/200'), 'ok')
  assert.equal(await state('/flaky'), 'ok')
  assert.equal(await state('/404'), 'bad')
  assert.equal(await state('/500'), 'bad')
  assert.equal(await state('/403'), 'unsure')
  assert.equal(await state('/slow'), 'bad')
  assert.equal((await probe(at + '/moved')).finalAddress, at + '/200')
})

function project() {
  const root = mkdtempSync(join(tmpdir(), 'links-'))
  writeFileSync(join(root, 'links.json'), JSON.stringify(links, null, 2) + '\n')
  writeFileSync(join(root, 'release.policy.json'), JSON.stringify({ allowedLinkHosts: hosts, linkTimeoutSeconds: 1 }))
  mkdirSync(join(root, 'docs'))
  writeFileSync(join(root, 'docs', 'a.md'), '[r](link:api/releases)\ngit clone https://github.com/me/api.git\n')
  return root
}
const ok = async (address) => ({ state: 'ok', reason: 'answered 200', finalAddress: address })
const set = (root, probeAddress, log = () => {}) => setLink({ root, name: 'api', address: 'https://github.com/me/new', probeAddress, log })

test('set stores the address, gives the same bytes every time and names leftovers', async () => {
  const results = new Set()
  for (let i = 0; i < 20; i++) {
    const root = project()
    const lines = []
    await set(root, ok, (line) => lines.push(line))
    results.add(readFileSync(join(root, 'links.json'), 'utf8') + lines.join('\n'))
  }
  assert.equal(results.size, 1)
  assert.match([...results][0], /"api": "https:\/\/github.com\/me\/new"/)
  assert.match([...results][0], /docs\/a.md:2 still shows the old address/)
})

test('set changes nothing if any page under the new address is missing', async () => {
  const root = project()
  const missing = async (address) => (address.endsWith('/releases') ? { state: 'bad', reason: 'answered 404' } : ok(address))
  await assert.rejects(set(root, missing), /releases answered 404 \(used in docs\/a.md\)/)
  assert.deepEqual(readJson(join(root, 'links.json')), links)
})

test('set refuses an address that forwards to a site outside the list', async () => {
  const root = project()
  await assert.rejects(set(root, async () => ({ state: 'ok', reason: '', finalAddress: 'https://evil.example/' })), /another site/)
  assert.deepEqual(readJson(join(root, 'links.json')), links)
})

test('this site: every name resolves, and no page repeats an address from the list', () => {
  const siteLinks = readJson('links.json')
  const { allowedLinkHosts } = readJson('release.policy.json')
  for (const [name, address] of Object.entries(siteLinks)) checkAddress(name, address, { ...siteLinks, [name]: '' }, allowedLinkHosts)
  for (const { file, text } of readPages('.')) {
    for (const [, href] of text.matchAll(/(?:\]\(|\blink: )(link:[^)\s]*)/g)) resolveLink(href, siteLinks)
    for (const [, href] of text.matchAll(/(?:\]\(|\blink: '?)(https:[^)\s']+)/g)) {
      if (/\.svg$/.test(href)) continue
      const name = Object.keys(siteLinks).find((key) => {
        const rest = href.startsWith(siteLinks[key]) ? href.slice(siteLinks[key].length) : null
        return rest !== null && (/^([?#]|$)/.test(rest) || (rest.startsWith('/') && new URL(siteLinks[key]).pathname.split('/').length > 2))
      })
      assert.equal(name, undefined, `${file}: write link:${name} instead of ${href}`)
    }
  }
})
