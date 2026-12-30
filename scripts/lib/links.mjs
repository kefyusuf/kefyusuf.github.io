// Link names: pages write `link:<name>` and links.json holds the address.
// Everything here is pure, so the site build, the command and the tests share it.

const REFERENCE = /^link:([a-z0-9]+(?:-[a-z0-9]+)*)((?:[/?#].*)?)$/

/** Turns `link:go-rest-api/releases` into the full address. Other addresses pass through. */
export function resolveLink(href, links) {
  if (!href.startsWith('link:')) return href
  const match = REFERENCE.exec(href)
  if (!match) throw new Error(`"${href}" is not a valid link name`)
  const [, name, rest] = match
  if (!Object.hasOwn(links, name)) throw new Error(`"${href}" uses a name that links.json does not have`)
  return links[name] + rest
}

/** markdown-it plugin. `[](link:name)` with no text shows the address itself. */
export function linkNames(md, links) {
  md.core.ruler.push('link_names', (state) => {
    for (const block of state.tokens) {
      if (block.type !== 'inline' || !block.children) continue
      const children = []
      block.children.forEach((token, i) => {
        children.push(token)
        if (token.type !== 'link_open') return
        const href = token.attrGet('href')
        if (!href?.startsWith('link:')) return
        const address = resolveLink(href, links)
        token.attrSet('href', address)
        if (block.children[i + 1]?.type === 'link_close') {
          const text = new state.Token('text', '', 0)
          text.content = address.replace(/^https:\/\//, '')
          children.push(text)
        }
      })
      block.children = children
    }
  })
}

/** Resolves link names inside frontmatter values, such as the buttons of the home page. */
export function resolveDeep(value, links) {
  if (typeof value === 'string') return resolveLink(value, links)
  if (Array.isArray(value)) return value.map((item) => resolveDeep(item, links))
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolveDeep(item, links)]))
  }
  return value
}

/** Checks a new address without the network. Returns the address to store or throws the reason. */
export function checkAddress(name, address, links, allowedHosts) {
  if (!Object.hasOwn(links, name)) throw new Error(`"${name}" is not a known link. Known: ${Object.keys(links).join(', ')}`)
  if (typeof address !== 'string' || address.length > 500 || !/^[\x21-\x7e]+$/.test(address)) {
    throw new Error('the address must be 1 to 500 plain characters with no spaces')
  }
  let url
  try {
    url = new URL(address)
  } catch {
    throw new Error('this is not a full address')
  }
  if (url.protocol !== 'https:') throw new Error('the address must start with https://')
  if (url.username || url.password || url.port) throw new Error('the address must not hold a user name, a password or a port')
  if (!allowedHosts.includes(url.hostname)) {
    throw new Error(`"${url.hostname}" is not an allowed site. Allowed: ${allowedHosts.join(', ')}`)
  }
  if (address.includes('?') || address.includes('#')) throw new Error('the address must not have a ? or # part; pages add those themselves')
  const clean = url.href.replace(/\/+$/, '')
  if (/["'<>\\`()]/.test(clean)) throw new Error('the address holds a character that is not allowed')
  if (clean === links[name]) throw new Error('this is already the address of that link')
  return clean
}

/** Every distinct ending that pages add to a name, such as `/releases/latest`. */
export function usesOf(name, pages) {
  const uses = new Map()
  const pattern = new RegExp(`link:${name}(?![a-z0-9-])([/?#][^\\s)"'\`]*)?`, 'g')
  for (const { file, text } of pages) {
    for (const match of text.matchAll(pattern)) {
      const rest = (match[1] ?? '').replace(/#.*$/, '')
      if (!uses.has(rest)) uses.set(rest, new Set())
      uses.get(rest).add(file)
    }
  }
  return uses
}

/** Passes only if exactly the value of `name` differs between the two versions of links.json. */
export function assertOneChange(before, after, name) {
  const keys = (object) => JSON.stringify(Object.keys(object))
  if (keys(before) !== keys(after)) throw new Error('the list of link names changed')
  const changed = Object.keys(after).filter((key) => before[key] !== after[key])
  if (changed.length !== 1 || changed[0] !== name) throw new Error(`expected only "${name}" to change, got: ${changed.join(', ') || 'nothing'}`)
}
