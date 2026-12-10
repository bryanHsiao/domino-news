---
title: "Newsletter in SSJS: same class, but the two reference pages disagree on IsDoScore's default"
description: "XPages sometimes needs a digest mail too — a scheduled agent gathers the documents matching a query and ships one doclink-packed message. SSJS uses the same backend Newsletter class as LotusScript / Java: session.createNewsletter(collection) builds it, formatMsgWithDoclinks makes the digest, formatDocument renders one at a time, and the returned Document still lives only in memory until you save or send it. Two things are SSJS-specific to watch: access is via isDoScore()/setDoScore(), getSubjectItemName()/setSubjectItemName(); and IsDoScore's default — the SSJS page says false, the Java page says true, for the same property. The takeaway is one line: don't bet on the default, set it before you call formatMsgWithDoclinks."
pubDate: 2026-12-10T07:30:00+08:00
lang: en
slug: ssjs-newsletter
tags:
  - "SSJS"
sources:
  - title: "NotesNewsletter (JavaScript) (built from a DocumentCollection via createNewsletter, two format methods) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Newsletter.html"
  - title: "createNewsletter (Session - JavaScript) (takes a DocumentCollection, may be null) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_createNewsletter.html"
  - title: "isDoScore / setDoScore (Newsletter - JavaScript) (the SSJS page lists default false) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Newsletter_IsDoScore.html"
relatedJava: []
relatedSsjs: []
coversClass: "Newsletter"
apiLang: "ssjs"
cover: "/covers/ssjs-newsletter.webp"
coverStyle: "bw-grain"
---

Every so often the XPages side needs to build a digest mail: a scheduled agent pulls the day's new tickets and ships one doclink-packed message to whoever's on call. The backend class for that is `Newsletter` — not an XPages-only thing, but the same backend class LotusScript and Java use.

So this isn't a full tour ([the Java piece](/domino-news/en/posts/java-newsletter/) already covered the `formatMsgWithDoclinks` digest, the per-document `formatDocument`, and the "nothing sends unless you call send" trap). This is about the two things you have to watch on the SSJS side: **how the methods are named**, and **a default value the official docs disagree with themselves on**.

---

## TL;DR

- SSJS builds it the same way, with [`session.createNewsletter(collection)`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_createNewsletter.html) from a `NotesDocumentCollection` — signature `createNewsletter(collection:NotesDocumentCollection) : NotesNewsletter`, and the collection may be null.
- Properties are accessed via getter/setter methods: `isDoScore()` / `setDoScore(flag)`, `isDoSubject()` / `setDoSubject(flag)`, `getSubjectItemName()` / `setSubjectItemName(name)`. The getter carries `is`, the setter doesn't (`setDoScore`, not `setIsDoScore`).
- **The default-value trap**: the SSJS `IsDoScore` page lists the default as **false**; the Java `DoScore` page lists it as **true**. Same property, two official pages, opposite defaults. Don't bet — set it.
- Everything else matches Java: the returned Document lives only in memory, so call `save()` / `send()` yourself; `IsDoScore` only affects `formatMsgWithDoclinks` output and only on a sorted collection; the target DB needs a default view.
- This is **backend** work: run it from a scheduled agent, not inside an XPages request (partial refresh).

---

## Building and configuring it in SSJS

`Newsletter` lives in the `Domino` library in SSJS. The [class page](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Newsletter.html) describes it as a "Document or set of documents that contains information from, or links to, several other documents." and says to build it with `createNewsletter in Session` and a `DocumentCollection` — you never `new` it.

```javascript
var dc:NotesDocumentCollection = db.FTSearch("status = \"open\"", 0);
var news:NotesNewsletter = session.createNewsletter(dc);

news.setSubjectItemName("Subject");  // which item to use as each doc's title
news.setDoSubject(true);
news.setDoScore(true);               // turn scores on explicitly if you want them (see below)
var msg:NotesDocument = news.formatMsgWithDoclinks(db);
msg.appendItemValue("Form", "Memo");
msg.appendItemValue("Subject", "Open tickets digest");
msg.send(false, session.getUserName());   // ← only this line actually mails it
```

The same fork as Java: `formatMsgWithDoclinks(db)` turns the whole collection into **one** doclink-packed digest; `formatDocument(db, index)` (index is **1-based**) renders **one** document at a time, so a whole batch means your own loop. Pick by whether the recipient should get one digest or one mail per document.

## SSJS method naming: getter has `is`, setter doesn't

These properties are listed on the SSJS class page as `IsDoScore`, `IsDoSubject`, `SubjectItemName`, but the actual access is method-style, and the signatures are easy to get wrong:

| Property | getter | setter |
|---|---|---|
| IsDoScore | `isDoScore() : boolean` | `setDoScore(flag:boolean) : void` |
| IsDoSubject | `isDoSubject() : boolean` | `setDoSubject(flag:boolean) : void` |
| SubjectItemName | `getSubjectItemName() : string` | `setSubjectItemName(name:string) : void` |

Two things to note: the boolean getters start with `is` (`isDoScore`), but the setters drop it (`setDoScore`, not `setIsDoScore`); and `SubjectItemName` is a plain `get` / `set`. `SubjectItemName` has no documented default, so don't assume `"Subject"` — set it explicitly. The docs also state that you must set both `SubjectItemName` and `IsDoSubject` **before** calling `formatMsgWithDoclinks`.

## The default they disagree on

This is the part worth flagging. `IsDoScore` decides whether the digest includes each document's relevance score. Its default is documented differently in the two references:

- **SSJS** ([`IsDoScore` JavaScript page](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Newsletter_IsDoScore.html)): the legal-values table marks **false** as default.
- **Java** (`DoScore` Java page): the legal-values table marks **true** as default.

Same underlying class, same property, opposite documented defaults. I can't tell from the docs which is the real runtime default (that would need testing in each environment to count), but for someone writing code the conclusion holds without the test: **don't rely on this default.** `IsDoScore` only matters when you use `formatMsgWithDoclinks` on a sorted collection — exactly the case where you should be calling `setDoScore(true)` deliberately anyway; everywhere else it's a no-op. Treat it as a "say it if you want it" switch and the doc discrepancy can't bite you.

(This is also why [the Java `Newsletter` piece](/domino-news/en/posts/java-newsletter/) saying "default true" isn't wrong — it follows the Java page. Both faithfully mirror their own reference; the references just disagree.)

## Shared with Java, but remember it's backend

The rest behaves like Java / LotusScript; three points are just especially easy to forget in an XPages setting:

1. **Nothing sends or saves unless you do it.** Both format methods only build a Document in memory. SSJS won't finish the job for you.
2. **The target DB needs a default view**, or `formatMsgWithDoclinks` / `formatDocument` throws "Special database object cannot be located." Passing `db` as null to use the user's default mail file sidesteps it.
3. **This is backend, not a request.** Building digests and mailing belongs to a scheduled agent; don't wire it into a partial-refresh event where one user's button fires a whole batch send — the request thread shouldn't carry that.

## What about Java and LotusScript?

The same `Newsletter` class:

- **Java / LotusScript**: identical API; the deep dive is [the Java `Newsletter` piece](/domino-news/en/posts/java-newsletter/) — `createNewsletter`, the two format methods, the three switches, and the "you must send it yourself" finish, all the same. The one cross-language thing to keep in mind is that `IsDoScore` default documented as true on the Java page.
- **The SSJS difference** isn't in behavior but in naming (the `isDoScore` / `setDoScore` method-style access) and context (backend/scheduled, not an XPages request).
