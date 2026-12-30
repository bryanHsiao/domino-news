---
title: "Bulk Field Edits in XPages: stampAll Writes to Storage Without save() — and Your In-Memory Docs Won't See It"
description: "You need to set Status to archived on 5,000 matching documents in XPages. Looping getDocument / replaceItemValue / save is slow and heavy. ViewEntryCollection.stampAll does it in one call — but read the fine print: the values are written straight to storage so you don't call save(), yet it does not touch your in-memory NotesDocument objects (retrieve them again to see the change), and any pending edits of your own must be saved before you call it. This covers getting a collection, stampAll, FTSearch narrowing (by relevance, not view order), the intersect / merge / subtract set operations, and updateAll not being useful in SSJS."
pubDate: 2026-12-05T07:30:00+08:00
lang: en
slug: ssjs-viewentrycollection
tags:
  - "XPages"
  - "SSJS"
sources:
  - title: "NotesViewEntryCollection (JavaScript) (document entries in view order; FTSearch changes the collection) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection.html"
  - title: "stampAll (NotesViewEntryCollection - JavaScript) (written immediately to storage; no save needed) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection_stampAll.html"
  - title: "FTSearch (NotesViewEntryCollection - JavaScript) (narrows the collection in place, by relevance) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection_FTSearch.html"
relatedJava: []
relatedSsjs: []
coversClass: "ViewEntryCollection"
apiLang: "ssjs"
cover: "/covers/ssjs-viewentrycollection.webp"
coverStyle: "risograph"
---

You need to set `Status` to `"archived"` on every document matching a key — five thousand of them. The obvious loop (`getNextDocument` → `replaceItemValue` → `save` → repeat) works, but it opens, rewrites, and saves five thousand documents one at a time. [`NotesViewEntryCollection`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection.html) has a one-call answer: `stampAll`.

But `stampAll` has fine print that catches people, and it's the kind that produces a confusing "I set the value but it's still the old one" afterwards. The values go **straight to storage** — so you don't call `save()` — but the method "does not modify existing NotesDocument objects," so anything you're holding in memory still shows the old value. This covers getting a collection, `stampAll` and its three caveats, narrowing with `FTSearch`, the set operations, and one method that looks useful but the docs call "not useful" in SSJS.

---

## Getting a collection

A `ViewEntryCollection` is "a collection of view entries of type document sorted in view order." The scope is worth noting up front: "It does not include entries of type category and total." — categories and totals aren't in here; for those you'd use a `ViewNavigator`.

You get one from a view — `view.getAllEntries()`, `view.getAllEntriesByKey(key)`, `getAllReadEntries()` / `getAllUnreadEntries()`, or an empty one from `createViewEntryCollection()`. Because these entries are `NotesViewEntry` objects, they keep their column values and view order — the thing that separates this from a plain `NotesDocumentCollection`.

## stampAll: one call to storage, three things to know

[`stampAll(itemName, value)`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection_stampAll.html) "Replaces the value of a specified item in the documents of all the entries in a view entry collection." One call sets one item across the whole collection:

```javascript
var vc:NotesViewEntryCollection = view.getAllEntriesByKey("pending", true);
vc.stampAll("Status", "archived");   // every matching document, in one call
```

The three things the docs are explicit about:

1. **No `save()` needed.** "The item values are immediately written to the documents in storage." and "You do not have to use the save method of NotesDocument after this method." The write is already on disk when the call returns.
2. **Your in-memory documents go stale.** "This method does not modify existing NotesDocument objects. Documents must be retrieved again to see the changes." If you have a `NotesDocument` open and `stampAll` touches the same document, your in-memory copy still reads the old value — re-fetch it.
3. **Save your own edits first.** "any documents modified by your program must be saved before calling this method." Un-saved changes you made in memory can be lost against the direct-to-storage write, so commit them before you stamp.

And a convenience: "If the item does not exist, it is created." — so `stampAll` both sets and adds. This is the method the class exists for; the rest of the batch operations orbit it.

## Narrowing and combining the collection

Once you have a collection you can reshape it in place — all of these return `void` and mutate the collection itself:

- [`FTSearch(query[, maxdocs])`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection_FTSearch.html) narrows the collection to the full-text matches. Two things differ from a view's `FTSearch`: the result is "sorted by relevance with highest relevance first" — **not** view order — and "The current pointer is reset to the first document." `maxdocs` of 0 returns all; and like elsewhere, "If the database is not full-text indexed, this method works, but less efficiently" (no index required).
- `intersect` / `merge` / `subtract` are the set operations. Each takes a noteid (string or int) or a Notes object (`NotesDocument`, `NotesDocumentCollection`, `NotesViewEntry`, `NotesViewEntryCollection`), and the other collection "must be in the same database." `merge` adds "documents not already in the collection" (union), `subtract` removes the specified ones, `intersect` keeps only entries "also contained in the parameter." A caveat for this entry-based class: "View entries must point to documents."

So you can `getAllEntriesByKey`, then `FTSearch` to narrow further, then `stampAll` the survivors — a precise bulk edit without ever opening a document yourself.

## Batch actions — and one that isn't useful in SSJS

Other collection-wide actions:

- `removeAll(force)` "Permanently removes the documents associated with the entries in a view entry collection from a database." — `force` true removes "even if another user modifies the document after it is retrieved." Permanent deletion; treat it with the same care as any hard delete.
- `putAllInFolder(folderName[, createOnFail])` adds every document to a folder; `createOnFail` defaults to true (creates the folder if missing), and it "does nothing for that document" if the document is already in the folder.
- `markAllRead()` / `markAllRead(username)` — but "If the database does not track unread marks, all documents are considered read, and this method has no effect."
- `updateAll()` — **skip this one in XPages.** The docs are explicit: "As of Release 8.5.3, this method is not useful because JavaScript does not run in the context of an agent." It was for marking a collection processed by an agent; from SSJS it does nothing useful.

## Iterating, and the AutoUpdate guard

When you do need to walk the entries rather than batch them: `getFirstEntry()` returns null on an empty collection, and `getNextEntry()` / `getNextEntry(entry)` returns "The entry following the current or specified entry. If there is no next entry, returns null." (The official example recycles each entry as it goes.) Avoid `getNthEntry(n)` for iteration — it's 1-based but "Using this method to iterate through a loop is strongly discouraged for performance reasons," and "View collections are renumbered when deletions occur."

The AutoUpdate guard lives on the parent view, not the collection: the class page says "Avoid automatically updating the parent view by explicitly setting IsAutoUpdate to false." If the view auto-updates while you're batching, entries can be invalidated under you (`Entry not found in index`) — set `view.setAutoUpdate(false)` before building the collection.

## What about LotusScript and Java?

The same `NotesViewEntryCollection`:

- **LotusScript**: `NotesViewEntryCollection`, with the same `StampAll`, `FTSearch`, `Intersect` / `Merge` / `Subtract`, `RemoveAll`. `StampAll` has the same "written immediately to storage, no Save needed" semantics.
- **Java**: `ViewEntryCollection`, the same API — the full treatment is in [the Java ViewEntryCollection piece](/domino-news/en/posts/java-viewentrycollection/), which also covers recycling entries.
- **What's SSJS-specific** isn't the API (it's shared) — it's the setting: in XPages you'll build the collection with [`getAllEntriesByKey`](/domino-news/en/posts/ssjs-view/), stamp or fold it, and pair it with [`ViewEntry`](/domino-news/en/posts/ssjs-viewentry/) for reading columns. Remember `stampAll` writes straight to storage (re-fetch to see it, save your own edits first), `FTSearch` reorders by relevance, and `updateAll` isn't useful here.
