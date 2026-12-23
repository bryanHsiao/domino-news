---
title: "Doclinks and sections in rich text from Java: one is built with appendDocLink's single parameter, the other wrapped by beginSection/endSection"
description: "In back-end Domino Java, rich text has two structured blocks beyond text and tables: a doclink (to a document / view / database) and a collapsible section. This covers RichTextDoclink and RichTextSection: their creation is asymmetric — a doclink via RichTextItem.appendDocLink, whose first parameter takes a Document, a View, or a Database; a section via beginSection + endSection wrapping, which can't wrap existing content. Reading either goes through a navigator (RTELEM_TYPE_DOCLINK / SECTION) and a cast. Plus doclink's remove vs removeLinkage, and the docs' own inconsistency where RichTextSection's BarColor is marked read-only yet setBarColor exists."
pubDate: 2026-12-23T07:30:00+08:00
lang: en
tags:
  - "Java"
slug: java-richtext-doclink-section
sources:
  - title: "RichTextDoclink class (Java) (Represents a doclink; DocUnID / ViewUnID / DBReplicaID; remove / removeLinkage; new with Release 6.5) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTDOCLINK_CLASS_JAVA.html"
  - title: "RichTextSection class (Java) (Represents a collapsible section; BarColor / IsExpanded / Title / TitleStyle; accessed via navigator RTELEM_TYPE_SECTION) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTSECTION_CLASS_JAVA.html"
  - title: "RichTextItem class (Java) (appendDocLink / beginSection / endSection all live on this class) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTITEM_CLASS_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextDoclink"
  - "RichTextSection"
apiLang: "java"
cover: "/covers/java-richtext-doclink-section.webp"
coverStyle: "low-poly-3d"
---

Rich text isn't only text and tables. You're assembling a notification email in back-end Domino Java and want a doclink that "jumps to that order"; or producing a report and want to tuck the line items into a collapsible section. Each of these structured blocks is represented by a class: `RichTextDoclink` and `RichTextSection`.

They go together here because **their creation works differently, and neither is what you'd first guess**: a doclink uses `RichTextItem.appendDocLink`, whose first parameter takes a `Document`, a `View`, or a `Database` all in one; a section isn't a `new` or an appended object but a pair, `beginSection` + `endSection`, that **wraps** content — and it can't wrap existing content. Reading either back then goes through a navigator. This pins those down, plus a few Java-side details.

---

## TL;DR

- **A doclink is built with appendDocLink, one parameter taking three types.** [`RichTextDoclink`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTDOCLINK_CLASS_JAVA.html) has no constructor; on [`RichTextItem`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTITEM_CLASS_JAVA.html) you use `appendDocLink`, and its first parameter `linkTo` takes a `Document`, a `View`, or a `Database` — what you link to decides whether it's a document, view, or database link.
- **A section is wrapped by beginSection / endSection, and can't wrap existing content.** `RichTextItem`'s `beginSection(title, …)` opens it, `endSection` closes it, and content appended in between is tucked into the collapsible section. The official BeginSection page states "You cannot create a section containing existing rich text." — you can only write new content, not frame existing content.
- **Reading either goes through a navigator + cast.** To read an existing doclink / section, use `RichTextNavigator` with `RTELEM_TYPE_DOCLINK` / `RTELEM_TYPE_SECTION`; on the Java side `get*` returns a `Base` you cast to `RichTextDoclink` / [`RichTextSection`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTSECTION_CLASS_JAVA.html) (see [the Java navigator piece](/domino-news/en/posts/java-richtext-navigator/)).
- **doclink's remove vs removeLinkage.** `remove()` takes the whole doclink out of the item; `removeLinkage()` only strips the link, keeping the hotspot text and formatting. For "keep the text but it's no longer a link," use the latter.
- **Docs inconsistency: the section's `BarColor` is marked read-only, yet `setBarColor()` exists.** The class page lists `BarColor` as Read-only, but the method list has `setBarColor` — a small contradiction in the page itself; use the method to set the color.
- **Java side**: methods `throws NotesException`, objects need recycle, and the getter names are `getDocUnID` / `getViewUnID` (note the `UnID`), `getDBReplicaID`.

---

## doclink: appendDocLink, one parameter taking three types

A doclink grows out of `RichTextItem.appendDocLink` in Java. Per the docs (the LotusScript AppendDocLink page is the fullest), the first parameter `linkTo` takes one of three types: `Database`, `View`, or `Document` — "The database, view, or document to which you want to link." Which one you link to is which kind of link the doclink is.

```java
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");
rt.appendText("Order details: ");
rt.appendDocLink(orderDoc, "Jump to order");   // link a document; the 2nd arg is the hover comment
```

