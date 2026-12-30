// Ties each rule of standards/deploy.md to the step that applies it.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { readJson } from '../lib/files.mjs'

const read = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const workflows = Object.fromEntries(readdirSync('.github/workflows').map((name) => [name, read(`.github/workflows/${name}`)]))
const { 'publish.yml': publish, 'deploy.yml': deploy, 'change-link.yml': change } = workflows
const job = (workflow, name) => workflow.match(new RegExp(`^  ${name}:\\n((?:(?:    .*)?\\n)+)`, 'm'))?.[1] ?? assert.fail(`no job ${name}`)
const inOrder = (text, ...parts) => {
  let at = 0
  for (const part of parts) {
    const next = text.indexOf(part, at)
    assert.ok(next >= 0, `missing or out of order: ${part}`)
    at = next + part.length
  }
}

const checks = {
  'change-form'() {
    const options = change.match(/options:.*\n((?: {10}- .*\n)+)/)[1].match(/[a-z0-9][a-z0-9-]*(?=\n)/g)
    assert.deepEqual(options, Object.keys(readJson('links.json')))
  },
  'input-check': () => inOrder(job(change, 'change'), 'links.mjs set "$LINK" "$ADDRESS"', 'npm run build', 'git push'),
  'change-guard': () => inOrder(job(change, 'change'), 'npm run build', 'links.mjs guard "$LINK"', 'git push'),
  'pinned-versions'() {
    assert.match(read('.nvmrc'), /^\d+\.\d+\.\d+\n$/)
    for (const [name, text] of Object.entries(workflows)) {
      for (const [, action] of text.matchAll(/uses: (\S+)/g)) assert.match(action, /^\.\/|@[0-9a-f]{40}$/, name)
      assert.doesNotMatch(text, /npm (install|i)\b|node-version:/, name)
    }
  },
  'build-and-tests'() {
    inOrder(job(publish, 'build'), 'npm test', 'npm ci', 'npm run build', 'npm run check\n', 'upload-pages-artifact')
    assert.match(job(publish, 'deploy'), /needs: build\n/)
    assert.doesNotMatch(read('.vitepress/config.mts'), /ignoreDeadLinks/)
    for (const text of Object.values(workflows)) assert.doesNotMatch(text, /continue-on-error/)
  },
  'link-report': () => inOrder(job(publish, 'build'), 'npm run build', 'npm run check:links ||'),
  'main-only'() {
    for (const text of [job(deploy, 'publish'), job(change, 'change')]) assert.match(text, /if: github\.ref == 'refs\/heads\/main'/)
    for (const [name, text] of Object.entries(workflows)) {
      if (!['deploy.yml', 'change-link.yml', 'publish.yml'].includes(name)) assert.doesNotMatch(text, /deploy-pages|publish\.yml|pages: write/, name)
    }
  },
  'single-queue'() {
    for (const text of [deploy, change]) assert.match(text, /^concurrency:\n  group: pages\n  cancel-in-progress: false$/m)
  },
  'live-check': () => inOrder(job(publish, 'verify'), 'needs: [build, deploy]', 'release.mjs verify'),
  rollback() {
    const text = job(publish, 'rollback')
    assert.match(text, /if: always\(\) && needs\.build\.result == 'success' && \(needs\.deploy\.result != 'success' \|\| needs\.verify\.result != 'success'\)/)
    inOrder(text, 'needs.build.outputs.previous', 'npm ci', 'npm run build', 'upload-pages-artifact', 'deploy-pages', 'release.mjs verify')
    assert.match(job(change, 'undo'), /git revert/)
  },
  record() {
    const text = job(publish, 'record')
    assert.match(text, /needs: \[build, deploy, verify, rollback\]\n    if: always\(\)/)
    inOrder(text, 'release.mjs record', 'upload-artifact')
  }
}

const rule = /^  - id: ([a-z-]+)\n    stage: [a-z ]+\n    level: (MUST|SHOULD)\n    statement: (.+)\n    why: .+\n    check: \{kind: automated, name: ([a-z-]+)\}$/gm
const standard = read('standards/deploy.md')
const rules = [...standard.matchAll(rule)].map(([, id, level, statement, check]) => ({ id, level, statement, check }))

test('every rule is well formed, unique and has a check, and every check has a rule', () => {
  assert.equal(rules.length, standard.match(/^  - id:/gm).length)
  assert.equal(new Set(rules.map(({ id }) => id)).size, rules.length)
  for (const { id, level, statement } of rules) assert.ok(statement.includes(level), `${id} does not say ${level}`)
  assert.deepEqual(rules.map(({ check }) => check).sort(), Object.keys(checks).sort())
})

test('the site follows the version of the standard it names', () => {
  const policy = readJson('release.policy.json')
  assert.ok(standard.includes(`\nid: ${policy.standard}\n`) && standard.includes(`\nversion: ${policy.version}\n`))
})

for (const { id, check } of rules) test(`rule ${id}`, () => checks[check]?.())

test('form input reaches the shell only through the environment', () => {
  for (const [name, text] of Object.entries(workflows)) {
    for (const [, script] of text.matchAll(/run: (\|\n(?: {10,}.*\n?)+|.*)/g)) assert.doesNotMatch(script, /\$\{\{/, name)
  }
})
