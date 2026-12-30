# Domino News — Project Conventions for Claude

This file pins down the editorial voice, infrastructure patterns, and
open decisions for this site so we don't re-derive them each session.
Update it whenever a convention solidifies or a decision is made.

**Procedural workflows live in skills, not here.** When the user asks
to draft a technical deep-dive article, invoke the
**`domino-news-tech-article`** skill (under `.claude/skills/`) — it
owns the step-by-step author flow (topic selection → research →
write → ship) and references the facts below. This file is the
reference; the skill is the workflow.

---

## Git commit conventions

This repo openly credits its AI tooling. **Every commit made by
Claude MUST end with the trailer:**

```
Co-Authored-By: Claude <noreply@anthropic.com>
```

Format requirements (per git trailer convention):
- Blank line between the commit message body and the trailer
- Exact casing `Co-Authored-By` (one of the few git-recognised
  trailers; `Co-authored-by` also works but stay consistent)
- Email `noreply@anthropic.com` is the Anthropic-published
  no-reply address — don't substitute a fake one

The trailer is symbolic — it won't show Claude in the GitHub
Insights → Contributors graph (Claude has no GitHub user account),
but it puts the credit in the commit log where anyone reading
`git log` can see it. The README's `## Built with` section is the
broader place for tooling credit.

---

## Research workflow (mandatory for any technical article)

Any technical article — LotusScript, Java, SSJS, Domino feature,
admin guide, release-note breakdown, news piece with technical
content — MUST go through this research chain. No exceptions for
"small" articles or "I already know this."

1. **NotebookLM first.** Invoke the `notebooklm` skill against the
   curated reference notebook for the domain (see "NotebookLM
   usage" below for the current notebook URLs). Ask one thorough
   question covering: what it is, how to instantiate / call /
   configure, key methods or steps, common pitfalls, sibling
   references. Capture verbatim quotes to back claims in the
   article.
2. **WebFetch where NotebookLM is thin.** When NotebookLM marks
   sections "Missing Information" (common for method-level
   syntax — the reference notebooks are class-level overviews),
   fall back to WebFetch on the specific HCL doc URL.
3. **Treat contradictions as red flags.** If NotebookLM and
   WebFetch disagree on a fact, investigate before writing — do
   not pick whichever sounds better.
4. **Don't fill gaps with guesses.** If both sources dry-hole on
   a key fact, flag it to the user rather than inventing. "Per
   general LotusScript knowledge" or "in my experience" without
   a citation is not acceptable in this site's articles.
5. **Leave a research-trail sidecar.** Every technical article
   records its source-verification trail in
   `research/<YYYY-MM-DD>-<slug>.md` — which NotebookLM notebook +
   the exact question asked + whether it answered, every WebFetch
   URL (verified non-404) + what it yielded, the contradiction
   check, and a verification checklist. Internal audit only (not
   published). See [`research/README.md`](research/README.md). This
   exists so "was this article actually source-verified?" always has
   an answer — added 2026-08 after a NotebookLM outage left that
   question unanswerable for a stretch of posts.

Applies regardless of: language (LS / Java / SSJS), article type
(class deep-dive / feature walk-through / news piece with
technical content), or how the request arrived (manual / salvage
/ cron). Exception: site infrastructure work (workflows, scripts,
schemas, build config) doesn't need this — code-level changes
verify themselves via build + tests.

If the domain has no NotebookLM notebook yet (e.g. a topic from a
Domino subsystem we haven't curated sources for), flag this to the
user up front. Do not proceed by going straight to WebFetch — that
loses the source-grounded citation chain.

---

## Editorial voice

- **No "AI-generated" framing.** About / welcome / site description
  read as "by a longtime Domino developer." Don't reintroduce GPT /
  Claude / consultant / two-model-pipeline language.
- **Identifiers stay English.** Class names, file names, command
  names, HCL UI labels — never translate (`NotesLLMRequest`,
  `dominoiq.nsf`, `Command document`, `GGUF`, `NSF`, `ACL`,
  `Readers field`, `updall -w`, etc.).
- **Domain jargon localises in zh posts.** Examples already done:
  `inference engine` → 推論引擎, `process boundary` → 行程邊界,
  `application layer` → 應用層, `context size` → 上下文大小,
  `concurrent requests` → 並行請求.
- **AI-domain acronyms get footnotes.** GGUF / LLM / embedding model /
  guard model are explained via markdown footnote `[^x]: ...`. Astro
  renders these with a 「註」 heading in zh, "Footnotes" in en, via
  the custom `rehypeLocaliseFootnotes` plugin in `astro.config.mjs`.
- **Section heading: TL;DR / 重點摘要.** When opening with a quick-
  summary section, zh uses `## 重點摘要`, en uses `## TL;DR`. Don't
  leave English internet shorthand untranslated in zh posts — same
  rule that applies to other domain jargon.
- **Evergreen cross-references — no time-relative phrasing in series
  articles.** When a multi-part series cross-links, use neutral
  phrasing that still reads right a year later: 「續篇 [X](url)」/
  「對比文 [X](url)」/ "the follow-up [X](url)" / "the comparison
  piece [X](url)" — never 「昨天 / 明天 / 今天」/ "yesterday's /
  tomorrow's / today's" / "earlier this week" / "day after." A reader
  arriving via search has no "yesterday" context; the article needs
  to stand on its own.
- **Humanizer pass before shipping.** Every article's prose (zh above
  all, en too) goes through the **`humanizer-zh-tw`** skill before it
  ships — it's the enforcement arm of the "No AI-generated framing"
  rule above. It flags the 24 AI tells (誇大象徵 / promotional 語言 /
  `-ing` 膚淺分析 / 模糊歸因 / 破折號過度 / rule-of-three 硬湊 / AI
  詞彙群聚 / 否定式排比 / 同義詞循環 / 罐頭正向結論 …) and scores on a
  5-dimension rubric (直接性 / 節奏 / 信任 / 真實 / 精煉). Apply with
  judgement: keep the earned first-person field-report voice, the
  concrete measured details, and deliberate em-dashes that carry a
  real aside; strip only the *unearned* tells. Never let it touch
  identifiers, HCL UI labels, or citation-backed claims. The
  `domino-news-tech-article` skill's Step 3 owns the procedural detail.

---

## Frontmatter conventions

Required: `title`, `description`, `pubDate`, `lang`, `slug`, `tags`,
`sources`. Optional: `cover`, `coverStyle`, `updatedDate`,
`relatedJava`, `relatedSsjs`, `draft`.

- **pubDate**: `YYYY-MM-DDT07:30:00+08:00` (= UTC `23:30Z` the previous
  day, aligned with `nightly-rebuild.yml` cron at 23:30 UTC so the
  post reveals itself in the same build that crosses its pubDate).
- **coverStyle**: written automatically by `backfill-covers.ts` — one
  of 18 style ids defined in `scripts/lib/cover-prompt.ts`. Don't set
  manually unless intentionally locking a style.
- **relatedJava / relatedSsjs**: cross-language class names.
  See "Cross-language linking strategy" below.
- **welcome.md is special**: cover is hand-picked (the domino-tile
  image), `coverStyle` is intentionally absent so the auto-sampling
  doesn't treat that style as taken.

---

## Tag conventions

Tags span 4 axes (PRODUCT / TECH / TOPIC / TYPE) — the full taxonomy
lives in `scripts/generate-article.ts` (`TAGS_*`) and the README. Pick
2–4 tags, ideally one per axis **that applies**. "That applies" is
load-bearing: don't force a tag on an axis just to fill it.

**TYPE tag — be precise, don't over-promise** (decided 2026-06-27):

- The TYPE axis is `Release Notes | Tutorial | News | Community`.
- **`Tutorial` ONLY when the article has runnable, follow-along
  examples** — a hands-on "do this, then this" arc the reader can
  actually execute.
- **A pure syntax / class / concept introduction (reference or
  explanation, no worked steps) leaves the TYPE tag BLANK.** The TECH
  tag (LotusScript / DQL / Formula / …) already signals what the piece
  is; a `Tutorial` tag on a reference piece over-promises, the same way
  an over-claiming title does.
- Litmus test: *"Does it walk the reader through doing something, with
  examples they could follow?"* Yes → `Tutorial`. No → no TYPE tag (or
  `Community` for an OpenNTF/ecosystem tool intro, `News` / `Release
  Notes` for those).
