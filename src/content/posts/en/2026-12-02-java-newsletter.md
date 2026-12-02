---
title: "Newsletter in Java: formatDocument Renders One, formatMsgWithDoclinks Builds a Digest of Doclinks"
description: "A back-end Java agent needs to build a digest — email the new support tickets each morning, a daily roundup of documents matching a search. Domino's Newsletter class does it from a DocumentCollection, and it has exactly two methods that pull in opposite directions: formatDocument(db, n) renders one document (the nth, 1-based) into a message, while formatMsgWithDoclinks(db) turns the whole collection into one document full of doclinks. Both return a Document that is only in memory — nothing is saved or sent until you call save() or send() yourself. This covers createNewsletter, the two format methods, the DoScore / DoSubject / SubjectItemName knobs (which only affect formatMsgWithDoclinks and only on a sorted collection), and the default-view trap on the target database."
pubDate: 2026-12-02T07:30:00+08:00
lang: en
slug: java-newsletter
tags:
  - "Java"
sources:
  - title: "Newsletter class (Java) (createNewsletter from a DocumentCollection; two format methods) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESNEWSLETTER_CLASS_JAVA.html"
  - title: "formatMsgWithDoclinks (Newsletter - Java) (one document linking to each document in the collection) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMATMSGWITHDOCLINKS_METHOD_JAVA.html"
  - title: "formatDocument (Newsletter - Java) (renders the nth document, 1-based) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMATDOCUMENT_METHOD_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass: "Newsletter"
apiLang: "java"
cover: "/covers/java-newsletter.webp"
coverStyle: "low-poly-3d"
---

A back-end Java agent needs to build a digest: email the support tickets that came in overnight, a daily roundup of documents matching a search, a "here's what changed this week" summary. Domino's [`Newsletter`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESNEWSLETTER_CLASS_JAVA.html) class is the purpose-built tool — the docs call it a "Document or set of documents that contains information from, or links to, several other documents."

It's a small class — two methods, four properties — but the two methods pull in opposite directions, and that's the whole decision. `formatDocument(db, n)` renders **one** document (the nth in the collection) into a message. `formatMsgWithDoclinks(db)` turns the **whole collection** into a single document full of doclinks — the actual "newsletter." Pick the wrong one and you either send one email per document when you wanted a digest, or a digest when you wanted each document rendered.

And both share a trap worth stating up front: the Document they return is only in memory. **Nothing is saved or sent until you call `save()` or `send()` yourself.**

---

## Building one: createNewsletter from a collection

A `Newsletter` is built on Session from the collection of documents you want included:

```java
DocumentCollection dc = db.FTSearch("status = \"open\"", 0);
Newsletter news = session.createNewsletter(dc);
```

`createNewsletter` takes "The documents that you want included in the newsletter. Can be null." — so the collection can be empty / null, though a digest of nothing isn't much use. Note it's a **Session** method, not a `Newsletter` constructor; you never `new Newsletter()`.

## formatMsgWithDoclinks: the digest of links

This is the one that makes an actual newsletter. [`formatMsgWithDoclinks(Database db)`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMATMSGWITHDOCLINKS_METHOD_JAVA.html) returns "A document that contains a link to each document in the newsletter collection." — one output document, a doclink per collection member, built in `db`.

```java
Newsletter news = session.createNewsletter(dc);
news.setSubjectItemName("Subject");   // which item to show per doc
news.setDoSubject(true);
news.setDoScore(true);                // only meaningful on a sorted collection
Document msg = news.formatMsgWithDoclinks(db);
msg.appendItemValue("Form", "Memo");
msg.appendItemValue("Subject", "Open tickets digest");
msg.send(false, session.getUserName());   // ← nothing goes out until this line
```

The Body of that document can carry, per the docs: the database filename, a link to each document, the relevance score (if the collection is sorted and `DoScore` is on), each document's subject (if `DoSubject` is on and `SubjectItemName` is set), and the query that produced the collection. That's a genuine digest email, assembled for you.

## formatDocument: render one document, by number

The other method is for rendering individual documents. [`formatDocument(Database db, int index)`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMATDOCUMENT_METHOD_JAVA.html) returns "A document in db, containing a rendering of the nth document in the collection." — the content lands in the Body item. The index is **1-based**: "Use 1 to indicate the first document in the collection."

So `formatDocument` is one-at-a-time. To render a whole collection with it you loop:

```java
for (int j = 1; j <= dc.getCount(); j++) {
    Document doc = news.formatDocument(db, j);   // 1-based index
    doc.appendItemValue("Form", "Memo");
    doc.send(false, session.getUserName());      // one email per document
}
```

That's the fork: `formatMsgWithDoclinks` = one digest for the whole set; `formatDocument` in a loop = one rendered message per document. Choose by what the recipient should receive.

## DoScore / DoSubject / SubjectItemName: knobs for the digest only

These three properties shape what `formatMsgWithDoclinks` puts in the body. **They have no effect on `formatDocument`** — every one of their doc pages says so explicitly. Two of them also have preconditions that quietly no-op if you miss them:

- [`DoScore`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOSCORE_PROPERTY_JAVA.html) (`isDoScore` / `setDoScore`, default **true**) — "indicates if the newsletter includes the relevance score for each document." But it "applies only to newsletters with sorted collections" — "If a newsletter collection is unsorted, this property has no effect." A relevance score exists only for a sorted collection (the docs' own example is one from an `FTSearch`); built unsorted, `DoScore` has no effect.
- `DoSubject` (`isDoSubject` / `setDoSubject`, default **true**) — includes a subject string per document, but "must be used in conjunction with the SubjectItemName property." If you don't set `SubjectItemName`, `DoSubject` has no effect.
- `SubjectItemName` (`setSubjectItemName`) — "the name of the item on the documents of a newsletter that contains the text" to show as each document's subject. There's **no documented default**, so don't assume `"Subject"` — set it explicitly.

And the ordering is load-bearing: "You must set both SubjectItemName and IsDoSubject before calling FormatMsgWithDoclinks." Set the knobs first, then call the method — the same set-properties-then-call rhythm `Registration` has.

## The two traps

1. **Nothing is sent or saved by itself.** Both methods only build a Document in memory. The docs are explicit: "If you want to save the rendered document, you must explicitly call the save method" and "If you want to mail the rendered document, you must explicitly call the send method." Forget the `send()` / `save()` and your agent runs clean, produces no error, and mails nothing.
2. **The target database needs a default view.** `formatDocument` creates its output in `db`, and if `db` has no default view you get `Notes error: Special database object cannot be located.` Mailing to the user's own mail file (pass `null` for `db` to use the default mail database) sidesteps this; creating the newsletter doc in an arbitrary NSF does not.

## What about LotusScript and SSJS?

The same `Newsletter`:

- **LotusScript**: `NotesNewsletter`, built with `session.CreateNewsletter(collection)`, same `FormatDocument` / `FormatMsgWithDoclinks`, same `DoScore` / `DoSubject` / `SubjectItemName` — and the same "you must explicitly Save or Send the result." No recycle.
- **SSJS / XPages**: `session.createNewsletter()` exists, but assembling and mailing a digest is a back-end job — you'd run it from a scheduled agent, not an XPages request, and the certifier-less mail routing belongs on the server.
- **What's Java-specific** isn't the API (it's shared) — it's the setting: a scheduled Java agent that runs an `FTSearch`, wraps the hits in a `Newsletter`, and mails a digest is exactly what this class is for. Just remember the fork (`formatMsgWithDoclinks` digest vs `formatDocument` per-doc), that `DoScore` needs a sorted collection, and that the result ships only when you call `send()`.
