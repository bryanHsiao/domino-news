---
title: "NoteCollection in SSJS: the Select conditions are set with setSelectXxx() methods, and you still have to buildCollection"
description: "An XPages backend tool sometimes needs to inventory a database's design elements, or pull specific forms / views together with data for a selective DXL export — that needs NoteCollection, which reaches design notes too, unlike DocumentCollection which only gives you documents. SSJS builds it the same way, from database.createNoteCollection(selectallflag). This covers the three SSJS-side things to watch: the class page lists Select* as read-write properties, but you actually drive them with setSelectForms()/isSelectForms() methods (HCL's own examples do); it's the same two-step model — set the Select flags / SelectionFormula / SinceTime, then call buildCollection(), and it's empty until you do; and iterating, getNextNoteID(noteid) takes the current id as a parameter, it isn't no-arg."
pubDate: 2026-12-12T07:30:00+08:00
lang: en
slug: ssjs-notecollection
tags:
  - "SSJS"
sources:
  - title: "NotesNoteCollection (JavaScript) (design + data elements, Select* read-write properties, SelectionFormula / SinceTime, built from createNoteCollection) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_NoteCollection.html"
  - title: "createNoteCollection (Database - JavaScript) (selectallflag:boolean selects all or none up front) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_createNoteCollection.html"
  - title: "getFirstNoteID / getNextNoteID (NoteCollection - JavaScript) (getNextNoteID takes the current id; returns a length-0 string when none follows) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_NoteCollection_getFirstNoteID.html"
relatedJava: []
relatedSsjs: []
coversClass: "NoteCollection"
apiLang: "ssjs"
cover: "/covers/ssjs-notecollection.webp"
coverStyle: "collage"
---

`DocumentCollection` only reaches data documents. But an XPages backend tool sometimes needs more than documents: inventory which design elements a database has, pull specific forms / views **together with data** for a selective DXL export, or "only the notes created after some date." That's `NoteCollection` — officially "Represents a collection of Domino design and data elements in a database.", and it **reaches design notes too**.

SSJS builds it from `database.createNoteCollection()`, on the same rhythm as LotusScript / Java. So this isn't a full tour ([the Java piece](/domino-news/en/posts/java-notecollection/) already covered the two-step model, `selectAllDesignElements`, and the `SelectionFormula` vs `SinceTime` difference). This is the three things you have to watch on the SSJS side.

---

## TL;DR

- SSJS builds it the same way, with [`database.createNoteCollection(selectallflag)`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_createNoteCollection.html) — signature `createNoteCollection(selectallflag:boolean) : NotesNoteCollection`. The parameter "Sets all the \"Select\" note collection properties true or false" — `false` means "select nothing up front, opt in after," `true` means "select everything up front."
- **The Select conditions are set via methods in SSJS.** The class page lists `SelectForms`, `SelectViews`, `SelectDocuments`… as **read-write properties**, but you actually flip them with the `setSelectForms(true)` setters — HCL's own examples write it that way.
- **Still two steps: set the conditions, then `buildCollection()`.** The docs say plainly "You must build the collection before it is usable." Forget the build and the collection is always 0.
- **The signature trap: `getNextNoteID(noteid)` takes the current id as a parameter**, it isn't no-arg. Writing it the `getNextDocument()` way is wrong.
- This is **backend / design-time** work: use it for a design inventory, a selective DXL export, or create-time batch processing — from a scheduled agent or an admin tool, not inside a partial refresh.

---

## Building and configuring it in SSJS

`createNoteCollection(selectallflag)` makes an empty shell; `selectallflag` decides whether you start "all selected" or "all unselected." Then you turn on the Select conditions you want — and here's the first SSJS point:

```javascript
var nc:NotesNoteCollection = db.createNoteCollection(false);  // start with nothing
nc.setSelectForms(true);        // want forms
nc.setSelectViews(true);        // want views
nc.setSelectDocuments(true);    // want data documents too
nc.buildCollection();           // ← compile it; without this the collection is unusable
```

The [class page](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_NoteCollection.html) lists `SelectForms`, `SelectViews`, `SelectDocuments`, `SelectAgents`, `SelectFolders`, `SelectImageResources` and a long tail of others as **read-write properties** — which looks like you'd assign them directly. But the actual SSJS access is method-style: boolean properties are flipped with setters like `setSelectForms(true)`; `SelectionFormula` (a string) via `setSelectionFormula(...)`; `SinceTime` (a `NotesDateTime`) via `setSinceTime(...)`. This isn't a doc contradiction — the SSJS reference lists the property names and access goes through the matching setter methods. HCL's own examples on the `createNoteCollection` and `buildCollection` pages write `nc.setSelectDocuments(true)`. Writing `nc.SelectForms = true` from the property name is the mistake.

To flip a whole batch of design flags at once, `selectAllDesignElements(true)` does it without going one by one.

## Two steps: set the conditions, then buildCollection

This is the core rhythm of the class, SSJS included. [`buildCollection()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_NoteCollection_buildCollection.html) (SSJS signature `buildCollection() : void`) is blunt about it: "You must build the collection before it is usable." and "The built collection contains the database notes determined by the current values of SelectionFormula, SinceTime, and the Select properties." — **the moment you build is when the current conditions get resolved into actual notes.** Forget the line and the symptom is "collection always 0." To re-select with new conditions, call `clearCollection()`, reset, and build again.

Two documented details worth keeping: initially "SelectionFormula and SinceTime select all notes" (unset = everything), and `SinceTime` filters on **creation** time, not modification time — don't mix those up.

## The signature trap: getNextNoteID takes the current id

Iteration doesn't look like `getNextDocument()`. `getFirstNoteID()` is no-arg and returns the first note id string; but [`getNextNoteID(noteid)`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_NoteCollection_getFirstNoteID.html) **wants you to pass the current id in** before it returns the next one:

```javascript
var id:string = nc.getFirstNoteID();
while (id.length() > 0) {                   // length 0 string when there's no next
  var doc:NotesDocument = db.getDocumentByID(id);   // note id → document
  // …handle doc…
  id = nc.getNextNoteID(id);                // ← pass the current id back in
}
```

Two official details: the `getNextNoteID` page says "If no next note exists, this method returns a string of length 0." (end on length 0, not null), and "This method throws an exception if the parameter is an invalid note ID." (a bad id throws). Call it no-arg out of `getNextDocument()` habit and it's simply wrong — this one bites hardest when porting an existing loop to SSJS.

## Backend, not a request

What you get is a note id string; turn it back into a `Document` with `database.getDocumentByID(id)`. A common downstream: `NoteCollection` is a good input to a **selective DXL export** — pick exactly "these design elements + this data," then hand it to a DxlExporter.

Place this work correctly in XPages: a design inventory, a whole-database DXL export, create-time batch processing — all **backend / design-time** tools. Run them from a scheduled agent, a build tool, or an admin page; don't wire "scan the whole database and build" into a partial-refresh event where the request thread carries it.

## What about Java and LotusScript?

The same `NoteCollection` class:

- **Java / LotusScript**: identical API; the deep dive is [the Java piece](/domino-news/en/posts/java-notecollection/) — the two-step model, `SelectionFormula`, `SinceTime`, and the same "pass the current id to `getNextNoteID`" trap. The DXL export/import traps themselves are in [the DXL exporter / importer piece](/domino-news/en/posts/java-dxl-exporter-importer/).
- **The SSJS difference** isn't behavior but access form (the Select* properties via `setSelectXxx()` setter methods) and context (backend / design-time tool, not an XPages request).