- Not retro-applied: ~55 existing posts use `Tutorial` as a catch-all
  instructional bucket. This rule is forward-looking; only re-tag old
  posts if/when you're already editing them. If "reference vs hands-on"
  starts mattering enough to want it visible, add a `Reference` TYPE
  tag to the taxonomy rather than stretching `Tutorial`.

---

## Inline-link diversity (validation)

`scripts/generate-article.ts:600+` enforces:

- zh body must have ≥ 2 inline links
- en body must have ≥ 2 inline links
- across zh+en, no single URL appears in ≥ 40% of inline links

Internal anchors (`/domino-news/posts/...`) don't count — only
`https?://` URLs are tallied.

**Target for human-written posts**: 3 inline links per language across
3 distinct URLs → 6 total / 3 URLs × 2 each = 33%.

---

## Cross-language linking strategy (LS / Java / SSJS)

**Plan C** (decided 2026-05-07):

- LotusScript articles get the deep treatment.
- Java and SSJS get their own articles **later**, only when there's
  a unique angle worth a deep dive.
- When writing an LS article, **always check** for the Java / SSJS
  equivalent class while researching, and record the names in
  frontmatter:

  ```yaml
  relatedJava: ["Session", "Database"]
  relatedSsjs: ["session", "database"]
  ```

  If no equivalent exists (e.g. `NotesHTTPRequest` has no Java
  counterpart in the Domino API), use an empty array `[]`.
- LS articles end with a short "## 同類別在其他語言" / "## What about
  Java and SSJS?" section listing those names + 1-line difference.
  Don't go deep — that's reserved for the future single-language piece.
- When a Java / SSJS post eventually lands, retrofit internal links
  back from the LS posts to the new piece.

### `/map/` 多語言地圖標記（coversClass / coversIsland / apiLang）

定於 2026-10-29（2026-10-30 加 Java 執行環境島與名稱換算）。`/map/`
的語言旗與外海島（XPages、Java 執行環境）直接讀**文章自己的
frontmatter**，寫新語言文時加幾行就自動長燈／進島，不必改中央 JSON。
完整架構與決策見 [`docs/map-3d-island-brief.md`](docs/map-3d-island-brief.md)
的「多語言架構」一節；三個欄位已加進 `src/content.config.ts` schema。

