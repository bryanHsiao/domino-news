/**
 * URL liveness check. Returns one result per input URL, with a verdict:
 *   ok         — server returned a 2xx (or 3xx that resolved successfully)
 *   dead       — a definitive answer that the page is gone: 404/410 or
 *                another 4xx, an SPA soft-404, or a hostname that no longer
 *                resolves
 *   unverified — no usable answer: timeout, refused connection, 5xx, or the
 *                server turned the checker away (401/403/429). The page may
 *                be fine for a human, so it needs a look, not a red build.
 *
 * `ok` stays a plain boolean (true only for verdict `ok`) for callers that
 * want the strict reading, such as the generate-article source gate.
 *
 * Some sites refuse HEAD; we fall back to GET with a small range request.
 */

const TIMEOUT_MS = 12000;
const UA = 'domino-news-link-check/1.0 (+https://github.com/bryanHsiao/domino-news)';

export type UrlVerdict = 'ok' | 'dead' | 'unverified';

export interface UrlCheckResult {
  url: string;
  status: number;
  ok: boolean;
  verdict: UrlVerdict;
  reason?: string;
}

/** A single attempt, before the verdict is worked out. */
interface Attempt {
  url: string;
  status: number;
  ok: boolean;
  reason?: string;
  /** Network error code from Node, e.g. ENOTFOUND, ECONNREFUSED. */
  code?: string;
  soft404?: boolean;
}

/** Statuses that mean "not telling you", as opposed to "not here". */
const NO_ANSWER_STATUSES = new Set([401, 403, 408, 425, 429]);

export function classify(r: Attempt): UrlVerdict {
  if (r.ok) return 'ok';
  if (r.soft404) return 'dead';
  // The domain itself is gone. (A temporary resolver failure is EAI_AGAIN.)
  if (r.code === 'ENOTFOUND') return 'dead';
  if (r.status === 0 || r.status >= 500 || NO_ANSWER_STATUSES.has(r.status)) {
    return 'unverified';
  }
  return 'dead';
}

/**
 * fetch() reports every network problem as "fetch failed" and hides the
 * useful part in err.cause, so dig that out for the report.
 */
function failedAttempt(url: string, err: unknown): Attempt {
  if (err instanceof Error && err.name === 'AbortError') {
    return { url, status: 0, ok: false, reason: `timed out after ${TIMEOUT_MS / 1000}s` };
  }
  const cause = err instanceof Error ? (err.cause as { code?: string } | undefined) : undefined;
  const code = cause?.code;
  const message = err instanceof Error ? err.message : String(err);
  return { url, status: 0, ok: false, code, reason: code ? `${message}: ${code}` : message };
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(tid);
  }
}

/**
 * Hosts that serve a single-page app: every URL returns HTTP 200 with the
 * SPA shell. If the route doesn't match a real document, the SPA renders a
 * "Page Not Found" view inside that 200 — soft 404. We need to GET the body
 * and check the title to know if it's a real page.
 *
 * help.hcl-software.com is the headline offender (HCL Domino docs). Add
 * other SPAs here when we cite them.
 */
const SPA_HOSTS_NEED_TITLE_CHECK = new Set(['help.hcl-software.com']);
const SPA_404_TITLE_PATTERNS: RegExp[] = [
  /404\s*Page/i, // HCL: "<title>HCL Software 404 Page</title>"
  /Page\s*Not\s*Found/i,
];

/**
 * Hosts behind bot protection (e.g. StackOverflow via Cloudflare) that
 * refuse non-browser requests with 403/429 no matter the User-Agent — the
 * page is fine for real visitors, but an automated checker can never see it.
 * For these hosts a 403/429 is treated as reachable instead of broken. A 404
 * is still broken, so a genuinely deleted page (e.g. a removed SO question)
 * is still caught. Match is exact-host or any subdomain.
 */
const BOT_BLOCKED_HOSTS = new Set(['stackoverflow.com']);
const BOT_BLOCK_STATUSES = new Set([403, 429]);

function isBotBlockedHost(host: string): boolean {
  return [...BOT_BLOCKED_HOSTS].some(
    (h) => host === h || host.endsWith(`.${h}`)
  );
}

async function deepCheckSpa404(url: string): Promise<Attempt> {
  const headers = { 'User-Agent': UA, Accept: 'text/html,*/*' };
  try {
    const res = await fetchWithTimeout(url, {
      method: 'GET',
      redirect: 'follow',
      headers,
    });
    if (res.status >= 400) {
      return { url, status: res.status, ok: false };
    }
    const body = await res.text();
    const titleMatch = body.match(/<title>([^<]+)<\/title>/i);
    const title = titleMatch?.[1]?.trim() ?? '';
    const isSoft404 = SPA_404_TITLE_PATTERNS.some((re) => re.test(title));
    if (isSoft404) {
      return {
        url,
        status: res.status,
        ok: false,
        soft404: true,
        reason: `SPA soft-404 (page title: "${title}")`,
      };
    }
    return { url, status: res.status, ok: true };
  } catch (err) {
    return failedAttempt(url, err);
  }
}

/**
 * web.archive.org answers 429 to every Node fetch, however slowly we ask, so
 * retrying never helps. Ask the Wayback Machine's public availability API
 * whether it holds a snapshot of the page instead. "No snapshot" is reported
 * as unverified (status 0), not dead: the API sometimes returns an empty
 * list for pages it does have.
 */
