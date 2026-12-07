# Research trail — ssjs-international (2026-12-11)

SSJS single-language deep-dive, counterpart to the already-published,
already-verified [java-international](../src/content/posts/zh-TW/2026-12-06-java-international.md)
(12/06). Full content pipeline including the mandatory independent review.

## Research chain

NotebookLM: not used this round. The load-bearing facts are member-level
read-only/getter signatures plus a cross-page sourcing point (the
sign convention lives on the `DateTime` TimeZone page, not the
`International` one) — method/property-page level, below the SSJS
reference notebook's class-level overviews. Went straight to WebFetch
on the official HCL 14.5.1 JavaScript reference (the documented
fallback); the property-meaning facts were lifted from the
already-source-verified java-international.

### Official SSJS pages verified (HTTP 200 real content, not SPA 404 shells)
- r_domino_International.html — class page. "Represents the international
  settings in the operating environment, for example, the Regional
  Settings in the Windows Control Panel." + verbatim "For remote (IIOP)
  operations, these settings represent the session's server." Access via
  "getInternational in Session". All 19 members marked **Read-only**:
  IsDateMDY/DMY/YMD, DateSep, TimeSep, DecimalSep, ThousandsSep,
  IsTime24Hour, AMString, PMString, CurrencySymbol, CurrencyDigits,
  IsCurrencySuffix/Space/Zero, Today/Yesterday/Tomorrow, TimeZone, IsDST.
- r_domino_International_IsDST.html — "Read-only. Indicates whether the
  time format reflects daylight savings time." `isDST() : boolean`.
- r_domino_International_TimeZone.html — "Read-only. The UTS/GMT value of
  the time zone." `getTimeZone() : int`. **No sign convention on this
  page** (the whole point of the TimeZone subsection).
- (cross-ref) DateTime TimeZone page — carries the sign convention: "the
  number of hours that must be added to the time to get Greenwich Mean
  Time when daylight-saving time is not in effect. It may be positive or
  negative." → a zone ahead of GMT (UTC+8) comes out negative.

## Contradiction check — the article's headline

**No doc-vs-doc contradiction this round** (unlike 12/10 newsletter). The
headline is a *deployment-fact* trap, not a documentation disagreement:
`International` honestly reflects "the machine the program runs on", and
for XPages server-side SSJS that machine is the server — so using it to
format for the visiting user's locale reads the wrong machine. The
primary source backs every step (operating-environment wording + the
IIOP/server line). The "use the view's locale instead"
(`facesContext.getViewRoot().getLocale()`) is standard JSF/XPages
behaviour, flagged in the article as a platform fact, not an
International-class claim — so no unsourced-fact violation.

## Independent review (content-pipeline step 6 — hard gate)

Reviewer: independent general-purpose subagent, instructed to re-fetch all
three official SSJS pages (+ the DateTime TimeZone page) itself and audit
each load-bearing claim against the primary source, and to separately
assess the `facesContext.getViewRoot().getLocale()` XPages claim.
**Verdict: SHIP.** All 6 claims CONFIRMED (3 verbatim-quoted lines match
exactly); the 19-member read-only list confirmed; SSJS getter forms
(isXxx for booleans, getXxx otherwise) correct; sign-convention sourcing
handled correctly (International page silent, DateTime page authoritative);
`facesContext.getViewRoot().getLocale()` confirmed as accurate standard
JSF/XPages behaviour and correctly flagged as a platform fact. No
mismatches, no identifier typos, no invalid SSJS. One optional non-blocking
nicety (the DateTime page states the add-to-GMT rule without an explicit
UTC+8 worked example — the draft's inference is still correct).

## Checklist
- [x] Every HCL claim traces to an official 14.5.1 SSJS page (verified real content).
- [x] The one non-HCL claim (view-locale) flagged as platform fact, independently confirmed, not propagated as a class fact.
- [x] Identifiers English; SSJS accessor spelling verified (isDST/getTimeZone/getInternational etc.).
- [x] Inline-link diversity: de-linked the duplicated International class-page link in both languages; combined max 2/6 = 33% (<40%). Script-verified.
- [x] Frontmatter YAML parses; coversClass "International" + apiLang "ssjs" resolves (map-lang-report ✓).
- [x] Internal cross-link slug verified: java-international (published 12/06).
- [x] TYPE tag: none (pure SSJS reference/concept deep-dive — no runnable follow-along tutorial arc; TECH tag SSJS carries the signal).
- [x] Independent review: SHIP (reviewer = independent fact-check subagent, re-fetched official docs).