一句話決策規則：

> **這篇在講一個現有 Notes 類別嗎？** → `coversClass`（值＝
> `data/ls_classes.json` 的節點 id 如 `NotesStream`，或直接寫 Java 原名
> 如 `Stream`，會自動換算）＋ `apiLang`。
> **在講 XPages／網頁層、沒有對應類別嗎？**（scope variables、partial
> refresh、managed beans、sessionAsSigner、binding 生命週期…）→
> `coversIsland: "xpages"` ＋ `apiLang`。
> **在講 Java 專屬執行環境嗎？**（Factory／Thread／Exception／
> AgentContext／recycle）→ `coversIsland: "java-runtime"` ＋
> `apiLang: "java"`。
> **純跨切面概念、以上皆非** → 兩個都不設，先不上地圖。

- **名稱換算**（`scripts/lib/mapLanguages.ts` 的 `resolveClassId`）：
  不分大小寫，依序比對節點 id → `"Notes"`＋值 → 例外表（`LLMReq` →
  `NotesLLMRequest`、`LLMRes` → `NotesLLMResponse`）。所以 `Stream`、
  `DxlExporter`、`RichTextDoclink`、`NotesStream` 都對得到。
- **檢查方式**：stage 前跑 `npm run map-lang-report`。它也掃
  `_pending/{en,zh-TW}`，列出每個 Java 原名換算成哪個節點；有任何
  coversClass／coversIsland 值對不到就 exit 1。**刻意不在 content
  schema 擋**：build 不讀 `_pending/`，在 schema 擋會變成發布當天 deploy
  才失敗（同 YAML 空字串那次事故）。
- `apiLang` 是 `"java"` 或 `"ssjs"`；LS 文不設、維持現狀。一篇最多設
  `coversClass` 或 `coversIsland` 其一，只要設了其一就必須有 `apiLang`
  （schema 的 `superRefine` 會擋，違反時 build 直接失敗）。
- `coversClass` 可為單一字串或字串陣列（一篇同時教兩個類別時，如
  DXL 的 Exporter／Importer）。
- ⚠️ **別跟 `relatedJava` / `relatedSsjs` 搞混。** 那兩個欄位在 **LS 文**
  上、記的是「這個 LS 類別在 Java／SSJS 叫什麼」、URL 指回 **LS 文本身**；
  `coverage.ts` 的 `javaMentions` / `ssjsMentions` 是從它們建的，**不能**
  拿來當地圖燈號。`coversClass` / `coversIsland` 方向相反：掛在**獨立的
  Java／SSJS 文**上，由該文點亮對應節點／島的燈，是「累積方向」。

---

## Coverage tracker

Built 2026-05-07.