async function checkWaybackSnapshot(url: string): Promise<Attempt | null> {
  const m = url.match(/^https?:\/\/web\.archive\.org\/web\/(\d{4,14})[a-z_]*\/(.+)$/i);
  if (!m) return null;
  const [, timestamp, original] = m;
  const api =
    `https://archive.org/wayback/available?url=${encodeURIComponent(original)}` +
    `&timestamp=${timestamp}`;
  try {
    const res = await fetchWithTimeout(api, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    });
    if (!res.ok) {
      return { url, status: res.status, ok: false, reason: 'Wayback availability API error' };
    }
    const data = (await res.json()) as {
      archived_snapshots?: { closest?: { available?: boolean; status?: string } };
    };
    const snap = data.archived_snapshots?.closest;
    if (snap?.available && snap.status === '200') return { url, status: 200, ok: true };
    return { url, status: 0, ok: false, reason: 'Wayback availability API lists no snapshot' };
  } catch (err) {
    return failedAttempt(url, err);
  }
}

async function verifyUrlOnce(url: string): Promise<Attempt> {
  // SPA hosts need a body-level check because every path returns 200.
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    /* fall through to normal check */
  }
  if (SPA_HOSTS_NEED_TITLE_CHECK.has(host)) {
    return deepCheckSpa404(url);
  }
  const wayback = await checkWaybackSnapshot(url);
  if (wayback) return wayback;

  const headers = { 'User-Agent': UA, Accept: '*/*' };
  try {
    let res = await fetchWithTimeout(url, {
      method: 'HEAD',
      redirect: 'follow',
      headers,
    });
    // Some servers (esp. notes domino HTTP) reject HEAD with 404/405.
    if (res.status === 404 || res.status === 405 || res.status === 403) {
      res = await fetchWithTimeout(url, {
        method: 'GET',
        redirect: 'follow',
        headers: { ...headers, Range: 'bytes=0-1023' },
      });
    }
    const ok = res.status >= 200 && res.status < 400;
    // Bot-protected hosts return 403/429 to any non-browser fetch; can't be
    // verified programmatically, so treat those statuses as reachable. A 404
    // from them is still a real broken link and falls through to ok=false.
    if (!ok && BOT_BLOCK_STATUSES.has(res.status) && isBotBlockedHost(host)) {
      return {
        url,
        status: res.status,
        ok: true,
        reason: `${res.status} from bot-protected host; not machine-verifiable, assumed reachable`,
      };
    }
    return {
      url,
      status: res.status,
      ok,
    };
  } catch (err) {
    return failedAttempt(url, err);
  }
}

const MAX_ATTEMPTS = 3;
const RETRY_BASE_MS = 500;

/**
 * A failure is transient (worth retrying) when the server never gave a
 * definitive answer: a network/TLS error or timeout (status 0), a 5xx, or a
 * 429 rate-limit. An SPA soft-404 is retried too, because HCL's edge now and
 * then serves the 404 shell for a real page. A real 4xx — above all a 404 —
 * is a definitive answer and is NOT retried, so a genuinely dead link still
 * fails fast. This is what
 * stops slow or momentarily-flaky hosts (a 7s webinar page, an HCL SPA edge
 * that intermittently serves its 404 shell, a rate-limited CI runner IP)
 * from flapping the check red on links that are actually fine.
 */
function isTransient(r: Attempt): boolean {
  return r.soft404 === true || r.status === 0 || r.status >= 500 || r.status === 429;
}

/**
 * Verify a URL, retrying transient failures with a short linear backoff.
 * Returns as soon as the URL resolves or fails definitively.
 */
export async function verifyUrl(url: string): Promise<UrlCheckResult> {
  let last: Attempt = { url, status: 0, ok: false };
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    last = await verifyUrlOnce(url);
    if (last.ok || !isTransient(last)) return toResult(last);
    if (attempt < MAX_ATTEMPTS) {
      await new Promise((r) => setTimeout(r, RETRY_BASE_MS * attempt));
    }
  }
  return toResult({
    ...last,
    reason: `${last.reason ?? `HTTP ${last.status}`} (after ${MAX_ATTEMPTS} attempts)`,
  });
}

function toResult(r: Attempt): UrlCheckResult {
  return { url: r.url, status: r.status, ok: r.ok, verdict: classify(r), reason: r.reason };
}

export function extractMarkdownLinks(markdown: string): string[] {
  const found = new Set<string>();
  const re = /\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/g;
  let m;
  while ((m = re.exec(markdown)) !== null) {
    found.add(m[1]);
  }
  return Array.from(found);
}

export async function verifyAll(urls: string[]): Promise<UrlCheckResult[]> {
  // Concurrency 5 to be polite.
  const queue = [...new Set(urls)];
  const results: UrlCheckResult[] = [];
  const inflight: Promise<void>[] = [];
  const next = async () => {
    const u = queue.shift();
    if (!u) return;
    const r = await verifyUrl(u);
    results.push(r);
    await next();
  };
  for (let i = 0; i < Math.min(5, queue.length); i++) inflight.push(next());
  await Promise.all(inflight);
  return results;
}
