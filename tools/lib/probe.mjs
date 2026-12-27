// Asks an address whether it is there. Same rules for a new link and for the link report.

/**
 * ok      the address answered normally
 * unsure  the site answered but refuses automated visitors (401, 403, 429)
 * bad     missing, broken, or no answer after the retries
 */
export async function probe(address, { timeoutSeconds = 15, attempts = 3, waitMs = 2000, fetcher = fetch } = {}) {
  let reason = ''
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) await new Promise((done) => setTimeout(done, waitMs))
    try {
      const response = await fetcher(address, {
        redirect: 'follow',
        headers: { 'user-agent': 'link-check' },
        signal: AbortSignal.timeout(timeoutSeconds * 1000)
      })
      await response.body?.cancel()
      const { status } = response
      if (response.ok) return { state: 'ok', reason: `answered ${status}`, finalAddress: response.url || address }
      if ([401, 403, 429].includes(status)) return { state: 'unsure', reason: `answered ${status}, so a robot cannot tell if it is there` }
      reason = `answered ${status}`
      if (status < 500) break // a missing page does not come back by asking again
    } catch (error) {
      reason = error.name === 'TimeoutError' ? 'did not answer in time' : 'could not be reached'
    }
  }
  return { state: 'bad', reason }
}