- **Source data**: `data/ls_classes.json` — cached from
  [OpenNTF/ls-classmap](https://github.com/OpenNTF/ls-classmap)'s
  `develop` branch (97 classes, each with `docUrl` plus full
  property/method/event lists, Apache 2.0). Refresh by re-running
  the curl in `data/README.md`.
- **`scripts/lib/coverage.ts`** — shared module that loads the class
  catalogue, scans `posts/en/*.md` (frontmatter `sources` URLs +
  body inline-link URLs), and matches against every class +
  prop + method + event docUrl. URL matching is by **filename
  basename only** (lowercased) so `dom_designer/14.0.0/...` posts
  match the catalogue's `14.5.1/...` paths.
- **`scripts/coverage-report.ts`** — CLI that wraps the module and
  emits `docs/coverage.md` (committed). Run with `npm run coverage`.
- **Cross-language tracker** (rewritten 2026-10-29 — the old version
  was inaccurate): the report now separates two distinct things, so
  the "gap" stays correct as single-language articles land.
  - **Dedicated articles** = a class that has its own Java / SSJS
    deep-dive, read from **`coversClass` + `apiLang` frontmatter** via
    `scripts/lib/mapLanguages.ts`. This is the authoritative "already
    written" signal (node-keyed, same data that lights the `/map/`
    islands' language lamps).
  - **Gap** = Java / SSJS counterparts an LS post points to via
    `relatedJava` / `relatedSsjs` (`coverage.ts`'s `javaMentions` /
    `ssjsMentions`) **minus** the dedicated ones — the natural pool of
    "topics worth a single-language deep-dive next." A `relatedJava`
    pointer alone is NOT an article; only `coversClass` + `apiLang`
    counts as written. (Counterpart names map to node ids by stripping
    the `Notes` prefix, case-insensitive, plus a tiny alias map in
    `coverage-report.ts` for the un-derivable ones like
    `LLMReq → NotesLLMRequest`.)
  - **The one maintenance rule**: when you write a Java / SSJS article,
    tag its frontmatter with `coversClass: "<node id>"` + `apiLang:
    java|ssjs` (or `coversIsland: "xpages"` + `apiLang` for a web-layer
    post with no back-end class). Do that and the tracker self-updates
    — the piece drops out of the gap on the next `npm run coverage`, no
    manual bookkeeping. Mistype a node id and the report flags it with a
    ⚠️. (Snapshot the day this landed: Java 8 written / 48 gap, SSJS 2
    written / 42 gap, 10 XPages-layer posts. Biggest single gaps:
    Java `Database`/`RichTextItem`/`EmbeddedObject`/`View`, SSJS
    `document`/`DominoQuery`/`database`.)
  - **Why it was wrong before**: the old matrix labelled *every*
    `relatedJava` / `relatedSsjs` mention "not yet written," so it kept
    listing `Session`, `Document`, `DateTime`, `DominoQuery`… as gaps
    long after those got their own Java articles — and topic selection
    reads this file, so the inflated gap actively misled it.

**Topic-selection workflow** — moved to the
`domino-news-tech-article` skill. The skill is mandatory reading
before drafting a new technical deep-dive; it handles the
coverage-driven selection logic, NotebookLM cross-check pattern,
the bilingual writing flow, and the ship sequence. This file
keeps just the *facts* the skill references.

### Known limitations (not bugs)

URL-based detection misses posts that don't link the *class* doc
specifically:

- `dql-getting-started` / `dql-pitfalls` cite `dql_syntax.html` /
  `dql_view_column.html` (the DQL syntax docs, not
  `H_NOTESDOMINOQUERY_CLASS.html`) — the report shows them as
  "covers nothing" even though they're obviously DQL pieces.
- `domino-iq` / `domino-iq-rag` cite admin docs under
  `domino/14.5.1/admin/...`, not the designer class doc
  `H_NotesLLMRequest_Class.html` — same blind spot.

Two ways to fix when this becomes annoying:

1. Add the relevant designer-class doc as one of the inline links
   in those articles (works retroactively).
2. Add a declarative `covers: ["NotesDominoQuery", ...]` frontmatter
   field. Schema + script change. More accurate but more bookkeeping.

Doing #2 if/when more posts hit this pattern.

---

## Scheduling pattern

### Overall pipeline at a glance

```mermaid
flowchart TD
    A["✍️ 寫雙語 draft<br/>(zh + en)"] --> B{pubDate<br/>在未來?}

    B -->|✅ Path A 預設| C["📂 _pending/<br/>git commit + push<br/>(stage commit)"]
    B -->|⚡ Path B salvage / urgent| D["📂 src/content/posts/<br/>git commit + push"]

    C --> E["⏰ 等到 pubDate 當天<br/>cron: 23:30 UTC<br/>= 07:30 Taipei"]

    E --> F["🤖 publish-pending.yml<br/>env: TZ=Asia/Taipei<br/>auth: PAT_FOR_PUBLISH"]

    F --> G["1. git mv _pending → posts/<br/>2. npm run coverage<br/>3. trigger backfill-covers.yml"]

    G --> H["🎨 backfill-covers.yml<br/>OpenAI gpt-image-1<br/>commit cover image"]

    G --> I["🚀 deploy.yml<br/>(triggered by promote push)"]
    H --> I
    D --> I

    I --> J["astro build + pagefind index<br/>→ deploy to GitHub Pages"]

    J --> K(["🌐 https://bryanhsiao.github.io/<br/>domino-news/posts/&lt;slug&gt;/"])

    style K fill:#0a0a0a,stroke:#fbbf24,stroke-width:3px,color:#fbbf24
    style C fill:#dbeafe,stroke:#1e40af
    style D fill:#fef3c7,stroke:#92400e
    style F fill:#dcfce7,stroke:#166534
    style H fill:#fef9c3,stroke:#854d0e
```

### Pending queue + daily promotion

Future-dated articles go into `_pending/{zh-TW,en}/` instead of
straight into `src/content/posts/`. A daily cron promotes them on
their release day. Two reasons:

1. **Activity stays distributed across the actual publish days.**
   Drafting bursts no longer collapse onto a single day with no
   commits landing on the days articles actually go live. Each
   article generates a "stage" commit on the day it was written
   plus a "promote" commit (plus a coverage-refresh commit) on
   the day it goes live.
2. **One canonical "is this published?" check** — Astro only sees
   files in `src/content/posts/`, so promotion = publishing. No need
   for the future-pubDate filter to do double duty as a hide-from-
   site mechanism for staged work.

**Author flow** for a future-dated article:

```
1. Write file to _pending/{zh-TW,en}/YYYY-MM-DD-slug.md
   (filename's YYYY-MM-DD is the intended release date)
2. git commit + git push       ← "stage" commit, draft day
3. Wait — `publish-pending.yml` cron fires at 23:30 UTC daily
   = 07:30 Taipei, picks up files whose filename date <= today,
   git-mv's them into src/content/posts/{zh-TW,en}/, commits,
   pushes, then refreshes docs/coverage.md as a second commit.
   ← "promote" + "coverage" commits, release day
4. The promote push triggers deploy.yml automatically.
```

**Manual trigger** (e.g. to publish today's piece without waiting):
`gh workflow run publish-pending.yml --ref main`.

**Timing gotcha — commit before the day's cron, or trigger it
manually.** The promotion cron fires only **once a day** (scheduled
23:30 UTC, but GitHub Actions routinely runs scheduled jobs late —
observed ~23:47 UTC ≈ **07:47 Taipei**). It promotes files whose
filename date ≤ today. So if you stage **today's** article *after*
that day's cron has already run, it will **not** auto-promote until
the *next* day's cron — i.e. a day late. **Robust rule: for ANY article whose pubDate is today, just run the
manual trigger after you commit — don't gamble on the cron.** The daily
cron fires once, and the authoritative test for "did I make it" is
whether the commit's **UTC** timestamp beats that day's ~23:46 UTC run —
NOT the wall-clock. (The sandbox's `TZ=Asia/Taipei date` has repeatedly
reported a time ~8h off from the real UTC clock, so it can't be trusted
to judge the window; check `date -u` or the commit's `%cI`, or simply
trigger manually and skip the guesswork.) Whenever you finish a same-day
piece, run `gh workflow run publish-pending.yml --ref main`.

Happened twice, same cause both times — the article was committed *after*
that day's ~23:46 UTC cron had already run, so it sat in `_pending` for a
day until manually promoted:
- 2026-08-19 (DRAPI part-1): committed hours into a long session, past
  the morning cron; manual trigger promoted it same-day.
- 2026-08-25 (Formula part-1): committed 02:59 UTC (the sandbox clock
  *said* 02:58 Taipei, but git's UTC timestamp — the real one — was 8/25
  02:59 UTC, ~3h AFTER the 8/24 23:46 UTC cron), so it missed and needed
  the manual trigger.
- 2026-08-27 (Formula text-functions, staged well in advance): a
  **different** failure mode — GitHub Actions **skipped the scheduled run
  entirely** on the night of 8/26. `gh run list --workflow=publish-pending.yml`
  jumped straight from the 8/25 23:49 UTC run to nothing on 8/26, so the
  8/27 file that had been correctly staged days earlier just never got
  promoted. Fixed by a manual trigger the next morning. **Lesson:
  future-staging is NOT fire-and-forget — GitHub can drop a scheduled cron
  altogether (not merely run it late), so a perfectly-staged article
  silently misses its day.** A skipped night isn't self-healing on time
  either: the next night's cron promotes it, but a day late.

**Because of the skip risk, sanity-check each morning's publish.** For any
article due "today", after ~08:00 Taipei confirm it actually went live —
`gh run list --workflow=publish-pending.yml --limit 3` should show a run
dated the previous ~23:46 UTC; if that run is missing, `gh workflow run
publish-pending.yml --ref main` immediately. Don't assume a staged file
promotes itself. (This is how the 8/27 miss was caught — the user noticed
the article wasn't up.)

**Past- or today-dated articles** (salvage scenarios, urgent
publishing) can still go straight to `src/content/posts/` + manual
`deploy.yml` trigger — the cron isn't required for those.

### Existing reveal infrastructure (still in place)

- `src/lib/posts.ts:34` filters out future-pubDate posts:
  `!data.draft && data.lang === lang && data.pubDate <= new Date()`.
  Still used as a defence-in-depth for any post in `src/content/posts/`
  with a future pubDate, though the pending-queue flow makes this
  rarely needed.
- `src/pages/[...page].astro` uses Astro's `paginate()` helper for the
  homepage. First page is `/`; subsequent pages live at `/2/`, etc.
- **`/posts/` is a single filterable page, not paginated** (changed
  2026-07 — see "All-posts category browser" below). `src/pages/posts/
  index.astro` + `src/pages/en/posts/index.astro` render every published
  post through `PostBrowser.astro`, which shows the total count and a
  tag-filter chip bar grouped by the four axes. Client-side single-select
  filtering, wired via `astro:page-load` so it survives view-transition
  navigation.
- **Homepage** has the hero (`/covers/welcome.webp`) + tagline only on
  page 1. pageSize for homepage: 9.
- **deploy.yml** triggers on every push to main, plus
  `nightly-rebuild.yml` at 23:30 UTC daily as a safety net so a future-
  scheduled post reveals itself even if no other commit lands that day.

### One-time setup for cron attribution

`publish-pending.yml` checks out with a `PAT_FOR_PUBLISH` secret so
the commits are attributed to your account (not `github-actions[bot]`).
To rotate or set up:

1. Settings → Developer settings → Personal access tokens →
   fine-grained, scope = `Contents: read/write` on this repo only
2. Repo Settings → Secrets and variables → Actions → new secret
   `PAT_FOR_PUBLISH` = the token value

### Local git config: prefer the ID-prefixed noreply email

Local commits in this repo should be authored as
`24813223+bryanHsiao@users.noreply.github.com` (ID-prefixed
noreply), not `bryanHsiao@users.noreply.github.com` (legacy form).

The ID-prefixed form is the modern default and is guaranteed to
attribute correctly to the GitHub account regardless of future
privacy-setting changes. **The legacy form happens to also count
on this account today** (verified via GraphQL on 2026-05-24 — all
16 commits made that day with the legacy email did get
contribution-graph credit), but that's not portable behaviour to
rely on — different account configurations treat the legacy form
differently.

To verify / set in this repo:

```bash
cd <repo>
git config user.email
# Expected: 24813223+bryanHsiao@users.noreply.github.com
git config user.email "24813223+bryanHsiao@users.noreply.github.com"
```

The `publish-pending.yml` workflow already uses the ID-prefixed
form (set during the GH007 fix on 2026-05-20). This was the only
divergence between the workflow and the local config.

### Cron commit timezone — `TZ=Asia/Taipei` is mandatory

The cron schedule fires at `30 23 * * *` UTC = 07:30 Taipei the
next day. By default the runner clock is UTC and git stamps
commits with `+0000`, so a commit timestamped
`2026-05-25 23:52 +0000` shows on **2026-05-25** in the GitHub
contribution graph — even though wall-clock Taipei was already
2026-05-26 07:52 by then. The green dot for "today's release"
silently lands on yesterday's slot.

Every workflow that makes commits sets `TZ: Asia/Taipei` at the
job level:

```yaml
jobs:
  publish:
    runs-on: ubuntu-latest
    env:
      TZ: Asia/Taipei
    steps:
      - ...
```

With this, the same commit gets stamped
`2026-05-26 07:52 +0800` and the contribution graph records on
2026-05-26 — matching the article's `pubDate` and the user's
local sense of "today".

Workflows that need this: `publish-pending.yml`,
`backfill-covers.yml`, `daily-article.yml`, `generate-hero.yml`.
Workflows that don't (because they don't commit): `deploy.yml`,
`check-urls.yml`, `nightly-rebuild.yml`.

### Diagnosing contribution graph issues — use GraphQL, not visual inspection

When a green dot is "missing", **don't guess from the graph
image** — the rendering can lag by tens of minutes and the
colour scale doesn't distinguish "0 commits" from "1 commit".
Query the actual contribution count via the GraphQL API:

```bash
gh api graphql -f query='
{
  user(login: "bryanHsiao") {
    contributionsCollection(from: "2026-05-24T00:00:00Z", to: "2026-05-27T00:00:00Z") {
      contributionCalendar {
        weeks {
          contributionDays {
            date
            contributionCount
            color
          }
        }
      }
    }
  }
}'
```

Sample output:

```json
{"date":"2026-05-26","contributionCount":1,"color":"#216e39"}
```

This was decisive on 2026-05-26: the visual graph suggested
several missing days, but GraphQL showed 5/24 actually had 16
contributions (deep green) and 5/25 had 3 (light green) — only
5/26 genuinely had 0. That refocused the investigation on the
cron-commit timezone issue (above) instead of chasing the wrong
"old email format doesn't count" hypothesis.

---

## Cover-image generation

- **18 visually-disjoint styles** in `scripts/lib/cover-prompt.ts`:
  photoreal-3d, oil-chiaroscuro, watercolor, pencil-sketch, bw-grain,
  paper-craft, low-poly-3d, risograph, collage, art-deco, ukiyo-e,
  stained-glass, claymation, pixel-art, embroidery, ink-wash,
  ligne-claire, aerial-photo (last 7 added 2026-12-15).
- **Subject clichés are banned too** (2026-12-15): most covers showed
  paper, drawers, funnels or conveyor belts whatever the style, so the
  prompt now rules those out.
- **`minimalist-mono` was removed 2026-12-15** — the site owner dislikes
  the look (a few isolated 3D props on a flat solid background). Don't
  add it back. Older posts still carry that `coverStyle`; regenerating
  one samples a new style from the pool.
- **Redo a single cover**: set `coverStyle` in both language files, push,
  then run `backfill-covers.yml` with `regen_slugs=<slug>`.
- **Sampling without replacement** against the 12 nearest
  posts by pubDate (`NEIGHBOUR_COUNT` in `backfill-covers.ts`). The newest
  post avoids the 12 before it. Keep this below the style pool size.
- `backfill-covers.ts` handles both new-post fill and `FORCE_REGEN=1`
  full regeneration.
- `generate-article.ts` (the daily AI flow) calls
  `loadRecentCoverStyles(12)` to seed the same exclusion window.

---

## Daily AI generation flow — current status

`scripts/generate-article.ts` runs nightly via `daily-article.yml`.
**It has been failing every day since 2026-05-01** — the model keeps
proposing topics with saturated source URLs and producing inline-link
diversity violations.

**Salvage workflow** — moved to the `domino-news-tech-article` skill
(step 0 entry point). The skill triggers when the user pastes an
"Article validation failed" message or asks to look at `_drafts/`.

**Patching the prompt** (open todo): both saturated-source and
inline-link-diversity failures could likely be reduced with stronger
prompt instructions, but we haven't done it yet.

---

## NotebookLM usage

- Skill location: `~/.claude/skills/notebooklm/`.

### Notebooks by domain — pick the right one for the research topic

| Domain | Notebook URL | Source URL list |
|---|---|---|
| **LotusScript** (class / method / property reference) | `https://notebooklm.google.com/notebook/bb543ae4-7f16-4048-aee2-93d31543543e` | (built-in, V14.0 reference) |
| **Java back-end API** (`lotus.domino.*`) | `https://notebooklm.google.com/notebook/99039350-51ae-4d0c-b79b-8d922e29697b` | [`data/notebook-urls-java.txt`](data/notebook-urls-java.txt) |
| **SSJS / XPages** (JavaScript and XPages reference) | `https://notebooklm.google.com/notebook/0c88f101-7fb7-4ce2-b35e-37a87d3547ec` | [`data/notebook-urls-ssjs.txt`](data/notebook-urls-ssjs.txt) |
| **Domino REST API** (DRAPI on opensource.hcltechsw.com) | `https://notebooklm.google.com/notebook/ba6f849d-c040-4f59-ad51-7fb145065180` | [`data/notebook-urls-rest-api.txt`](data/notebook-urls-rest-api.txt) |
| **Domino Admin** (server config / NRPC / certstore / Security) | `https://notebooklm.google.com/notebook/2e2b3510-0581-443a-9b82-10796613108d` | [`data/notebook-urls-admin.txt`](data/notebook-urls-admin.txt) |
| **Formula language / @functions** (@formula, @Functions/@Commands reference) | `https://notebook.google.com/notebook/88a36413-60b3-4884-b78d-726de79832d6` | [`data/notebook-urls-formula.txt`](data/notebook-urls-formula.txt) |
| **Domino IQ general** (overview) | `https://notebooklm.google.com/notebook/71d1e172-...` | (existing) |
| **Domino IQ RAG** (RAG-specific deep dive) | `https://notebooklm.google.com/notebook/79906842-...` | (existing) |

Source provenance for the 4 new notebooks: built 2026-05-19 from the
verified URL lists I researched 2026-05-10 (see commit history of
`data/notebook-sources.md` for the audit trail of how each URL was
discovered and sample-verified).

### Query pattern

- Ask a single thorough question that covers (1) what it is, (2) how
  to instantiate, (3) full method/property list, (4) version notes,
  (5) caveats, (6) a code example. Spend the per-question budget on
  one well-formed question rather than five small ones.
- The bilingual reference notebook (LS) often returns "Missing
  Information" for specific methods because the source files are
  class-level overviews — fall back to WebFetch on the specific HCL
  doc page when this happens. The 4 new notebooks have method-level
  pages, so Missing Information should be rarer.
- Run with `PYTHONIOENCODING=utf-8` on Windows to avoid CP950
  unicode errors.

### Chat-history pollution — symptom and repair

The `ask_question.py` script appends to the notebook's **server-side
chat history**, which accumulates across sessions. Once that history
grows (seen at ~10+ chat pairs), Gemini starts answering with content
from *earlier, unrelated* questions.

- **Symptom**: you ask about X and the answer is about Y — e.g. asked
  about `NotesGPS` / `NotesName` and got a reply about FTSearch
  constants. Cross-topic, answer-doesn't-match-question. (Observed
  2026-06-09 on the LS reference notebook: three queries in a row
  returned FTSearch text regardless of the question.)
- **When this happens, NotebookLM is effectively unusable** until the
  chat is cleared — for that session, fall back to WebFetch on the HCL
  doc pages and note it to the user.
- **Repair** (manual, via Claude-in-Chrome — needs the extension
  connected and an interactive Google login):
  1. Open the notebook URL in Chrome.
  2. In the 對話 / Chat panel header, click the **⋮** menu.
  3. Click **刪除對話記錄 / Delete chat history**, then confirm
     **刪除 / Delete** in the dialog.
  - This deletes ONLY the chat log, not the sources or the notebook.
    It is **irreversible**.
- **Authorisation: ASK BEFORE CLEARING.** This is an irreversible
  delete, so always confirm with the user before clicking the final
  Delete — do not clear chat history autonomously. (User decision,
  2026-06-09.)
- Not possible in headless / cron runs (no interactive browser); there
  the only option is WebFetch fallback + flag to the user.

---

## Open todos

- [x] `scripts/coverage-report.ts` implementation — built 2026-05-07.
- [x] Retrofit `relatedJava` / `relatedSsjs` frontmatter into the
  existing 18 LS-related published posts — done 2026-05-07.
- [ ] Add a declarative `covers:` frontmatter field once the URL-
  inferred coverage is missing too many obvious posts (currently
  4 false negatives — see Coverage tracker / Known limitations).
- [ ] Patch `generate-article.ts` prompt to reduce
  saturated-source / inline-link-diversity failures.
- [x] Reconsider `/posts/` `pageSize` — resolved 2026-07 by dropping
  pagination on `/posts/` entirely in favour of a single filterable
  page (`PostBrowser.astro`, count + axis-grouped tag filter).
- [ ] If Astro/remark adds a `footnoteLabel` per-page setting, replace
  the custom rehype plugin in `astro.config.mjs` with the built-in.

---

## Recent fixes worth remembering

- **Internal post links have exactly two shapes** (fixed 2026-12-30): zh
  `/domino-news/posts/<slug>/`, en `/domino-news/en/posts/<slug>/`. Astro
  doesn't rewrite body links, and two mistakes had piled up unnoticed —
  110 zh links as `/domino-news/zh-TW/posts/<slug>` (404 live) and 124 en
  links missing `/en/` (opened the Chinese page), plus one dead slug.
  `npm run check:links` (`scripts/check-internal-links.ts`) now checks
  format + slug existence across posts and `_pending/`; it runs on push via
  `check-internal-links.yml`, deliberately not in `deploy.yml`.

- **`_pending/` frontmatter is NOT validated by local `npm run build`.**
  Astro's content collection only reads `src/content/posts/`, so a broken
  frontmatter YAML in a staged `_pending/` file passes every local build —
  then fails the **deploy build on GitHub** the moment the cron promotes it
  into `posts/`, and the post silently never goes live. **Validate a staged
  file's frontmatter before committing** (parse the YAML block, or briefly
  copy it into `posts/`, build, and move it back). The specific trap that
  bit 2026-08-25: a **bare `""` (empty-string literal) inside a
  double-quoted YAML value** — e.g. `description: "… cache（""／NoCache）…"` —
  ends the string early ("bad indentation of a mapping entry"). Inside a
  `"..."` value, write an empty string as `\"\"`, or reword (the fix used
  「空字串」). The en version of the same post had `\"\"` and built fine; the
  zh had bare `""` and broke the whole deploy. (This is why a promoted
  8/25 sat un-deployed: manual promotion worked, but three successive
  deploys were cancelled/failed, the last on this YAML error — fixed by
  correcting the frontmatter and re-deploying.)
