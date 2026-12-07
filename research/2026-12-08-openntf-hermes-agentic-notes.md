# Research trail — openntf-hermes-agentic-notes (2026-12-08)

News / webinar-recap piece. No NotebookLM notebook applies (not a class
reference); primary source is the presenters' own slide deck, extracted
verbatim. Content pipeline: this is one of the 2 news pieces the user
reviews directly (user review = the fact-check gate here, in place of the
independent-model review used for class deep-dives).

## Sources & what each yielded

1. **Heiko Voigt's slide deck PDF** (primary) — fetched from
   https://heikos-blog.ghost.io/content/files/2026/11/LetsConnect-Agentic-2026-10-09-v2.pdf
   via the blog post https://heikos-blog.ghost.io/our-presentation-from-lets-connect/
   (post dated 2026-11-06). 30 slides, 16:9. WebFetch could not decode the
   text streams; extracted full text locally with **pymupdf** (fitz). Every
   technical claim in the article is lifted from this deck verbatim:
   - Slide 15 (the plugin): "Offers a local MCP Server and a local REST-API
     accessing the HCL Notes/Domino Environment with the currently active
     user id" / "Hermes Agent has its own Notes ID – access gets managed via
     standard ACLs" / "Wraps the REST-API into a local MCP Server" / extension
     point "calling LotusScript Agents and exchanging data via JSON" / "Works
     on a Domino Server as well – in conjunction with OIDC Authentication".
   - Slide 14 (demo stack): Mac Studio M1 Max, Ollama local LLM, Notes Client
     for Mac, "All is local – no hosted LLM, SaaS Provider or hosting provider".
     (Deck names a Qwen model via Ollama with a garbled size string
     "QWEN 3.8 27B" — article says "本地 Qwen 模型 / local Qwen model" without
     the number to avoid asserting a wrong model id.)
   - Slides 17-23 (demos): calendar invite auto-accept/decline; sensor→chart→
     Mattermost; threshold watchdog hourly 08:00-23:00, moisture <9% warns,
     edge-triggered with a state file (one warning per drying episode).
   - Slide 21: LotusScript Agents FindFreetime / ReadInvitations / ActOnInvitation
     exposed as MCP tools.
   - Slides 7-9 (agent/tools/skills definitions), 11-12 (why N/D), 25 (roadmap:
     quotes, ERP/SAP, DXL design elements) — article frames slide 25 as a
     roadmap, NOT shipped features (said so explicitly in both languages).
   - Presenters (slides 3-4): Heiko Voigt (Harbour Light Software / SIT GmbH,
     HCL Ambassador 2019-26, OpenNTF Board); Serdar Basegmez (OpenNTF
     Chairperson, HCL Ambassador 2020-26).

2. **Serdar Basegmez SpeakerDeck** (same title as the webinar, dated ~2026-10-22):
   https://speakerdeck.com/sbasegmez/lets-connect-2026-who-says-hcl-notes-cant-be-agentic-let-hermes-be-your-notes-butler
   — cited as the deck source. Not separately text-extracted (image deck); the
   Heiko PDF is the same talk and was the extraction source.

3. **OpenNTF webinars page**: https://www.openntf.org/webinars — cited as where
   the recording lands.

4. **MCP spec**: https://modelcontextprotocol.io/ — cited for the protocol
   footnote. Standard reference, not a claim-bearing source.

## Contradiction / uncertainty check

- **Webinar date discrepancy (flagged, not asserted):** Heiko's deck slide 28
  says the OpenNTF webinar is "27 November 2026 17:00 (CET)". The OpenNTF blog
  snapshot said "November 26, 11:00 AM New York". These conflict by ~a day and
  the timezones don't reconcile cleanly. **Resolution:** the article does NOT
  pin an exact webinar day — it says "late November 2026" and points readers to
  the OpenNTF webinars page for the recording. Let's Connect dates (Oslo 20 Oct,
  Stockholm 22 Oct 2026) ARE firm (slide 1) and are the ones anchored.
- **Qwen model string** garbled in the deck → not reproduced as a specific id.
- Roadmap items (slide 25) explicitly framed as "展望/roadmap, not shipped".
- Not an HCL product — said plainly ("community demo, not an HCL product").

## Checklist

- [x] Every technical claim traces to a verbatim deck line (slide noted above).
- [x] Identifiers kept English (MCP Server, REST API, OSGi, NSF, ACL,
      LotusScript Agent, Ollama, Notes ID, OIDC, DXL, JSON, Mattermost, Hermes).
- [x] AI acronyms footnoted (MCP, agent, LLM).
- [x] No unsourced "community consensus" / no invented facts.
- [x] Inline-link diversity: zh 3/3 distinct, en 4/4 distinct, combined max
      2/7 = 29% (< 40%). Verified by script.
- [x] Frontmatter YAML parses (both langs); no bare "" trap.
- [x] TYPE tag = Community (recap, not Tutorial — no runnable follow-along).
- [ ] User review (the ship gate for this news piece) — pending.
