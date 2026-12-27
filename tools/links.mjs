#!/usr/bin/env node
// Change a link of the site. See tools/README.md.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { assertOneChange, checkAddress, usesOf } from './lib/links.mjs'
import { readJson, readPages, walk } from './lib/files.mjs'
import { probe } from './lib/probe.mjs'

const usage = `Usage:
  node tools/links.mjs list                    show every link name and its address
  node tools/links.mjs set <name> <address>    check a new address and store it
  node tools/links.mjs guard <name>            pass only if that one link is the whole change
  node tools/links.mjs report <built site>     list outside links that do not answer (never fails)
  node tools/links.mjs compare <old site> <new site>   list outside links that differ between two builds`

export async function setLink({ root, name, address, probeAddress = probe, log = console.log }) {
  const file = join(root, 'links.json')
  const links = readJson(file)
  const policy = readJson(join(root, 'release.policy.json'))
  const next = checkAddress(name, address, links, policy.allowedLinkHosts)

  const pages = readPages(root)
  const uses = usesOf(name, pages)
  if (!uses.has('')) uses.set('', new Set())
  const problems = []
  for (const [rest, files] of uses) {
    const target = next + rest
    const result = await probeAddress(target, { timeoutSeconds: policy.linkTimeoutSeconds })
    if (result.state === 'ok' && !policy.allowedLinkHosts.includes(new URL(result.finalAddress).hostname)) {
      problems.push(`${target} leads to another site: ${new URL(result.finalAddress).hostname}`)
    } else if (result.state === 'bad') {
      problems.push(`${target} ${result.reason}${files.size ? ` (used in ${[...files].join(', ')})` : ''}`)
    } else {
      log(`${result.state === 'ok' ? 'OK' : 'WARNING'}: ${target} ${result.reason}`)
    }
  }
  if (problems.length) throw new Error(problems.join('\n'))

  const previous = links[name]
  writeFileSync(file, JSON.stringify({ ...links, [name]: next }, null, 2) + '\n')
  log(`Changed: ${name}\n  from ${previous}\n  to   ${next}`)
  for (const { file: page, text } of pages) {
    text.split('\n').forEach((line, i) => {
      if (line.includes(previous) && !line.includes('](')) log(`NOTE: ${page}:${i + 1} still shows the old address as plain text`)
    })
  }
  return { previous, next }
}

function guard(root, name) {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' })
  const status = git('status', '--porcelain', '--untracked-files=all').split('\n').filter(Boolean)
  if (status.length !== 1 || status[0].slice(3) !== 'links.json') throw new Error(`expected only links.json to change, got:\n${status.join('\n') || 'nothing'}`)
  assertOneChange(JSON.parse(git('show', 'HEAD:links.json')), readJson(join(root, 'links.json')), name)
  console.log(`OK: only "${name}" changed`)
}

/** Outside links of a built site, as `page address` lines in the order of the page. */
export function outsideLinks(dist) {
  const lines = []
  for (const { path, file } of walk(dist, (name) => name.endsWith('.html'), new Set())) {
    for (const [, href] of readFileSync(path, 'utf8').matchAll(/<a\b[^>]*\bhref="(https:\/\/[^"]+)"/g)) lines.push(`${file} ${href.replaceAll('&amp;', '&')}`)
  }
  return lines
}

function compare(oldDist, newDist) {
  const [before, after] = [outsideLinks(oldDist), outsideLinks(newDist)]
  const minus = before.filter((line) => !after.includes(line))
  const plus = after.filter((line) => !before.includes(line))
  console.log(`Outside links: ${before.length} before, ${after.length} after, ${minus.length} removed, ${plus.length} added`)
  for (const line of minus) console.log(`- ${line}`)
  for (const line of plus) console.log(`+ ${line}`)
}

async function report(root, dist) {
  const policy = readJson(join(root, 'release.policy.json'))
  const addresses = new Set(outsideLinks(dist).map((line) => line.split(' ')[1].replace(/#.*$/, '')))
  const queue = [...addresses].sort()
  const missing = []
  const worker = async () => {
    for (let address = queue.shift(); address; address = queue.shift()) {
      const result = await probe(address, { timeoutSeconds: policy.linkTimeoutSeconds, attempts: 2 })
      if (result.state === 'bad') missing.push(`${address} ${result.reason}`)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  console.log(`Outside links: ${addresses.size} checked, ${missing.length} not answering`)
  for (const line of missing.sort()) console.log(process.env.GITHUB_ACTIONS ? `::warning title=Outside link::${line}` : `WARNING: ${line}`)
}

async function main([command, ...args]) {
  const root = process.cwd()
  if (command === 'list' && args.length === 0) {
    for (const [name, address] of Object.entries(readJson(join(root, 'links.json')))) console.log(`${name.padEnd(28)} ${address}`)
  } else if (command === 'set' && args.length === 2) await setLink({ root, name: args[0], address: args[1] })
  else if (command === 'guard' && args.length === 1) guard(root, args[0])
  else if (command === 'report' && args.length === 1) await report(root, args[0])
  else if (command === 'compare' && args.length === 2) compare(...args)
  else throw new Error(usage)
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message === usage ? usage : `REFUSED, nothing was changed.\n${error.message}`)
    process.exit(1)
  })
}