- **Timezone in dateLabel** (`src/pages/{,en/}posts/[slug].astro:31`):
  `toLocaleDateString` needs `timeZone: 'Asia/Taipei'` or it renders
  the day in the build host's UTC, off-by-one for `+08:00` posts
  before 08:00 local.
- **footnote section heading**: GFM hardcodes "Footnotes" — overridden
  per-language by `rehypeLocaliseFootnotes` in `astro.config.mjs`.
- **Cover style clustering**: the original 8-style pool had near-
  neighbours (editorial-flat / isometric-vector / risograph / paper-
  craft all collapsed visually into "flat illustration"). Replaced
  with 12 disjoint styles + sampling without replacement.

---

## check-urls — the link checker is structurally noisy; verify before you trust it

`scripts/check-post-urls.ts` + `scripts/lib/verify-urls.ts` scan every
external URL (`sources:` + inline) in every published post. Runs on push
and weekly via `check-urls.yml`.

**How to read a run (changed 2026-12-20).** Every URL gets one of three
verdicts, and the run's summary page on GitHub lists the last two:
- **dead** — 404/410/other 4xx, SPA soft-404, or the domain no longer
  resolves. **Only this turns the check red**, so red now means "fix it."
- **unverified** — timeout, refused connection, 5xx, 401/403/429. Shown as a
  warning; open it in a browser when convenient. A site that goes down but
  keeps its DNS entry lands here, so skim the list now and then.
