import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { walk } from './files.mjs'

export const COMMIT = /^[0-9a-f]{40}$/
const sha256 = (data) => createHash('sha256').update(data).digest('hex')

/** Marks a built site with its commit and lists what each page must look like once it is live. */
export function stamp(dist, commit) {
  if (!COMMIT.test(commit)) throw new Error('a full commit id is required')
  writeFileSync(join(dist, 'version.json'), JSON.stringify({ commit }) + '\n')
  const files = {}
  for (const { path, file } of walk(dist, (name) => !name.startsWith('.'), new Set())) files[file] = sha256(readFileSync(path))
  if (!files['index.html']) throw new Error('the built site has no index.html')
  return { commit, files }
}

const get = async (site, file) => {
  const response = await fetch(new URL(`${encodeURI(file)}?t=${Date.now()}`, site), {
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000)
  })
  return { status: response.status, body: Buffer.from(await response.arrayBuffer()) }
}

/** The commit that is live now, or null if the site does not say. Fails if the site cannot be asked. */
export async function liveCommit(site) {
  const { status, body } = await get(site, 'version.json')
  if (status === 404) return null
  if (status !== 200) throw new Error(`${site}version.json answered ${status}`)
  const { commit } = JSON.parse(body)
  if (!COMMIT.test(commit)) throw new Error('the live version.json does not hold a commit id')
  return commit
}

/** Waits until every file of the manifest is served exactly as built. Throws with what is still wrong. */
export async function verifyLive({ site, manifest, timeoutMs, intervalMs, log = console.log }) {
  const deadline = Date.now() + timeoutMs
  // version.json goes first: while it is old, asking for the rest only adds load.
  let pending = ['version.json', ...Object.keys(manifest.files).filter((file) => file !== 'version.json')]
  let problems = []
  for (;;) {
    problems = []
    const wrong = []
    for (const file of pending) {
      try {
        const { status, body } = await get(site, file)
        if (status !== 200) problems.push(`${file} answered ${status}`)
        else if (sha256(body) !== manifest.files[file]) problems.push(`${file} is not the version that was built`)
        else continue
      } catch {
        problems.push(`${file} could not be read`)
      }
      wrong.push(file)
      if (file === 'version.json') {
        wrong.push(...pending.filter((other) => other !== file))
        break
      }
    }
    if (wrong.length === 0) return
    pending = wrong
    if (Date.now() + intervalMs > deadline) break
    log(`Waiting: ${problems[0]}${problems.length > 1 ? ` and ${problems.length - 1} more` : ''}`)
    await new Promise((done) => setTimeout(done, intervalMs))
  }
  throw new Error(`The live check failed:\n${problems.join('\n')}`)
}

/** The one place that decides how a run ended. Inputs are the job results GitHub reports. */
export function outcome({ build, deploy, verify, rollback, drill }) {
  if (build !== 'success') return { ok: false, state: 'refused', message: 'A check failed before the deploy. The live site has not changed.' }
  if (deploy === 'success' && verify === 'success') return { ok: true, state: 'live', message: 'The new version is live and checked.' }
  if (rollback === 'success') {
    return drill
      ? { ok: true, state: 'drill-passed', message: 'Drill: the failed live check put the last good version back.' }
      : { ok: false, state: 'rolled-back', message: 'The new version failed. The last good version is live again and checked.' }
  }
  return { ok: false, state: 'needs-owner', message: 'The new version failed and the last good version could not be put back. Look at the site now.' }
}
