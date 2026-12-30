---
title: "Reading Attachments in XPages: document.getEmbeddedObjects() Doesn't Include Attachments — Use getAttachment"
description: "An XPages app needs to list or extract the files attached to a document. The obvious reach is document.getEmbeddedObjects() — and it comes back without your attachments, which is correct per the docs, not a bug: that method returns OLE objects, not file attachments. File attachments come from document.getAttachment(name) (one by name, and it finds attachments even outside a rich text item) or richTextItem.getEmbeddedObjects() (which does include them). And the real filename is Source, not Name — Name turns into an internal string for a duplicate attachment. This covers the three handles, Source vs Name, extractFile, and telling an attachment from an OLE object with Type / FileSize / ClassName."
pubDate: 2026-12-03T07:30:00+08:00
lang: en
slug: ssjs-embeddedobject
tags:
  - "XPages"
  - "SSJS"
sources:
  - title: "NotesEmbeddedObject (JavaScript) (OLE object / object link / file attachment) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_EmbeddedObject.html"
  - title: "getAttachment (NotesDocument - JavaScript) (finds attachments not in a rich text item too) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_getAttachment.html"
  - title: "EmbeddedObjects (NotesDocument - JavaScript) (does NOT include file attachments) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_EmbeddedObjects.html"
relatedJava: []
relatedSsjs: []
coversClass: "EmbeddedObject"
apiLang: "ssjs"
cover: "/covers/ssjs-embeddedobject.webp"
coverStyle: "art-deco"
---

An XPages app needs to work with the files attached to a document — list them, show their sizes, extract one to disk. The obvious reach is `document.getEmbeddedObjects()`, and it comes back **without your attachments**. That looks like a bug. It isn't — it's documented behaviour, and it's the single most common way people get this wrong.

The [`NotesEmbeddedObject`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_EmbeddedObject.html) class represents "any one of the following" — an embedded object, an object link, or a file attachment. Three different things share one class — and the method you'd instinctively call to enumerate them only sees *some* of them. This covers which handle actually sees attachments, how to get the real filename (it's not the obvious property), `extractFile`, and how to tell an attachment from an OLE object.

---

## Three handles, and only two of them see attachments

There are three ways to reach embedded objects from a document, and they do **not** return the same things:

| Handle | Returns | File attachments? |
|---|---|---|
| `document.getEmbeddedObjects()` | `Vector` | **no** — OLE objects only |
| `richTextItem.getEmbeddedObjects()` | `Vector` | **yes** |
| `document.getAttachment(name)` | one `NotesEmbeddedObject` | **yes** (by name) |

- [`document.getEmbeddedObjects()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_EmbeddedObjects.html) is the trap. Straight from the docs: "Unlike the EmbeddedObjects property in NotesRichTextItem, this property does not include file attachments, nor OLE/1 objects created in Notes® Release 3." So on a document whose only embedded content is a couple of attached PDFs, this returns an empty Vector — exactly as designed.
- `richTextItem.getEmbeddedObjects()` is the one that *does* include them: "This property includes OLE/1 and OLE/2 embedded objects and object links as well as file attachments." If you have the rich text item that holds the attachments (usually the Body), iterate this.
- [`document.getAttachment(name)`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_getAttachment.html) fetches one attachment by filename, and it's the most robust door: "You can use this method to find file attachments that are not contained in a rich text item (such as an attachment in a Release 2 database) as well as file attachments that are contained in a rich text item." It returns null if the name isn't found. (One quirk: the returned object's `Parent` is null, "since it was not accessed through a NotesRichTextItem.")

So the rule: **to get at file attachments, use `getAttachment(name)` when you know the name, or `richTextItem.getEmbeddedObjects()` to enumerate — never `document.getEmbeddedObjects()`.** That last one is for OLE objects.

## The real filename is Source, not Name

Once you have an `EmbeddedObject`, you'd reach for `Name` to get the filename. Usually right — but there's a case where it bites. From the docs, `Name` "returns the name of the file unless the attachment is a duplicate. If the attachment is a duplicate, this property returns an internal name." — attach two files called `report.pdf` to one document and the second one's `Name` is some internal string, not `report.pdf`.

`Source` has no such caveat: "For a file attachment, returns the file name of the original file." The `Name` page even points this out: "(The Source property returns the file name in all cases.)" So for displaying or saving under the real filename, read `Source`. Keep `Name` for the internal reference the other methods expect.

## extractFile: write the attachment to storage

`extractFile(path)` "Writes a file attachment to storage." The argument is "The path and file name where you want to store the extracted file" — a full path including the filename, not just a directory. It returns nothing.

```javascript
var body:NotesRichTextItem = doc.getFirstItem("Body");
var objs:java.util.Vector = body.getEmbeddedObjects();
var it = objs.iterator();
while (it.hasNext()) {
  var eo:NotesEmbeddedObject = it.next();
  if (eo.getType() == EmbeddedObject.EMBED_ATTACHMENT) {
    eo.extractFile("C:\\temp\\" + eo.getSource());   // Source = real filename
  }
}
```

One guard: `extractFile` is attachment-only — "For embedded objects and object links, this method throws an exception." So check `Type` first (below) if the item might hold OLE content. In XPages the usual way to let a user download an attachment is a bound File Download control; `extractFile` is for when your server-side code needs the bytes on disk — note it writes to the **server's** storage, not the browser.

## Telling an attachment from an OLE object: Type, FileSize, ClassName

Because one class covers three kinds of thing, you check which kind you're holding before calling attachment-only or OLE-only methods:

- `getType()` returns an `int` — one of `EmbeddedObject.EMBED_ATTACHMENT`, `EmbeddedObject.EMBED_OBJECT`, `EmbeddedObject.EMBED_OBJECTLINK`. (Compare against the named constants, not a literal — the docs list the names, not numeric values.)
- `getFileSize()` is "The size of a file attachment, in bytes." and "Returns 0 for embedded objects and links." — so a non-zero size also tells you it's an attachment.
- `getClassName()` "For file attachments, this property returns an empty string." — it carries the OLE class name only for OLE objects.

And of the OLE-only methods, `activate` and `getVerbs` throw if you call them on a file attachment (the `activate` page states it throws "an exception if you invoke it on an EmbeddedObject that is a file attachment") — the symmetric trap to `extractFile` throwing on an OLE object. Check `Type` and you avoid both.

## What about LotusScript and Java?

The same `NotesEmbeddedObject`:

- **LotusScript**: `NotesEmbeddedObject`, with the same `ExtractFile`, `Source` / `Name`, `Type`, and the same split — `NotesDocument.EmbeddedObjects` excludes attachments, `NotesRichTextItem.EmbeddedObjects` includes them, `GetAttachment` fetches one by name.
- **Java**: `EmbeddedObject`, the same API plus recycle — the full treatment is in [the Java EmbeddedObject piece](/domino-news/en/posts/java-embeddedobject/). Java hands you objects to recycle; XPages / SSJS doesn't need that.
- **What's SSJS-specific** isn't the API (it's shared) — it's the setting: in XPages you'll usually surface attachments through the bound File Upload / Download controls, and drop to these methods only when server-side code needs to read or extract the bytes. When you do, remember the one thing everyone hits first: `document.getEmbeddedObjects()` won't show you the attachments — reach through the rich text item or `getAttachment`, and read `Source` for the real filename.