- **ok**.

Before that change the check was red on every one of 14 runs in a row, on
links that were fine (archive.org's 429, focul.net's certificate failing on the runner),
which is how a real dead link gets missed.

**The load-bearing lesson (learned 2026-10-29, when every failure was red): a red "N broken URLs" is
NOT trustworthy — most of N is usually noise, but real dead links hide
inside it, so verify every flagged URL independently before changing
anything, and don't dismiss the whole batch either.** A run once reported
"22 broken"; the truth was ~6 genuinely dead + the rest false positives.

**Why it over-reports (four distinct false-positive modes):**
- **SPA soft-404 flakiness** — `help.hcl-software.com` (and IBM's old docs)
  return HTTP 200 with a "404 Page" / "cannot be displayed" title for dead
  routes; detection is title-based and the edge **intermittently serves the
  404 shell even for real pages**, so a local "✓ all resolve" can be a lucky
  pass. Don't trust a single clean local run.
- **Bot-block 403** — StackOverflow (Cloudflare) 403s every server-side
  fetch *even with a browser User-Agent*; the page is fine for humans.
- **Runner-IP rate-limits** — the GitHub Actions IP gets 403/429/`fetch
  failed` from hosts that serve a desktop fine, so **CI reports more broken
  than a local run** on the identical commit.
- **Slow sites / transient network** — a 7s page (panagenda) or a blip
  throws `fetch failed`.

**How to verify a flagged URL (don't guess):**
- `curl` with a real browser UA, hit it 3–5× for consistency.
- SPA hosts (HCL / IBM): check the `<title>` for `404`/`not found`/`cannot
  be displayed`, and have the user confirm in a real browser — a server-side
  check can't run the SPA's client JS. (The user clicking the link is the
  tiebreaker when curl and a local run disagree.)
- StackOverflow: use the StackExchange API
  (`api.stackexchange.com/2.3/questions/<id>?site=stackoverflow`), not curl.
- **Canonical source for correct HCL LotusScript doc URLs is
  `data/ls_classes.json`** — every class/method/prop has a `docUrl`. The
  daily generator sometimes invents plausible-but-wrong slugs (bare
  `H_EVALUATE_METHOD.html` vs the real `H_EVALUATE_METHOD_SESSION_COM.html`).

**Mitigations already in `verify-urls.ts` (added 2026-10-29):**
- `BOT_BLOCKED_HOSTS` set (currently `stackoverflow.com`): a 403/429 from
  these is treated as reachable, **but a 404 still fails** so a deleted page
  is still caught. Add more hosts here when a new Cloudflare-style blocker
  shows up.
- **Retry-on-transient** (`isTransient` + `verifyUrl` wrapper): status 0 /
  5xx / 429 are retried up to 3× with linear backoff; a 4xx (esp. 404) fails
  fast. This is what stops slow/flaky hosts from flapping the check red.
- **archive.org goes through its availability API** (added 2026-12-20):
  `web.archive.org` answers 429 to every Node fetch whatever the User-Agent,
  so `checkWaybackSnapshot` asks `archive.org/wayback/available` instead.
- **SPA soft-404s are retried** (added 2026-12-20) before being called dead.
- **CRLF** (fixed 2026-12-20): on a Windows checkout the `sources:` regex
  matched nothing, so local runs silently skipped about half the link usages.
- Also fixed a reporting bug that printed `b.o.status` (always `undefined`)
  instead of `b.status`, so the report now shows the real HTTP status — the
  thing that tells 404 (real) from transient (noise) apart.

**Real dead links fixed that round** (examples of what hides in the noise):
assono moved to the `blog.assono.de` subdomain and dropped `/en` (English
version gone — the surviving page is German); 4 HCL method pages had wrong
slugs; an IBM `SSVRGU_9.0.1/...` URL was retired (IBM sold Domino to HCL) →
same slug lives on `help.hcl-software.com`.
