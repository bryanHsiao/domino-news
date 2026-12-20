/**
 * Audit every external URL in every published post — both `sources:`
 * frontmatter entries and inline body links.
 *
 * Catches the case where the daily-article generator picked a plausible-
 * looking HCL doc URL that returns HTTP 200 but is actually the SPA's
 * "Page Not Found" view. verifyUrl knows about this for help.hcl-software.com.
 *
 * Exit code is non-zero only when a URL is definitely dead (404, soft-404,
 * domain gone). URLs that gave no usable answer (timeout, 403, 429, 5xx…) are
 * listed as warnings and don't fail the run: on a GitHub runner most of those
 * are fine in a browser, and a check that is always red gets ignored. On
 * GitHub both lists also go to the run's summary page. Run via `npm run check:urls`
 * locally, or via the check-urls workflow on push / weekly schedule.
 */

import { existsSync } from 'node:fs';
import { appendFile, readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractMarkdownLinks, verifyAll, type UrlCheckResult } from './lib/verify-urls.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');
const POSTS_DIR = join(ROOT, 'src', 'content', 'posts');

interface UrlOrigin {
  url: string;
  postFile: string; // relative path
  where: 'sources' | 'inline';
}

async function collectUrls(): Promise<UrlOrigin[]> {
  const out: UrlOrigin[] = [];
  for (const lang of ['zh-TW', 'en'] as const) {
    const dir = join(POSTS_DIR, lang);
    if (!existsSync(dir)) continue;
    for (const f of await readdir(dir)) {
      if (!f.endsWith('.md') && !f.endsWith('.mdx')) continue;
      const rel = `${lang}/${f}`;
      // Normalise CRLF: on a Windows checkout the sources regex below would
      // otherwise match nothing and silently skip every sources: URL.
      const raw = (await readFile(join(dir, f), 'utf8')).replace(/\r\n/g, '\n');

      // sources: frontmatter URLs
      const sourcesBlock = raw.match(/^sources:\s*\n((?:\s+.*\n)+)/m)?.[1];
      if (sourcesBlock) {
        for (const m of sourcesBlock.matchAll(/^\s+url:\s*"?([^"\n]+?)"?\s*$/gm)) {
          out.push({ url: m[1].trim(), postFile: rel, where: 'sources' });
        }
      }

      // body inline markdown links — strip frontmatter first
      const bodyStart = raw.indexOf('\n---', 4);
      const body = bodyStart > 0 ? raw.slice(bodyStart + 4) : raw;
      for (const u of extractMarkdownLinks(body)) {
        out.push({ url: u, postFile: rel, where: 'inline' });
      }
    }
  }
  return out;
}

/** One entry per URL, listing the posts that use it. */
function report(results: UrlCheckResult[], origins: UrlOrigin[]): string {
  return results
    .map((r) => {
      const uses = origins
        .filter((o) => o.url === r.url)
        .map((o) => `    - [${o.where}] ${o.postFile}`);
      const why = [r.status || null, r.reason].filter(Boolean).join(' — ');
      return `  ${r.url}\n    ${why}\n${uses.join('\n')}`;
    })
    .join('\n');
}

async function writeGithubSummary(dead: string, unverified: string): Promise<void> {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (!file) return;
  const block = (title: string, body: string) =>
    body ? `### ${title}\n\n\`\`\`text\n${body}\n\`\`\`\n\n` : '';
  await appendFile(
    file,
    block('Dead links — fix these', dead) +
      block('Could not verify — check in a browser', unverified) ||
      'All URLs resolve.\n'
  );
}

async function main() {
  const origins = await collectUrls();
  const uniqueUrls = [...new Set(origins.map((o) => o.url))];
  console.log(
    `[check-urls] scanning ${uniqueUrls.length} unique URL(s) ` +
      `across ${origins.length} usage(s)...`
  );

  const results = await verifyAll(uniqueUrls);
  const deadList = results.filter((r) => r.verdict === 'dead');
  const unverifiedList = results.filter((r) => r.verdict === 'unverified');
  const dead = report(deadList, origins);
  const unverified = report(unverifiedList, origins);
  await writeGithubSummary(dead, unverified);

  if (unverifiedList.length > 0) {
    console.warn(
      `[check-urls] ⚠ ${unverifiedList.length} URL(s) could not be verified ` +
        `(not counted as broken — check in a browser):\n${unverified}`
    );
    if (process.env.GITHUB_ACTIONS) {
      console.log(
        `::warning title=check-urls::${unverifiedList.length} URL(s) could not be ` +
          `verified: ${unverifiedList.map((r) => r.url).join(' , ')}`
      );
    }
  }

  if (deadList.length > 0) {
    console.error(`[check-urls] ✗ ${deadList.length} dead URL(s):\n${dead}`);
    process.exit(1);
  }
  console.log(`[check-urls] ✓ no dead URLs. (${uniqueUrls.length} checked)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
