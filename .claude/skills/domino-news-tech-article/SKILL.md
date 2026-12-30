---
name: domino-news-tech-article
description: |
  Use this skill for any technical-deep-dive article work on the Domino News site (the repo at bryanhsiao/domino-news) — both fresh authoring AND salvaging failed daily-article drafts. The skill owns the end-to-end workflow: coverage-driven topic selection (must run `npm run coverage` first to consult docs/coverage.md), NotebookLM cross-check via the curated HCL Domino LotusScript Reference notebook, bilingual zh-TW + en writing with the site's editorial conventions (footnotes for AI acronyms, jargon localisation, identifier preservation), the inline-link diversity rule, the frontmatter schema including relatedJava / relatedSsjs cross-language fields, a MANDATORY independent-model fact-check review (content-pipeline step 6) that re-fetches the official docs and hard-gates ship (a blank review_model in the sidecar blocks the commit), the salvage flow for rejected drafts in `_drafts/`, and the commit + push + backfill-covers ship sequence. Trigger this skill when the user mentions writing, drafting, "I want to write about", scheduling, or planning a Domino IQ / LotusScript / DQL / Notes class article, when they ask "what should I write next", when they ask for a deep-dive on a specific class or method, AND ALSO trigger when the user pastes an "Article validation failed" error message, asks to salvage a draft from `_drafts/`, mentions a failed cron, or refers to attempt1 / attempt2 files — those are all entry points into this same workflow. Do NOT use this skill for news articles (release notes, OpenNTF tool intros, ecosystem updates) or site infrastructure changes — those follow different flows documented in CLAUDE.md.
---

# Domino News — Technical Deep-Dive Author Workflow

This skill captures the workflow for writing **technical deep-dive
articles** on the Domino News site. Project-level facts (editorial
voice details, frontmatter schema reference, validation thresholds,
scheduling pattern, recent fixes) live in `CLAUDE.md` at the repo
root and are auto-loaded; this skill owns the **procedural
sequence** — what order to do things, what scripts to run, where to
fall back when one research source comes up short.

## When to use this skill

**Use it for**:

- **New technical deep-dive** — a piece on a specific LotusScript /
  Java / SSJS class, a method or property within one, a feature
  like DQL or Domino IQ, or a multi-class architectural walk-through.
- **Salvaging a failed daily-article draft** — when the user pastes
  an "Article validation failed" message, mentions a failed cron, or
  asks to recover something from `_drafts/`. The salvage path is
  documented in step 0 below — it shares steps 2–6 with the new-
  article path.

The output in either case is a bilingual `Tutorial`-tagged post.

**Skip it for**:

- **News articles** (release notes, OpenNTF tool intros, ecosystem
  updates). They don't tie to a specific class in the catalogue, so
  the coverage tracker step doesn't apply. Write them with the
  standard editorial conventions in CLAUDE.md but skip the steps
  here.
- **Site infrastructure** (workflows, scripts, schemas, layout).
  Those don't go through this pipeline at all.

## The two entry points at a glance

```
NEW ARTICLE                               SALVAGE
1. select   → npm run coverage            0. assess  → which attempt is worth saving
2. research → NotebookLM + WebFetch       2. research → re-confirm facts via NotebookLM
3. write    → zh+en, humanizer,           3. rewrite → fix the validation reason,
              獨立審查(pipeline 第6步), 標題              humanizer, 獨立審查, 標題
4. validate → npm run build               4. validate → npm run build
5. ship     → 🚫 step-6 gate, then        5. ship     → 🚫 step-6 gate, then
              Step 5 — two paths                        Step 5 — two paths
6. refresh  → auto (Path A) or manual     6. refresh  → manual + clean _drafts/
```

