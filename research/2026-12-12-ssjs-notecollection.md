# Research trail — ssjs-notecollection (2026-12-12)

SSJS single-language deep-dive, counterpart to the already-published,
already-verified [java-notecollection](../src/content/posts/zh-TW/2026-11-28-java-notecollection.md)
(11/28). Full content pipeline including the mandatory independent review.

## Research chain

NotebookLM: not used this round. Load-bearing facts are method/property
signatures + an SSJS access-form point (Select* documented as properties
but driven by setSelectXxx() methods), which are method-page level, below
the SSJS reference notebook's class-level overviews. Went straight to
WebFetch on the official HCL 14.5.1 JavaScript reference (documented
fallback); the two-step-model / SinceTime facts were cross-checked against
the already-source-verified java-notecollection.

### Official SSJS pages verified (HTTP 200 real content, not SPA shells)
- r_domino_NoteCollection.html — class page. "Represents a collection of
  Domino design and data elements in a database." 30 read-write props incl.
  SelectForms/Views/Documents/Agents/Folders/ImageResources…, SelectionFormula,
  SinceTime ("the earliest note **creation** time"). Members list property
  NAMES only (no setSelect*/isSelect* methods listed). Built from
  NotesDatabase.createNoteCollection.
- r_domino_Database_createNoteCollection.html — `createNoteCollection(
  selectallflag:boolean) : NotesNoteCollection`. Param (verbatim): "Sets all
  the \"Select\" note collection properties true or false." Example writes
  `nc.setSelectDocuments(true)`.
- r_domino_NoteCollection_buildCollection.html — `buildCollection() : void`.
  "You must build the collection before it is usable." + "The built
  collection contains the database notes determined by the current values of
  SelectionFormula, SinceTime, and the Select properties." + "Initially,
  SelectionFormula and SinceTime select all notes." Example writes
  `nc.setSelectDocuments(true)`.
- r_domino_NoteCollection_getFirstNoteID.html — `getFirstNoteID() : string`
  (no param). Example loop: `while (id.length() > 0)` + `nc.getNextNoteID(id)`.
- r_domino_NoteCollection_getNextNoteID.html — `getNextNoteID(noteid:string)
  : string`. "If no next note exists, this method returns a string of length
  0." + "This method throws an exception if the parameter is an invalid note ID."

## Contradiction check — the article's SSJS angle

No doc-vs-doc contradiction. The SSJS angle is an access-form clarification:
the class page lists Select* as read-write **properties** (no setSelect*
methods in the member list), yet HCL's own examples drive them with
`nc.setSelectDocuments(true)`. The article frames this as "not a
contradiction — the reference lists property names, access goes through the
setter methods," which the reviewer judged a fair, accurate characterization
(neither over- nor under-claiming).

## Independent review (content-pipeline step 6 — hard gate)

Reviewer: independent general-purpose subagent, re-fetched all five official
SSJS pages itself and audited each load-bearing claim. All class/method
quotes, signatures, param names, the creation-time claim, and the
property-vs-setter reconciliation CONFIRMED. **Verdict: FIX** (2 items),
both resolved before staging:
1. **(blocking) `id.length` → `id.length()`** in the while-loop. The id is a
   `java.lang.String` wrapped into SSJS, so `.length` is `undefined` and the
   loop would never run; HCL's own example uses `.length()`. FIXED in both
   languages (caught and corrected from the web-fetch evidence even before
   the review landed).
2. **(flag) `isSelectForms()` getter** was stated as fact but not shown in any
   of the five primary pages (only the `setSelect*` setters are
   documented/exemplified). RESOLVED by removing the getter claim and keeping
   only the official-example-confirmed setter form (per CLAUDE.md: don't
   state unsourced facts). Three spots per language edited.

## Checklist
- [x] Every claim traces to an official 14.5.1 SSJS page (verified real content).
- [x] SSJS access-form point grounded in HCL's own example code; framed as clarification, not a manufactured contradiction.
- [x] Unsourced getter (isSelect*) removed after review flag; setter form kept (example-confirmed).
- [x] Code example matches HCL's official SSJS form (`id.length()`, not JS `.length`).
- [x] Identifiers English; signatures verified (createNoteCollection/buildCollection/getFirstNoteID/getNextNoteID).
- [x] Inline-link diversity: 4 distinct URLs, each 2 (one per lang) = max 25% (<40%). Script-verified.
- [x] Frontmatter YAML parses; coversClass "NoteCollection" + apiLang "ssjs" resolves (map-lang-report ✓).
- [x] Internal cross-link slugs verified: java-notecollection (11/28), java-dxl-exporter-importer (10/04).
- [x] TYPE tag: none (pure SSJS reference/concept deep-dive — no runnable follow-along tutorial arc; TECH tag SSJS carries the signal).
- [x] Independent review: FIX → both items resolved → ship.
