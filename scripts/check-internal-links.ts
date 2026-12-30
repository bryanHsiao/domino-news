/**
 * Internal-link format check for every post body.
 *
 * The site has two post URL shapes and nothing else:
 *   zh-TW  /domino-news/posts/<slug>/
 *   en     /domino-news/en/posts/<slug>/
 *
 * Astro does not rewrite internal links, so a wrong shape ships as-is. Two
 * kinds of mistake had piled up before this check existed (fixed 2026-12-30):
 *   - 110 zh links written as /domino-news/zh-TW/posts/<slug> -> 404 live
 *   - 124 en links written as /domino-news/posts/<slug>/ (missing /en/) ->
 *     page opens, but English readers land on the Chinese article
 *
 * Rules (each violation is printed as file:line and makes the run exit 1):
 *   1. No locale segment other than `en` right after /domino-news/
 *      (catches zh-TW, zh, zh-tw, en-US, tw, ...).
 *   2. A zh-TW post links to zh posts (/domino-news/posts/...), an en post
 *      links to en posts (/domino-news/en/posts/...).
 *   3. The linked slug exists in that language's posts — published
 *      (src/content/posts/<lang>/) or staged (_pending/<lang>/), matched on
 *      the frontmatter `slug:` field, not the filename.
 *
 * Warning only (does not fail): a published post linking to a slug that is
 * still only in _pending/ — that link 404s until the target is promoted.
 *
 * Covers _pending/ too: the site build never reads it, so this is the check to
 * run before staging. Run: npm run check:links
 */

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

type Lang = 'zh-TW' | 'en';
const LANGS: Lang[] = ['zh-TW', 'en'];
const ROOT = process.cwd();
const SOURCES = [
  { dir: 'src/content/posts', pending: false },
  { dir: '_pending', pending: true },
];

interface PostFile {
  file: string; // repo-relative, forward slashes
  lang: Lang;
  pending: boolean;
  slug: string | null;
  text: string;
}

async function listMarkdown(dir: string): Promise<string[]> {
  try {
    return (await readdir(path.join(ROOT, dir)))
      .filter((n) => n.endsWith('.md') || n.endsWith('.mdx'))
      .map((n) => `${dir}/${n}`);
  } catch {
    return []; // folder may not exist (e.g. empty _pending/en)
  }
}

function frontmatterSlug(text: string): string | null {
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return null;
  const m = fm[1].match(/^slug:\s*["']?([^"'\r\n]+?)["']?\s*$/m);
  return m ? m[1].trim() : null;
}

async function loadPosts(): Promise<PostFile[]> {
  const posts: PostFile[] = [];
  for (const { dir, pending } of SOURCES) {
    for (const lang of LANGS) {
      for (const file of await listMarkdown(`${dir}/${lang}`)) {
        const text = await readFile(path.join(ROOT, file), 'utf8');
        posts.push({ file, lang, pending, slug: frontmatterSlug(text), text });
      }
    }
  }
  return posts;
}

// Anything that looks like a locale code: zh, tw, zh-TW, en-US, zh-Hant ...
const LOCALE_LIKE = /^[a-z]{2}(?:-[A-Za-z]{2,4})?$/;
const LINK = /\/domino-news\/[^\s)"'<>\]`]*/g;
const POST_LINK = /^\/domino-news\/(?:(en)\/)?posts\/([^/#?]+)/;

async function main(): Promise<void> {
  const posts = await loadPosts();

  const published: Record<Lang, Set<string>> = { 'zh-TW': new Set(), en: new Set() };
  const staged: Record<Lang, Set<string>> = { 'zh-TW': new Set(), en: new Set() };
  for (const p of posts) {
    if (p.slug) (p.pending ? staged : published)[p.lang].add(p.slug);
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  let checked = 0;

  for (const p of posts) {
    const lines = p.text.split(/\r?\n/);
    lines.forEach((line, i) => {
      for (const [url] of line.matchAll(LINK)) {
        checked++;
        const where = `${p.file}:${i + 1}`;
        const first = url.split('/')[2] ?? '';

        if (first !== 'en' && LOCALE_LIKE.test(first)) {
          errors.push(`${where}  ${url}\n    -> 沒有 /${first}/ 這種路徑；zh 用 /domino-news/posts/<slug>/，en 用 /domino-news/en/posts/<slug>/`);
          continue;
        }

        const m = url.match(POST_LINK);
        if (!m) continue; // /domino-news/map, /post-images/, /en/ home, ...
        const targetLang: Lang = m[1] ? 'en' : 'zh-TW';
        const slug = m[2];

        if (targetLang !== p.lang) {
          const fixed = p.lang === 'en'
            ? url.replace('/domino-news/posts/', '/domino-news/en/posts/')
            : url.replace('/domino-news/en/posts/', '/domino-news/posts/');
          errors.push(`${where}  ${url}\n    -> ${p.lang} 文章連到 ${targetLang} 版；應為 ${fixed}`);
          continue;
        }

        if (!published[targetLang].has(slug)) {
          if (staged[targetLang].has(slug)) {
            if (!p.pending) {
              warnings.push(`${where}  ${url}\n    -> 目標 slug 還在 _pending/${targetLang}/，上線前這個連結會 404`);
            }
          } else {
            errors.push(`${where}  ${url}\n    -> 找不到 slug「${slug}」（src/content/posts/${targetLang}/ 與 _pending/${targetLang}/ 的 frontmatter 都沒有）`);
          }
        }
      }
    });
  }

  for (const w of warnings) console.warn(`⚠️  ${w}`);
  for (const e of errors) console.error(`❌ ${e}`);
  console.log(
    `\n掃了 ${posts.length} 個檔案、${checked} 個站內連結：${errors.length} 個錯誤、${warnings.length} 個警告。`,
  );
  if (errors.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