⚠️ **The 獨立審查 (independent review) in step 3 is the content pipeline's
step 6, and it is a HARD ship gate** — a blank `review_model` in the sidecar
blocks the commit in step 5. See "獨立審查 — pipeline 第 6 步" under Step 3.
(Note the two numbering schemes: this skill's own steps are 0–6; the content
pipeline shown on `/how-its-made` is 1–9, where pipeline step 6 = 獨立審查
and this skill's "Step 6" = coverage refresh. They are different sixes.)

Steps 2–6 are shared. Step 0 (salvage assessment) and step 1 (topic
selection) are mutually exclusive — the salvage path already has a
topic, and the new path doesn't yet have a draft. Each section
below is read in order whichever path you're on.

**Step 5 ship has two paths** depending on the post's pubDate:
- **Future date (default)** → write to `_pending/{zh-TW,en}/`,
  push, then the daily `publish-pending.yml` cron promotes on
  release day, refreshes coverage, and triggers cover generation
  automatically.
- **Today- or past-dated** (salvage / urgent publish) → write to
  `src/content/posts/` directly, push, trigger backfill-covers +
  deploy manually, refresh coverage manually.

---

## Step 0 — Salvage assessment (only if the user came in with a failed cron)

**Trigger signals** (this section applies):

- User pastes an `Article validation failed:` message.
- User says "the daily article failed", "救一下今天的", "the cron
  hit `<error>`", "看看 _drafts 裡有什麼", or names attempt1 /
  attempt2.
- `_drafts/` contains files dated within the last day or two that
  haven't been processed yet.

The daily-article workflow (`scripts/generate-article.ts`) writes
each rejected draft to `_drafts/<YYYY-MM-DD>-attempt{1,2}-<slug>.md`
in both languages. Each file has a leading HTML comment noting the
validation errors, e.g.:

```
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: ...
  - Saturated source URL: ...
attempt: 2
slug: notes-acl
-->
```

### Assessment criteria — which attempt to save (if any)

For each attempt, judge against these in order. **Stop at the first
NO**.

1. **Is the topic worth keeping?**
   - If the rejection was *only* validation-mechanical
     (inline-link diversity, frontmatter format) — YES, salvage.
   - If the rejection was *saturated source URL* AND the article's
     subject is the same one already covered (e.g. another piece
     on the same Nomad release) — NO, drop it. The site doesn't
     need duplicate coverage.
   - If the rejection was *saturated source URL* but the article's
     subject is genuinely different from the saturating post (just
     happens to cite an overlapping URL), it can sometimes be
     salvaged by switching the source URL — judgement call.
2. **Is the topic relevant to the site?**
   - LotusScript / Java / SSJS / Domino feature / OpenNTF project —
     yes.
   - Generic AI / web dev — drop it (the model wandered off).
3. **Is the content factually trustworthy?**
   - The model often invents method signatures / class behaviour.
     Don't trust the draft as written — assume every fact needs
     re-confirming.

If both attempts fail any criterion, drop both and tell the user
"both attempts aren't salvageable today" — that's a fine outcome.
Then clean the drafts (`rm _drafts/<YYYY-MM-DD>-*`) and move on.

### Once you've picked the salvage candidate

- Skip step 1 (topic selection) — the topic is already chosen.
- Go to step 2 (research) and **re-research from scratch** — do not
  trust the draft's "facts" without NotebookLM + WebFetch
  confirmation. The whole point of the salvage flow is to replace
  the model's first-pass output with a verified rewrite.
- The eventual rewrite reuses the draft's title and slug only as
  starting points; expect to revise the title, restructure the
  body, and fix every validation issue end-to-end.
- In step 6 (refresh), also delete the salvaged attempt's `_drafts/`
  files (and any stale attempts that won't be saved) so the dir
  doesn't accumulate cruft.

---

## Step 1 — Topic selection (new article only)

The site has a coverage tracker. `data/ls_classes.json` is OpenNTF's
catalogue of all 97 LotusScript classes; `docs/coverage.md` is the
rolling report of which classes the site has already written about,
matched by URL filename basename so 14.0.0 vs 14.5.1 path
differences don't matter.

**Sequence**:

```bash
npm run coverage          # refreshes docs/coverage.md
```

Then open `docs/coverage.md` and read the
**`## ⨯ Uncovered classes`** table. That's the canonical pool of
"classes we haven't written about yet." Currently 81 / 97 untouched.

**Selection priority** (in order of preference):

1. **0%-coverage categories first.** Going zero-to-one in a category
   that has nothing yet is more valuable than adding the fifth post
   in an already-covered category. Categories currently at 0% in
   the latest report: UI, Admin, Session, Calendar, GPS, DominoIQ,
   Composite Apps. Pick from these whenever feasible.
2. **Group thin classes into a trio.** Some catalogue entries are
   intentionally small — `NotesGPSCoordinates` is essentially
   `lat`/`long` and not enough for a 1500-word piece. Their
   sibling-class group can become one article (e.g. "the GPS trio:
   `NotesGPS` / `NotesGPSCoordinates` / `NotesGPSPosition`").
   Don't pad a thin class.
3. **Method or property deep-dive on a covered class.** Even though
   `NotesStream` is "covered" by an earlier post, its multi-byte
   `Position` semantics or the BOM-on-`WriteText` quirk could each
   stand on their own.

**Anti-patterns** to avoid:

- Picking a class because it's mentioned in a recent HCL blog or
  forum post — that's the daily-article workflow's job, not yours.
  Stay disciplined to the catalogue.
- Picking a class that's already been deeply covered when 81 are
  still untouched.

---

## Step 2 — Research

Two-pronged: **NotebookLM** for the structured summary, then
**WebFetch** for the syntax-level gaps.

### NotebookLM cross-check

The site has a curated NotebookLM notebook of HCL Domino 14.0
LotusScript Reference content:

```
https://notebooklm.google.com/notebook/bb543ae4-7f16-4048-aee2-93d31543543e
```

Use the `notebooklm` skill's `ask_question.py` script. On Windows
prefix with `PYTHONIOENCODING=utf-8` to avoid CP950 unicode errors
when the model returns emoji.

**Question pattern** — ask **one thorough question** covering all
of these dimensions in a single request (the notebook charges per
session, so spend the budget on one well-formed question rather
than five small ones):

1. What the class is and the problem it solves
2. How to instantiate it (typically a `NotesSession.CreateXxx`)
3. Full property list — names, read/write, types, one-line role
4. Full method list — names, parameters, returns, one-line role
5. Version notes — when introduced, COM support, deprecation
6. Caveats / gotchas / known bugs
7. A real LotusScript code example showing a complete workflow
8. Java and SSJS counterpart class names (for the cross-language
   pointer section + the `relatedJava` / `relatedSsjs` frontmatter)

### Fallback when NotebookLM is thin

The reference notebook holds class-level overviews but not the
individual method or property pages. When the answer comes back
with **"Missing Information"** for syntax-level details (parameter
types, return types, complete code samples), fall back to WebFetch
on the specific HCL doc URL.

**HCL doc URL patterns** (14.0 designer help):

```
Class page:    https://help.hcl-software.com/dom_designer/14.0.0/basic/H_<CLASS>_CLASS.html
Method page:   .../H_<METHOD>_METHOD_<CLASS>.html  or  H_<METHOD>_METHOD.html
Property page: .../H_<PROPERTY>_PROPERTY_<CLASS>.html
```

The class page lists hyperlinks to all its method and property
pages — fetch the class page first, ask WebFetch to extract the
hyperlink list, then drill into the specific pages you need.

**Variants worth knowing**:
- Some class names use double-underscore: `H_NOTES_HTTPREQUEST_CLASS.html`
  (note `NOTES_HTTPREQUEST`, not `NOTESHTTPREQUEST`). Verify by
  fetching first; 404s are common and the patterns vary.
- Admin-side features (Domino IQ, server config) live under
  `domino/14.5.1/admin/...` not `dom_designer/...`.

### What to record while researching

- **Verbatim quotes** from official docs — cite them as evidence in
  the article. Readers trust direct quotes over paraphrase.
- **Java + SSJS counterpart class names**, for `relatedJava` /
  `relatedSsjs` frontmatter. Even if no equivalent exists (e.g.
  `NotesHTTPRequest` has no Java Domino-API counterpart), record `[]`
  — that's a useful framing for the cross-language section.
- **Non-obvious version constraints** ("introduced in Release 6, not
  supported in COM").
- **Official code examples** worth lightly adapting.

---

## Step 3 — Writing

Bilingual: zh-TW + en. They're not literal translations — write
each one naturally in its target language. Same structure, same
facts, but the prose flows in the language being written.

The detailed editorial conventions live in `CLAUDE.md` under
"Editorial voice" and "Frontmatter conventions". Highlights to
keep in mind:

- **Identifiers stay English** — class names, file names, HCL UI
  labels (`NotesXxx`, `dominoiq.nsf`, `GGUF`, `NSF`, `ACL`,
  `Readers field`, `updall -w`, `Command document`, etc.). Readers
  searching the official docs need them in canonical form.
- **Localise everyday jargon, keep identifiers** — the previous
  bullet handles identifiers. For the rest of the prose, judge with
  three quick questions:

  1. **Is it an identifier?** (class / method / property / file /
     protocol / standard acronym / product or vendor name) →
     **keep English** (reader will need the exact form to search docs)
  2. **Does Chinese feel more natural?** (`Production` → 正式環境,
     `side` → 端, `building block` → 組成元件) → **translate**
  3. **Unsure?** → **default to translating**. Worst case is
     slightly stronger zh flavour — not a failure mode. Leaving
     English in by default is the more common mistake.

  Established translations to reuse (illustrative, not exhaustive —
  this list grows as new terms surface, but it will never be
  comprehensive; the three questions are the actual judgment tool):

  `inference engine` → 推論引擎, `process boundary` → 行程邊界,
  `application layer` → 應用層, `context size` → 上下文大小,
  `concurrent requests` → 並行請求, `Production` → 正式環境,
  `side` (parse side / build side) → 端,
  `stack` (HTTP stack) → 實作 / 處理層,
  `building block` → 組成元件, `attachment` → 附件,
  `chunks` → 分塊, `Designer help` → Designer 說明文件.
  Keep `payload` (load-bearing API term — pair with zh framing like
  「資料 payload」rather than translating to 「酬載」).

  **Voice anchors**: re-read [`domino-iq` (5/05)](src/content/posts/zh-TW/2026-05-05-domino-iq.md)
  and [`notes-llm-request` (5/23)](src/content/posts/zh-TW/2026-05-23-notes-llm-request.md)
  before drafting — those are the current reference for how zh prose
  should feel (natural Chinese flow, identifiers in English, jargon
  Chinese-ified).

  **Voice-anchor convention ≠ structural mandate.** The anchors open
  with a `## 重點摘要` / `## TL;DR` bullet list. That's the right
  opening *only* when the reader already knows what the class does and
  wants fast-scan takeaways — not for every post. See "Opening section"
  below before defaulting to TL;DR-first.

  **Escalation if human review keeps missing things**: build a
  `scripts/check-zh-prose.ts` linter (similar shape to
  `scripts/check-post-urls.ts`) that strips frontmatter / code /
  inline-code / URLs and flags remaining English words against a
  short whitelist of identifier patterns. Wire it as
  `npm run check:zh-prose`. Not built yet — current approach is the
  three-question heuristic above, applied as a self-review pass
  before publishing.
- **AI-domain acronyms get markdown footnotes** (`[^x]: ...`). Astro
  renders the section heading as 「註」 in zh and "Footnotes" in en
  via the custom rehype plugin in `astro.config.mjs`. GGUF, LLM,
  embedding model, guard model are the canonical examples.

### Opening section — TL;DR isn't a structural mandate

Most LS-class deep-dives on the site open with `## 重點摘要` /
`## TL;DR` because that's how the voice anchors are shaped. **It's a
convention inherited from those anchors, not a structural requirement
of the post template.** It's the right opening only when the reader
already knows what the class is for and wants the new takeaways fast.
For other reader profiles it lands wrong.

Match the opening to the likely reader before defaulting:

| Reader profile | Right opening |
|---|---|
| Already uses the class, wants fast-scan takeaways | **TL;DR first** (current default) |
| Cold-arrival from search, doesn't know what the class does | **Scenario hook → framing question → roadmap**, then TL;DR |
| Concept / mechanism comparison (not a single class) | **Narrative hook**, TL;DR optional |

When the cold-arrival or concept-comparison profile fits, write a
scenario hook of 2–3 paragraphs *before* the TL;DR section:

1. **Concrete situation** the reader could be in (NSF with 500K
   orders, a user types "invoice" into the portal, etc.) — make it
   tangible, not abstract
2. **The question** the article addresses (why does `FTSearch` live
   on three classes? which one do you call?)
3. **One-line roadmap** of what the article covers, ending with a
   `---` separator that leads into TL;DR

TL;DR stays as the second section, unchanged — fast-scan readers
still get their 30-second takeaway, cold-arrival readers get framing
first.

**Quick rule of thumb**:

- Title contains a class name (`NotesXxx`) the reader will recognise
  → TL;DR-first is fine
- Title is concept-level (`FTSearch / db.Search / DQL: ...`) or
  assumes context many readers won't have → hook first

**Real example**: the search trilogy (`lotusscript-ftsearch` /
`lotusscript-db-search` / `domino-search-decision`, 5/27–5/29) shipped
TL;DR-first by default, then added scenario hooks after the editorial
review caught the cold-arrival mismatch. All three now lead with a
3-paragraph hook; TL;DR follows as the second section. The hooks were
authored at commit `598ec4d`.

### Inline-link diversity

`scripts/generate-article.ts` validates posts on the AI flow:
- ≥ 2 inline links per language body
- No single URL appears in ≥ 40% of inline links across zh + en

For human-written posts, the **target** is:
**3 inline links per language across 3 distinct URLs**, giving 6
total links / 3 URLs × 2 each = 33%.

Pick three different official doc pages — typically the class page,
one method page, and a related sibling class page. Internal site
anchors (`/domino-news/posts/...`) don't count toward the diversity
math, so use them freely for cross-references between articles.

**Internal link format — exactly two shapes:** zh posts link to
`/domino-news/posts/<slug>/`, en posts to `/domino-news/en/posts/<slug>/`
(`<slug>` = the target's frontmatter `slug`). Never `/domino-news/zh-TW/...`
(404s live) and never drop `/en/` in an en post (English readers land on
the Chinese page). Astro doesn't rewrite these. **Before staging, run
`npm run check:links`** — it scans posts + `_pending/` and fails on either
mistake or an unknown slug.

**Plan the link distribution before drafting, not after.** Twice in
the same week I've shipped articles with the diversity check
failing (one with a single URL at 100%, another with the most-cited
URL right at the 40% boundary), then had to scramble post-commit
to patch it before the cron promoted. The fix lands cleaner if the
plan is up front. Pre-flight checklist:

1. **Before writing prose**, grep existing posts for cross-link
   candidates — same-class deep-dive (`grep -l "ClassName"
   src/content/posts/zh-TW/*.md`), companion articles,
   prerequisite-or-followup pieces.
2. **Sketch a link budget**: target 5–7 unique URLs across the
   article — class doc + 1–2 method/property docs + 1–2 internal
   cross-links + 1 external (RFC / community blog / vendor page).
   Distribute mentally across sections so no one section monopolises.
3. **Watch the dominant URL**: any single URL used in 3+ places
   in a single language pushes combined ratio past 37%. If a URL
   keeps coming up, ask if the second / third mention can drop
   the markdown link and stay as plain inline code (`ClassName`).
   Section headings linking via prose is usually the better
   carrier than table rows.
4. **Re-verify after writing**:
   ```bash
   for f in _pending/{zh-TW,en}/<date>-<slug>.md; do
     grep -oE '\[([^]]+)\]\(([^)]+)\)' "$f" | sed 's/.*(\(.*\))/\1/'
   done | sort | uniq -c | sort -rn
   ```
   Max-frequency URL divided by total occurrences must come out
   strictly under 40%. If it doesn't, fix the article — don't
   commit and patch later.

### Time-anchor "latest" / "current" claims

Anything that bakes "right now" into the prose — "現在的旗艦版本是 X",
"目前最新的是 X", "to today's X", "now the flagship is X" — reads
wrong six months later when a new version ships. News-style content
(release-notes recaps, ecosystem state, product version references)
tends to overuse this register.

Pin the claim to an explicit date so future readers immediately know
the timing context:

- ❌ 現在的旗艦版本是 Domino 14.5.1
- ❌ 目前 Domino 最新主流版本
- ❌ to today's Domino 14.5.1
- ❌ now the flagship is Domino 14.5.1
- ✅ 截至 2026-05 寫稿時、最新版本是 Domino 14.5.1
- ✅ Domino 14.5.1（2026-05 寫稿時的最新版本）
- ✅ as of writing (2026-05), the latest release is Domino 14.5.1
- ✅ Domino 14.5.1 — the latest release as of writing (2026-05)

Applies wherever the truth depends on *when you're reading this*:
current API version, "the modern stack", "as of now", etc.

**Doesn't apply** to historical facts ("Domino 14.5 introduced X" —
permanently true) or to version-floor statements ("Domino IQ requires
Domino 14.5+" — a permanent minimum, not a current-version claim).

Side note: also avoid "旗艦版本 / flagship" — that's marketing register.
"最新版本 / latest release" is more neutral and travels better.

### Cross-language pointer section

End every technical deep-dive with this section:

- **zh**: `## 同類別在其他語言`
- **en**: `## What about Java and SSJS?`

Format: a small table or 1-line list giving the Java + SSJS class
counterparts. **Do not go deep** — that's reserved for a future
Java- or SSJS-only post (per the C plan in CLAUDE.md). Internal
links from this section to future single-language posts are added
later when those posts land.

If no Java/SSJS counterpart exists (e.g. `NotesHTTPRequest` ↔
`java.net.http.HttpClient`, no Domino-API equivalent), say so
explicitly — that's an interesting framing ("LS is more convenient
than Java/SSJS in this corner") rather than a missing piece.

### Humanizer pass — mandatory before shipping (zh especially)

Once both language drafts are written, run the **`humanizer-zh-tw`**
skill over the prose — the zh body above all, but the en body too.
It's the enforcement arm of CLAUDE.md's "No AI-generated framing"
editorial rule: it hunts the 24 tells (誇大象徵 / promotional 語言 /
`-ing` 膚淺分析 / 模糊歸因 / 破折號過度 / rule-of-three 硬湊 / AI 詞彙
群聚 / 否定式排比 / 同義詞循環 / 罐頭正向結論 …) and grades the result
on the 5-dimension rubric (直接性 / 節奏 / 信任 / 真實 / 精煉).

Apply it with judgement, not mechanically — this site's voice is a
longtime Domino developer writing field reports, so keep the earned
first-person ("我踩過這個雷"), the concrete measured details, and the
deliberate em-dashes that carry a real aside. Strip the *unearned*
tells: filler transitions, forced triplets, thesaurus-cycling a term
that should just repeat, and vague-optimism conclusions. Do NOT let it
rewrite identifiers, HCL UI labels, or the citation-backed technical
claims — those are load-bearing and stay verbatim. Target ≥ 45/50;
if a section scores low, revise that section, don't gut the article.

### 獨立審查 — pipeline 第 6 步 (mandatory, gates ship)

This is the content pipeline's **step 6**, and it is the one that silently
drifted: the 2026-11 → 12 Java/SSJS run shipped **25 posts with it skipped**
(research-time self-checking only) and it had to be back-filled afterwards.
It drifted precisely because, until now, this skill never wrote it down as a
step — it only *mentioned* a reviewer in the 標題優化 section below. That
gap is the bug this section closes.

Why it is the highest-value gate: the author model **cannot see its own
blind spots**. Self-verification during research (Step 2) is the author
checking its own work — it is NOT a substitute. A *different, independent*
reviewer re-fetching the official docs is what actually catches:

- a return-clause quote over-generalised to a method the docs don't back
  (`deleteUser` has no CA empty-string case — that's only on the certifying
  methods)
- a throw-on-attachment claim for `doVerb` the official page never states
- `TimeoutSec` vs `TimeoutSecs` — the author used the wrong sibling-class
  spelling; only a fresh read of both class pages catches it

**Run it — one independent fact-check subagent per article:**

1. Spawn a **`general-purpose` subagent** (the independent reviewer — a
   fresh context, not the author's). Give it the two article files + the
   sidecar, and instruct it: *do NOT trust the article*; re-fetch every
   official URL yourself (via the `web-fetch` agent — it returns verbatim
   quotes and confirms 200 vs 404) and verify every attributed claim
   **verbatim**.
2. Point it at the article's **hard-focus claims** — the 招牌坑 plus any
   "assumption corrected / 矛盾修正" notes in the sidecar. That's where the
   author most likely over-reached, so that's where to aim the reviewer.
3. Require a **structured report**: first line `VERDICT: PASS` or
   `VERDICT: ISSUES`, then each finding with severity
   (BLOCKER / minor / nit), the verbatim official quote + URL, and a fix.
   Report-only — the reviewer does not edit files; you apply fixes.
4. A batch of N articles → **N subagents in parallel** (independent work —
   send them in one message).
5. **Apply the fixes** it caught (BLOCKER + minor at minimum; judge nits),
   then record the outcome in the sidecar (next bullet).

**Record it in the sidecar** — this is what un-drifts the process, because
the Step 5 ship gate reads exactly these fields:

- `review_model: general-purpose (獨立 fact-check subagent)`
- `review_result: "<one-line PASS / ISSUES→已修 summary>"`
- In the `## 獨立審查 (review)` section: a literal `VERDICT：PASS` or
  `VERDICT：ISSUES（已修）` line — **fullwidth `：`**, because
  `/how-its-made` (`src/pages/how-its-made.astro`) parses that exact token
  for the verdict badge — plus a short paragraph of what was verified / fixed.
- A `## 異動日誌` line noting the review ran.

`/how-its-made`'s 審查模型 column and verdict badge render straight from
these fields. A blank `review_model` means the review did not run: the page
shows an honest blank (**never fake a PASS**) — **and Step 5 blocks the
ship.** When the review is genuinely heavy to run (a large back-fill of
already-published posts), that's a scheduling decision to raise with the
user, not a step to skip silently.

### 標題優化 — 別出第一版標題 (mandatory)

Added 2026-08 after two shipped titles had to be re-done post-publish:
the first-draft title was too clever / translationese, and better
titles only emerged once alternatives were generated and compared.
The fix is the same "generate candidates → judge → pick" pattern the
independent-review step already uses — applied to the title.

**Never ship the first title you wrote.** Before finalising
frontmatter, run this loop:

1. **List 3–5 candidates**, covering at least three angles:
   - **問題先行** — lead with the reader's symptom as a question:
     「為什麼同一個 Notes 使用者卻比對失敗?」
   - **好處先行** — lead with the concrete payoff:
     「幾行搞定計數、去重、查表」
   - **概念 hook** — a memorable reframe: 「List 就是內建的 HashMap」
2. **Score each against four criteria**:
   - **清晰** — does the reader understand what it's about at a glance?
   - **好搜** — does it match what a reader would actually type into
     search? (a cold-arrival reader has no context — the title must
     stand alone)
   - **不過度承諾** — same discipline as the TYPE-tag precision rule in
     CLAUDE.md: don't promise a hands-on tutorial / a benefit the body
     doesn't deliver. A clever title that oversells is a defect.
   - **好記** — is there a hook, or is it forgettable?
3. **Judge, then let the user pick.** Either rank the candidates with
   the same independent reviewer subagent used in the 獨立審查 step
   (above), or present the top 2–3 to the user — **the user makes the
   final call on the title**. Don't self-approve one silently.
4. **zh decides first, en mirrors the framing** — the en title follows
   the same angle as the chosen zh title (not a literal translation).

A merged title is fine when two angles each win on a different axis
(the 8/5 List piece merged a concept hook with a concrete-benefit tail).

**Start the sidecar from the template, don't hand-write its structure.**
Copy [`research/_TEMPLATE.md`](../../../research/_TEMPLATE.md) to
`research/<date>-<slug>.md` and fill the blanks. The headings
`## 查證 checklist` / `## 標題候選` / `## 異動日誌` / `## 獨立審查 (review)`
are **literal parse anchors** for `/how-its-made` — keep them verbatim
(renaming `查證 checklist` → `驗證清單`, or dropping the frontmatter block,
is exactly how the sidecar schema drifted across 2026-11 and left a run of
cards half-empty). The provenance frontmatter (`requester` / `author_model` /
`review_model` / `review_result`) is filled **only when that step actually
ran** — if you didn't run an independent-model review, leave `review_model` /
`review_result` blank; the page renders an honest blank and must never show a
fabricated PASS. (The page also backfills title/date/tags from the post if the
sidecar omits them, but that's a safety net, not a licence to skip the template.)

**Record the candidates in the sidecar** (`research/<date>-<slug>.md`,
the 標題候選 section — see `research/README.md`). The `/how-its-made`
page **auto-parses that section** (`parseTitleChoices` in
`src/pages/how-its-made.astro`) and renders the evolution automatically —
so filling the sidecar IS the showcase update. **Never hand-edit the
how-its-made title list**; every article that records 標題候選 appears
on its own, in date order. Keep the bullet format the parser expects:
`- [汰除|選定] <角度>：` `` `<title>` `` `— <reason>` (reason on the same
line for rejected; picked may put it on the following line before an
`en 鏡像：` line).

---

## Step 4 — Frontmatter

Schema is in `src/content.config.ts`. The full shape:

```yaml
---
title: "..."                            # NOT your first draft — run the
                                        # 標題優化 loop in Step 3 first
                                        # (candidates → 4 criteria → user picks)
description: "..."                      # 1-2 sentences. Used as og:description
                                        # and shown on the homepage card.
pubDate: 2026-MM-DDT07:30:00+08:00      # UTC 23:30Z previous day —
                                        # aligned with nightly-rebuild cron
lang: zh-TW                             # or `en`
slug: descriptive-kebab-case            # Same slug across both languages
tags:
  - "Tutorial"                          # Required for tech deep-dives
  - "LotusScript"                       # or "Java" / "SSJS" / "Domino IQ"
  - "..."
sources:                                # 2+ trusted official references
  - title: "..."
    url: "https://help.hcl-software.com/..."
  - title: "..."
    url: "..."
cover: "/covers/<slug>.webp"            # Written by backfill-covers (also emits <slug>.jpg for og:image)
coverStyle: "..."                       # Written by backfill-covers
relatedJava: ["Session", "Document"]    # Java counterpart class names — [] if
                                        # no Domino-API equivalent exists
relatedSsjs: ["Session", "Document"]    # Same for SSJS
# --- Java / SSJS posts only (LS posts omit all three) — see "Map fields" ---
# coversClass: Stream                   # /map/ class — Java name or node id (NotesStream)
# coversIsland: xpages                  # OR this: xpages | java-runtime
# apiLang: java                         # java | ssjs — required with either
---
```

**Filename**: `src/content/posts/{en,zh-TW}/<YYYY-MM-DD>-<slug>.md`,
where `<YYYY-MM-DD>` is the date portion of pubDate.

**Why pubDate at 07:30 +08:00**: that's UTC 23:30Z previous day,
aligned with `nightly-rebuild.yml` which fires at 23:30 UTC. The
post reveals itself at the first build crossing its pubDate.

**`relatedJava` / `relatedSsjs`** — fill these while researching,
even if no article exists for the Java / SSJS side. They feed the
coverage tracker's cross-language matrix and surface "topics worth
a single-language deep-dive next." Use `[]` if there's no
Domino-API counterpart in that language.

**Map fields: `coversClass` / `coversIsland` / `apiLang`** — Java and
SSJS posts only; LS posts leave all three unset (LS coverage comes
from the `sources` URLs). These put the post on the `/map/` islands
view: a class post plants a language flag on that class's building
(Java charcoal / SSJS green), an island post joins that off-shore island.
Set them in **both** the zh-TW and en files. Which one:

- Teaches a specific Notes class → `coversClass: <class>` + `apiLang`.
- XPages / web-layer concept with no backing Notes class (scope
  variables, partial refresh, managed beans…) → `coversIsland: xpages`
  + `apiLang: ssjs`.
- Java-only runtime topic with no backing Notes class (NotesFactory /
  NotesThread / NotesException / AgentContext / recycle) →
  `coversIsland: java-runtime` + `apiLang: java`.
- Cross-cutting concept that is neither (no single class, not XPages,
  not the Java runtime) → set neither; the post stays off the map.

Gotchas:

- **The Java class name works as-is** — it is converted automatically:
  `coversClass: Stream`, `DxlExporter`, `LLMReq` resolve to
  `NotesStream`, `NotesDXLExporter`, `NotesLLMRequest` (case doesn't
  matter; the LS-style node id `NotesStream` works too). A value that
  resolves to nothing still **builds** — it just silently shows no
  flag — so **before staging, run `npm run map-lang-report`**: it
  covers `_pending/` too, prints what each Java name resolved to, and
  exits 1 on any coversClass / coversIsland value it can't resolve.
- **The flag appears on release day**, when the post is promoted from
  `_pending/` into `posts/` — not when it's staged.
- **Not the same as `relatedJava` / `relatedSsjs`**: those go on LS
  posts and name the counterpart; the map fields go on the Java / SSJS
  post itself and point at the node.
- The build enforces: at most one of `coversClass` / `coversIsland`,
  and `apiLang` is required when either is set.

(OpenNTF / community posts use `coversHarbour: openntf` instead —
they go through the news flow, not this skill.)

---

## Step 5 — Build & ship

> ### 🚫 Ship gate — no step 6, no ship.
>
> **Before ANY commit in this step**, every article being shipped must
> have its independent review (pipeline step 6, above) recorded in its
> sidecar: a non-blank `review_model`, a `review_result`, and a
> `VERDICT：PASS` / `VERDICT：ISSUES（已修）` line. If a sidecar's
> `review_model` is blank, **stop and run step 6 first** — do not `npm run
> build`, do not stage to `_pending/`, do not commit.
>
> This gate exists because the 2026-11 → 12 run shipped 25 posts with the
> review skipped. The failure mode is not laziness — it's *"I already
> checked the docs while writing, this is right."* That feeling is exactly
> when the gate matters, because the author can't see what it got wrong.
> **"I'm confident" is not a pass; a recorded VERDICT is.**
>
> Verify every staged article before committing:
>
> ```bash
> # every sidecar about to ship must have a filled review_model + a VERDICT line
> for f in research/<YYYY-MM-DD>-<slug>.md ...; do
>   if grep -q '^review_model:[[:space:]]*[^[:space:]]' "$f" && grep -q 'VERDICT：' "$f"; then
>     echo "OK    $f"
>   else
>     echo "BLOCK $f — step 6 not recorded; run the independent review first"
>   fi
> done
> ```
>
> Any `BLOCK` line → that article is not shippable until step 6 is run and
> recorded. This applies to **both** paths below and to the salvage flow.

There are two paths depending on whether the post's publish date is
in the future or today/past. **Default to the pending-queue path** —
see CLAUDE.md "Scheduling pattern" for the design rationale.

### Path A: future-dated post → `_pending/` queue (default)

```bash
# 1. Local build catches frontmatter / schema / footnote errors
npm run build

# 2. Write the file paths under _pending/ rather than posts/
#    (the YYYY-MM-DD prefix on the filename is the release date)
git add _pending/en/<YYYY-MM-DD>-<slug>.md \
        _pending/zh-TW/<YYYY-MM-DD>-<slug>.md
git commit -m "Stage <YYYY-MM-DD> post: <topic title>

<2-3 line description of what the article covers, the key insight,
and any cross-references to companion posts. CLAUDE.md commit-style
is descriptive multi-line, not just a one-liner.>"
git push origin main
```

That's it for ship-time. On the release date, `publish-pending.yml`
fires at 23:30 UTC (= 07:30 Taipei), promotes the file from
`_pending/` to `src/content/posts/`, refreshes coverage, and triggers
`backfill-covers.yml` to generate the cover image. Three commits land
on the release day — all attributed to the user via `PAT_FOR_PUBLISH`
(see CLAUDE.md "One-time setup for cron attribution").

The promote push triggers `deploy.yml` automatically. The reader sees
the post on the homepage when the deploy completes (~3 min after the
cron fires).

**Cover generation timing**: because backfill-covers reads from
`src/content/posts/`, the cover doesn't exist until promotion day.
If you need to preview the post with a real cover before its release
date, run backfill-covers manually after temporarily moving the file
to `posts/`, then move it back to `_pending/` — but usually not
worth the trouble.

### Path B: pubDate already past → straight to `posts/`

Use for salvage flows (rewriting failed cron drafts dated in the
past) or one-off "publish now" pieces. The pending queue is
unnecessary because the cron would just promote immediately anyway.

⚠️ **The trigger criterion is `pubDate <= now`, NOT "today's calendar
date matches the YYYY-MM-DD filename prefix"**. They look the same
most of the time but diverge in a real failure mode worth naming:

If you're writing at 01:00 AM Taipei with a planned `pubDate:
2026-05-22T07:30:00+08:00` (the canonical 07:30 publish slot),
*today's calendar date matches the filename* — but `pubDate` is
still ~6 hours in the future. **Astro's content collection filters
out posts whose `pubDate` is still in the future at build time**,
so:

- The push lands and `deploy.yml` runs successfully
- But `astro build` excludes the post from `dist/`
- GitHub Pages 404s the URL until the next deploy after 07:30
- The reader has no idea why "it was supposed to be live now"

If `pubDate` is in the future at commit time — even by minutes —
**use Path A instead**. The publish-pending cron at 23:30 UTC
(= 07:30 Taipei) is purpose-built to handle this: it promotes from
`_pending/` exactly at `pubDate`, then triggers the deploy that
will include the now-past-dated post.

Rule of thumb: if it's after 07:30 Taipei right now and the
article should go out today → Path B is fine. If it's before
07:30 Taipei (most "I want to ship this today" scenarios on the
Taipei morning) → Path A is the safer call.

```bash
# 1. Local build
npm run build

# 2. Commit & push directly under posts/
git add src/content/posts/en/<YYYY-MM-DD>-<slug>.md \
        src/content/posts/zh-TW/<YYYY-MM-DD>-<slug>.md
git commit -m "..."
git push origin main

# 3. Trigger cover generation (article is already in posts/,
#    so backfill-covers will see it)
gh workflow run backfill-covers.yml --ref main

# 4. Optional — watch the run
gh run list --workflow=backfill-covers.yml --limit=1
gh run watch <run-id> --exit-status

# 5. Pull the cover commit back locally
git pull --ff-only

# 6. Since pubDate is <= now, trigger deploy to reveal immediately
gh workflow run deploy.yml --ref main
```

The `backfill-covers.yml` workflow detects the new post (no `cover:`
yet), runs `scripts/backfill-covers.ts`, picks a `coverStyle` via
sampling-without-replacement against the recent ±3 posts (so the
new style won't clash with neighbours), generates the image,
writes `cover:` and `coverStyle:` back to both language files, and
commits a follow-up.

### Editing an article after it's been published — follow the file

Path A staged content in `_pending/` lives there *only until promotion*.
At 23:30 UTC (= 07:30 Taipei) on the pubDate, the cron runs
`git mv _pending/{lang}/<file>.md src/content/posts/{lang}/<file>.md`
and the file's canonical location changes. Any post-promotion edit
should target the new path — `src/content/posts/`, not `_pending/`.

The complement to the Path B "pubDate vs calendar date" warning:

| Article state | Edits go to |
|---|---|
| `pubDate` in the future (cron hasn't run yet) | `_pending/{lang}/<date>-<slug>.md` |
| Already promoted (cron ran on or after pubDate) | `src/content/posts/{lang}/<date>-<slug>.md` |
| Historical posts | always `src/content/posts/` |

Before opening any edit on a Path-A article today, check:

```bash
ls _pending/{zh-TW,en}/<YYYY-MM-DD>-<slug>.md 2>/dev/null \
   src/content/posts/{zh-TW,en}/<YYYY-MM-DD>-<slug>.md 2>/dev/null
```

Whichever pair exists is the right edit target. Git's rename detection
during `pull --rebase` sometimes saves a misdirected edit (it can
re-apply patches across renames), but don't rely on that — it's a
silent failure mode if the diff context drifts and the patch lands in
the wrong tree state.

After editing a live article, `git push` triggers `deploy.yml`
automatically; the change is visible in 1–2 minutes (modulo browser
cache — readers may need a hard reload to see the updated content).

---

## Step 6 — Refresh the coverage tracker (and clean _drafts if salvaging)

**Path A (pending queue)**: coverage refresh runs automatically
inside `publish-pending.yml` after the article is promoted to
`src/content/posts/`. No manual action needed.

**Path B (direct to posts/)**: after ship, **re-run `npm run
coverage`** to update `docs/coverage.md` and commit the diff:

```bash
npm run coverage
git add docs/coverage.md
git commit -m "coverage: refresh after <slug>"
git push origin main
```

This keeps the next topic-selection round honest — `Uncovered`
shrinks as posts ship, and you see the cross-language matrix
update with whatever Java / SSJS classes you recorded in
`relatedJava` / `relatedSsjs`.

**If this was a salvage** — also remove the corresponding files from
`_drafts/`. Both the salvaged attempt and any sibling attempts that
didn't make it should be cleared in the same commit:

```bash
rm _drafts/<YYYY-MM-DD>-attempt1-*.md
rm _drafts/<YYYY-MM-DD>-attempt2-*.md
git add -A
git commit -m "Clean salvaged + dropped attempts from _drafts/"
git push origin main
```

Letting `_drafts/` accumulate makes future salvage assessments
harder (which attempt is from today vs three days ago?), so always
clean at the end.

---

## Common pitfalls

- **Shipping without the independent review (pipeline step 6)** — the exact
  drift that produced the 2026-11 → 12 back-fill of 25 posts. Research-time
  self-checking *feels* sufficient ("I read the docs while writing"), but
  it's the author grading its own homework; the misquotes and over-general
  claims it misses are only caught by a fresh reviewer. The Step 5 ship gate
  blocks on a blank `review_model` — don't route around it. One fact-check
  subagent per article, fixes applied, VERDICT recorded in the sidecar,
  *then* ship. See "獨立審查 — pipeline 第 6 步" under Step 3.
- **Missing `relatedJava` / `relatedSsjs`** — easy to skip when the
  class has no Java counterpart. Always set `[]` explicitly so the
  absence is intentional, not "we forgot."
- **Java / SSJS post with no map field** — it publishes fine but never
  shows on `/map/`. Set `coversClass` + `apiLang` (or `coversIsland:
  xpages` / `java-runtime`); the Java class name (`Stream`) is fine, it
  resolves to the node. Run `npm run map-lang-report` before staging —
  it checks `_pending/` too and exits 1 on a value it can't resolve.
  See Step 4 "Map fields".
- **Inline-link diversity miss** — using the same class doc URL
  4+ times in one body. Spread across class page + method page +
  sibling class page. Run `npm run build` to catch this early; the
  validation also runs in the AI generation path.
- **Citing only the class page in `sources`** — the class catalogue
  matches it, but readers wanting syntax detail still have to click
  through. For posts that focus on a specific method, cite that
  method page in `sources` too.
- **Skipping NotebookLM and going straight to WebFetch** — the
  notebook gives structured class summaries fast. Skipping costs
  both time and accuracy. Do it first.
- **Copying NotebookLM "Missing Information" verbatim** — that
  string appearing in a published post is a clear sign you stopped
  researching too early. Always WebFetch the syntax page when this
  shows up.
- **Wrong pubDate alignment** — picking 07:00 instead of 07:30 risks
  a same-day collision with another post (we've shipped two posts
  on the same day before, and 30-min separation matters for
  ordering on the homepage card grid).

---

## Reference paths

- `CLAUDE.md` — project memory: editorial voice, frontmatter schema,
  validation thresholds, scheduling, recent fixes.
- `data/ls_classes.json` — OpenNTF class catalogue (97 entries).
- `docs/coverage.md` — rolling coverage report.
- `scripts/lib/coverage.ts` — coverage extraction module.
- `scripts/coverage-report.ts` — `npm run coverage` entry point.
- `scripts/lib/cover-prompt.ts` — 12 visual styles for cover gen.
- `astro.config.mjs` — Astro config + custom rehype plugin for
  bilingual footnote labels.
- `.github/workflows/backfill-covers.yml` — cover generation workflow.
- `.github/workflows/nightly-rebuild.yml` — daily reveal trigger.
- `.github/workflows/deploy.yml` — main deploy.
