import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const SKIP = new Set(['node_modules', '.git', 'dist', 'cache', 'scripts', 'standards', 'public', 'previous'])

export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))

export function walk(root, keep, skip = SKIP) {
  const found = []
  const visit = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue
      const path = join(directory, entry.name)
      if (entry.isDirectory()) visit(path)
      else if (keep(entry.name)) found.push(path)
    }
  }
  visit(root)
  return found.sort().map((path) => ({ path, file: relative(root, path).split(sep).join('/') }))
}

/** The site's own source files that can hold a link. */
export const readPages = (root) =>
  walk(root, (name) => name.endsWith('.md') || name === 'config.mts').map(({ path, file }) => ({ file, text: readFileSync(path, 'utf8') }))
