import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { outcome, stamp } from '../lib/release.mjs'
import { rehearse } from '../rehearse.mjs'

function site(text) {
  const dist = mkdtempSync(join(tmpdir(), 'dist-'))
  mkdirSync(join(dist, 'assets'))
  writeFileSync(join(dist, 'index.html'), text)
  writeFileSync(join(dist, 'assets', 'app.js'), `// ${text}`)
  return dist
}

test('a good deploy stays, a broken one goes back, a bad address changes nothing', () => rehearse(site('old'), site('new'), () => {}))

test('the stamp covers every file and refuses an empty build or a short commit id', () => {
  const dist = site('x')
  assert.deepEqual(Object.keys(stamp(dist, 'c'.repeat(40)).files), ['assets/app.js', 'index.html', 'version.json'])
  assert.throws(() => stamp(dist, 'abc123'))
  assert.throws(() => stamp(mkdtempSync(join(tmpdir(), 'dist-')), 'c'.repeat(40)))
})

test('only a checked live site or a passed drill counts as success', () => {
  const results = ['success', 'failure', 'cancelled', 'skipped']
  for (const build of results) for (const deploy of results) for (const verify of results) for (const rollback of results) for (const drill of [true, false]) {
    const { ok } = outcome({ build, deploy, verify, rollback, drill })
    const live = build === 'success' && deploy === 'success' && verify === 'success'
    const drilled = drill && build === 'success' && rollback === 'success'
    assert.equal(ok, live || drilled, JSON.stringify({ build, deploy, verify, rollback, drill }))
  }
  assert.equal(outcome({ build: 'failure' }).state, 'refused')
  assert.equal(outcome({ build: 'success', deploy: 'success', verify: 'failure', rollback: 'success' }).state, 'rolled-back')
  assert.equal(outcome({ build: 'success', deploy: 'failure', verify: 'skipped', rollback: 'failure' }).state, 'needs-owner')
})
