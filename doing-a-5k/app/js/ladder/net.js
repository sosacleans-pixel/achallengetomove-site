/* Small retry helper for data loads. A one-off 503 or a dropped connection should not break the app.
 * Retries network errors, 429 and 5xx (up to `tries` attempts, waits of 400 ms then 1200 ms). A 4xx answer is final:
 * it is returned at once, so a locked file (401, 403) or a missing file (404) never loops.
 * Returns the last Response (which may still be a 5xx) or throws the last network error. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function fetchRetry(doFetch, { tries = 3, base = 400, sleep = wait } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await doFetch();
      if (r.ok || (r.status < 500 && r.status !== 429)) return r;
      last = r;
    } catch (e) {
      last = e;
    }
    if (i < tries - 1) await sleep(base * 3 ** i);
  }
  if (last instanceof Error || !last?.status) throw last;
  return last;
}
