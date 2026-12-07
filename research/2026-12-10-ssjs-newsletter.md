# Research trail — ssjs-newsletter (2026-12-10)

SSJS single-language deep-dive, counterpart to the already-published,
already-verified [java-newsletter](../src/content/posts/zh-TW/2026-12-02-java-newsletter.md)
(12/02). Full content pipeline including the mandatory independent review.

## Research chain

NotebookLM: not used this round. The SSJS reference notebook covers
class-level overviews; the load-bearing facts here are method/property
signatures + a cross-API default-value discrepancy, which are
method-page level. Went straight to WebFetch on the official HCL
14.5.1 JavaScript reference (the documented fallback), and the Java
facts were lifted from the already-source-verified java-newsletter.

### Official SSJS pages verified (via web-fetch subagents, all HTTP 200 real content)
- r_domino_Newsletter.html — class in the `Domino` library (server-side
  interpreter). Members: IsDoScore, IsDoSubject, Parent (RO),
  SubjectItemName; methods formatDocument, formatMsgWithDoclinks. Desc:
  "Document or set of documents that contains information from, or links
  to, several other documents." Built via "createNewsletter in Session".
- r_domino_Session_createNewsletter.html — `createNewsletter(collection:
  NotesDocumentCollection) : NotesNewsletter`; collection "Can be null".
- r_domino_Newsletter_IsDoScore.html — `isDoScore() : boolean` /
  `setDoScore(flag:boolean) : void` (getter "is", setter no "Is").
  **Default: false** (legal-values table). Only sorted collections +
  formatMsgWithDoclinks; no effect for formatDocument / unsorted.
- r_domino_Newsletter_SubjectItemName.html — `getSubjectItemName():string`
  / `setSubjectItemName(name:string):void`. Must set it + IsDoSubject
  BEFORE formatMsgWithDoclinks.
- r_domino_Newsletter_formatMsgWithDoclinks.html — `formatMsgWithDoclinks(
  db:NotesDatabase):NotesDocument`; one doclink per collection doc;
  in-memory, must save/send; target DB needs default view else "Special
  database object cannot be located."; db=null → user's default mail db.
- r_domino_Newsletter_formatDocument.html — `formatDocument(db:NotesDatabase,
  index:int):NotesDocument`; index 1-based; same save/send + default-view rules.

## Contradiction check — the article's headline

**IsDoScore default: SSJS doc says false, Java doc says true.** Same class,
same property, opposite documented defaults. Investigated as a red flag
before building the piece on it:
- Confirmed the SSJS 14.5.1 page marks false as default.
- Confirmed the Java DoScore page (14.5.1) marks true as default.
- Independent reviewer further confirmed it is version-stable, not a typo:
  the older 9.0.1 *JavaScript* page also said false, and 9.0.1 Java/LS
  pages said true — a consistent SSJS-false / Java-LS-true split.
- Resolution: the article attributes each default to its own reference
  page, explicitly declines to declare which is the true runtime default
  (that needs per-env testing to count), and gives the actionable
  conclusion that holds regardless: set it explicitly (it's only
  meaningful on a sorted collection + formatMsgWithDoclinks anyway).
  This is why the published java-newsletter ("default true") is NOT wrong
  — it faithfully follows the Java page.

## Independent review (content-pipeline step 6 — hard gate)

Reviewer: independent general-purpose subagent, instructed to re-fetch all
6 official SSJS pages itself and audit each load-bearing claim against the
primary source (not anchored on this author's conclusions). It also
independently checked the Java/LS default via the 11.0.1 reference.
**Verdict: SHIP.** All 6 claims CONFIRMED, headline premise CONFIRMED and
version-stable, code example valid SSJS (no identifier/signature typos),
frontmatter map/coverage convention consistent. No mismatches, no
unverifiable load-bearing claims. One optional non-blocking note (the
default-view error is quoted partially — accurate, fine as is).

## Checklist
- [x] Every claim traces to an official 14.5.1 SSJS page (verified real content).
- [x] Cross-API default discrepancy investigated + framed honestly (not propagated as fact).
- [x] Identifiers English; SSJS accessor spelling verified (isDoScore/setDoScore etc.).
- [x] Inline-link diversity: zh 3/3, en 3/3, combined max 2/6 = 33% (<40%). Script-verified.
- [x] Frontmatter YAML parses; coversClass "Newsletter" + apiLang "ssjs" resolves (map-lang-report ✓).
- [x] Internal cross-link slug verified: java-newsletter (published).
- [x] TYPE tag: none (pure SSJS reference/concept deep-dive — no runnable follow-along tutorial arc; TECH tag SSJS carries the signal).
- [x] Independent review: SHIP (reviewer = independent fact-check subagent, re-fetched official docs).
