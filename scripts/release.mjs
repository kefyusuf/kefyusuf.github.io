#!/usr/bin/env node
// The steps of a deploy that are not GitHub's own. Called by .github/workflows/publish.yml.
import { execFileSync } from 'node:child_process'
import { appendFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { readJson } from './lib/files.mjs'
import { liveCommit, outcome, stamp, verifyLive } from './lib/release.mjs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const inHistory = (older, newer) => {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', older, newer], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
const policy = readJson(new URL('../release.policy.json', import.meta.url))

const commands = {
  // Marks the built site and writes the manifest that the live check compares with.
  stamp({ dist, commit, manifest }) {
    const result = stamp(dist, commit)
    writeFileSync(manifest, JSON.stringify(result, null, 2) + '\n')
    console.log(`Stamped ${Object.keys(result.files).length} files as ${commit}`)
  },

  // Prints the commit to go back to: what the site says is live, or the parent if that version is unknown.
  async previous({ commit }) {
    const live = await liveCommit(policy.site)
    if (live && inHistory(live, commit)) {
      console.error(`Live now: ${live}`)
      return console.log(live)
    }
    const parent = git('rev-parse', `${commit}^1`)
    console.error(`${live ? `The live version ${live} is not in this history` : 'The live site has no version yet'}, using the parent: ${parent}`)
    console.log(parent)
  },

  async verify({ manifest }) {
    const expected = readJson(manifest)
    await verifyLive({
      site: policy.site,
      manifest: expected,
      timeoutMs: policy.liveCheckTimeoutSeconds * 1000,
      intervalMs: policy.liveCheckIntervalSeconds * 1000
    })
    console.log(`OK: ${policy.site} serves ${expected.commit}, all ${Object.keys(expected.files).length} files match`)
  },

  // Decides how the run ended, writes the record and fails the run unless it ended well.
  record({ out }) {
    const { env } = process
    const jobs = { build: env.BUILD, deploy: env.DEPLOY, verify: env.VERIFY, rollback: env.ROLLBACK }
    const result = outcome({ ...jobs, drill: env.DRILL === 'true' })
    const receipt = {
      standard: `${policy.standard}@${policy.version}`,
      state: result.state,
      commit: env.COMMIT,
      previous: env.PREVIOUS || null,
      change: env.CHANGE || null,
      by: env.GITHUB_ACTOR,
      at: new Date().toISOString(),
      run: `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`,
      jobs
    }
    writeFileSync(out, JSON.stringify(receipt, null, 2) + '\n')
    if (env.GITHUB_STEP_SUMMARY) {
      appendFileSync(env.GITHUB_STEP_SUMMARY, `## ${result.message}\n\n\`\`\`json\n${JSON.stringify(receipt, null, 2)}\n\`\`\`\n`)
    }
    console.log(result.message)
    if (!result.ok) process.exitCode = 1
  }
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries(['dist', 'commit', 'manifest', 'out'].map((name) => [name, { type: 'string' }]))
})
const command = Object.hasOwn(commands, positionals[0] ?? '') ? commands[positionals[0]] : null
if (!command) {
  console.error('Usage: node scripts/release.mjs stamp|previous|verify|record [--dist] [--commit] [--manifest] [--out]')
  process.exit(1)
}
try {
  await command(values)
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
