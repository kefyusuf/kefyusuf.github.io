#!/usr/bin/env node
// Plays a deploy against a web server on this machine, with the same code the real one uses.
// Usage: node scripts/rehearse.mjs <built old site> <built new site>
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setLink } from './links.mjs'
import { liveCommit, outcome, stamp, verifyLive } from './lib/release.mjs'

const listen = (handler) =>
  new Promise((done) => {
    const server = createServer(handler).listen(0, '127.0.0.1', () => done({ server, url: `http://127.0.0.1:${server.address().port}/` }))
  })

export async function rehearse(oldDist, newDist, log = console.log) {
  const work = mkdtempSync(join(tmpdir(), 'rehearsal-'))
  let live = null // the folder being served
  const { server, url: site } = await listen((request, response) => {
    const file = join(live, decodeURIComponent(new URL(request.url, 'http://x').pathname))
    if (!existsSync(file)) return response.writeHead(404).end()
    response.end(readFileSync(file))
  })
  const quick = { site, timeoutMs: 400, intervalMs: 50, log: () => {} }
  const passes = (manifest) => verifyLive({ ...quick, manifest }).then(() => 'success', () => 'failure')

  // The same order as publish.yml. `damage` breaks what the server received, not what was built.
  async function publish(commit, builds, damage = () => {}) {
    const previous = await liveCommit(site)
    const manifest = stamp(builds[commit], commit)
    const received = mkdtempSync(join(work, 'live-'))
    cpSync(builds[commit], received, { recursive: true })
    damage(received)
    live = received
    const jobs = { build: 'success', deploy: 'success', verify: await passes(manifest), rollback: 'skipped' }
    if (jobs.verify !== 'success') {
      const old = stamp(builds[previous], previous)
      live = builds[previous]
      jobs.rollback = await passes(old)
    }
    return outcome(jobs)
  }

  try {
    const [oldCommit, newCommit] = ['a'.repeat(40), 'b'.repeat(40)]
    const builds = { [oldCommit]: join(work, 'old'), [newCommit]: join(work, 'new') }
    cpSync(oldDist, builds[oldCommit], { recursive: true })
    cpSync(newDist, builds[newCommit], { recursive: true })
    stamp(builds[oldCommit], oldCommit)
    live = builds[oldCommit]

    const broken = await publish(newCommit, builds, (folder) => writeFileSync(join(folder, 'index.html'), 'half a page'))
    assert.equal(broken.state, 'rolled-back')
    assert.equal(await liveCommit(site), oldCommit)
    log('OK: a broken deploy went back to the last good version by itself')

    const lost = await publish(newCommit, builds, (folder) => rmSync(join(folder, 'version.json')))
    assert.equal(lost.state, 'rolled-back')
    log('OK: a deploy that never arrived went back too')

    const good = await publish(newCommit, builds)
    assert.equal(good.state, 'live')
    assert.equal(await liveCommit(site), newCommit)
    log('OK: a good deploy went live and every file matched')

    const root = join(work, 'root')
    cpSync('links.json', join(root, 'links.json'))
    cpSync('release.policy.json', join(root, 'release.policy.json'))
    const before = readFileSync(join(root, 'links.json'), 'utf8')
    const missing = async () => ({ state: 'bad', reason: 'answered 404' })
    for (const address of ['http://github.com/kefyusuf/x', 'https://example.com/x', 'https://github.com/kefyusuf/no-such-repo']) {
      await assert.rejects(setLink({ root, name: 'go-rest-api', address, probeAddress: missing, log: () => {} }))
    }
    assert.equal(readFileSync(join(root, 'links.json'), 'utf8'), before)
    log('OK: bad addresses were refused and nothing changed')
  } finally {
    server.close()
    server.closeAllConnections()
    rmSync(work, { recursive: true, force: true })
  }
}

if (process.argv[1] && import.meta.filename === process.argv[1]) await rehearse(process.argv[2], process.argv[3])