The common form of `appendDocLink` is `(linkTo, comment)`, plus an optional hotspot text (which, if given, becomes clickable boxed text in the rich text). One easily-missed precondition: the docs say "For this method to work you must set a default view in the database." — the target database needs a default view for this to work.

To read an existing doclink's properties, use the Java getters (mind the casing): `getDocUnID()` (target document UNID), `getViewUnID()` (target view UNID), `getDBReplicaID()` (target database replica ID), `getServerHint()`, `getDisplayComment()`, `getHotSpotText()`. Of these `HotSpotTextStyle` is read-only (getter only). Which UNID / replica ID is set corresponds to whether it links to a document, a view, or a database — though the docs don't organize these into "three kinds of doclink"; that's inferred from the properties themselves.

### remove or removeLinkage?

Two methods one word apart, very different:

- `remove()` — takes the whole doclink out of the rich text item, text and all.
- `removeLinkage()` — strips only the "link" part, **keeping the hotspot text and formatting**.

For "keep this text but it's no longer a jumpable link," use `removeLinkage`; to clear the whole thing, `remove`.

## section: wrapped by beginSection / endSection

A section's creation is the least intuitive: it's not a `new`, nor appending a section object, but a pair of methods on `RichTextItem` that **wrap** content:

```java
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");
rt.beginSection("Advanced settings");   // open a section; the parameter is the title
rt.appendText("This content goes into the collapsible block");
rt.addNewLine(1);
rt.appendText("The user can collapse it");
rt.endSection();                        // close it
```

`beginSection`'s full parameters (per the LotusScript BeginSection page) are `title` (required), then optional `titleStyle` (a `RichTextStyle`), `barColor` (a `ColorObject`), and `expand` (Boolean, default `False`, i.e. collapsed by default). The key limit is stated plainly: "You cannot create a section containing existing rich text." — you can only `beginSection` → write new content → `endSection`; you **can't** frame content already in the item as a section. To make existing content a section, you rebuild that span.

To read an existing section's properties: `getTitle()`, `isExpanded()` (read-write), `getBarColor()`, `getTitleStyle()`. There's a small contradiction in the page itself: `BarColor` and `TitleStyle` are both marked Read-only (getter only), but the method list has `setBarColor()` and `setTitleStyle()` — to change the color / title style, use those methods; don't be boxed in by the Read-only marker on the property.

## Reading: both go through a navigator + cast

Creation differs, but **reading an existing** doclink / section takes the same path: `RichTextNavigator` with a type constant.

```java
RichTextNavigator nav = rt.createNavigator();
// find the first section
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_SECTION)) {
    RichTextSection sec = (RichTextSection) nav.getFirstElement();   // returns Base, cast
    System.out.println("section title: " + sec.getTitle());
    sec.recycle();
}
nav.recycle();
```

`get*` returns `Base` in Java, so you cast to `RichTextSection` / `RichTextDoclink`; and these are back-end objects, so recycle when done. The type constant lines up with the cast target: `RTELEM_TYPE_SECTION` → `RichTextSection`, `RTELEM_TYPE_DOCLINK` → `RichTextDoclink`. (Why text types can't use `get*` — that trap is in [the Java navigator piece](/domino-news/en/posts/java-richtext-navigator/).)

## A complete example

Produce a body paragraph: first a doclink to an order document, then line items tucked into a section.

```java
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");

rt.appendText("Related order: ");
rt.appendDocLink(orderDoc, "Open order");   // doclink to a document
rt.addNewLine(1);

rt.beginSection("Details (collapsible)");   // section wrapping starts
rt.appendText("Item A … Item B … Item C");
rt.endSection();                            // wrapping ends

doc.save();                                 // back-end mutation needs the save
```

A doclink is appended; a section is wrapped with begin/end — keep the two creation patterns straight and you won't reach for the wrong API.

## What about SSJS and LotusScript?

`RichTextDoclink` / `RichTextSection` are back-end classes, shared across the three languages:

- **LotusScript**: `NotesRichTextDocLink` / `NotesRichTextSection`, `AppendDocLink` / `BeginSection` (PascalCase); property names `DocUNID` / `ViewUNID` (LS uses all-caps UNID). Same semantics.
- **SSJS / XPages**: camelCase method names, no manual recycle, no `NotesException` to handle; the rest (appendDocLink to build a doclink, beginSection to wrap, navigator to read) is the same.
- **What's extra on the Java side**: `throws NotesException`, `get*` returns a `Base` you cast, recycle, and the getter casing `getDocUnID` / `getViewUnID` / `getDBReplicaID`.
