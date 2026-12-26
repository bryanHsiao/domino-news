---
title: "Auditing rich text doclinks in SSJS: a DocUnID of all zeros means it doesn't link to a document, and the target properties are writable"
description: "Working with existing doclinks and sections from XPages back-end SSJS. For doclinks: walk them with the navigator's getFirstElement/getNextElement and RTELEM_TYPE_DOCLINK; DocUnID and ViewUnID are 32 zeros when there's no target of that kind, which tells you whether a link points to a document, a view or a database; DBReplicaID, ServerHint, DocUnID and ViewUnID are all read-write, so you can retarget a link; HotSpotText can only be set on a hotspot link and never to an empty string; the SSJS docs don't list removeLinkage. For sections: beginSection only takes a bar color if you also pass a title style, and remove deletes the section's content along with it."
pubDate: 2026-12-26T07:30:00+08:00
lang: en
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-richtext-doclink-section
sources:
  - title: "NotesRichTextDoclink (JavaScript) (accessed through the navigator with RTELEM_TYPE_DOCLINK; property and method list; how to get hotspot text) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink.html"
  - title: "DocUnID (NotesRichTextDoclink - JavaScript) (read-write; 32 zeros when the link doesn't target a document) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink_DocUnID.html"
  - title: "HotSpotText (NotesRichTextDoclink - JavaScript) (empty string means not a hotspot; settable only on a hotspot link; can't be set to an empty string) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink_HotSpotText.html"
  - title: "NotesRichTextSection (JavaScript) (accessed through the navigator with RTELEM_TYPE_SECTION; remove deletes the content too) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextSection.html"
  - title: "beginSection (NotesRichTextItem - JavaScript) (three overloads; collapsed by default; can't wrap existing content) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextItem_beginSection.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextDoclink"
  - "RichTextSection"
apiLang: "ssjs"
cover: "/covers/ssjs-richtext-doclink-section.webp"
coverStyle: "pencil-sketch"
---

You've inherited an XPages application whose old documents have plenty of doclinks in their Body fields, all pointing at another database. That database has since moved and got a new replica ID, so the old links lead nowhere. You want a batch job in SSJS that finds the doclinks in each document, checks where they point, and fixes the ones that need it.

SSJS can do this, because most of a doclink's target properties are writable. This piece covers walking the links, telling what a doclink points to, and what you can change, then finishes with the collapsible sections that live in the same rich text. For **creating** doclinks and sections, see [the Java piece](/domino-news/en/posts/java-richtext-doclink-section/); the SSJS calls are the same.

---

## TL;DR

- **Walk them with the navigator.** The docs say to "use the RichTextNavigator methods in conjunction with the type RTELEM_TYPE_DOCLINK." `getFirstElement` / `getNextElement` return `null` when there's nothing left, which makes a tidy loop condition.
- **32 zeros in DocUnID or ViewUnID means no target of that kind.** The [`DocUnID`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink_DocUnID.html) page: "If the doclink does not target a document, this property is 32 zeros." ViewUnID says the same. Those two values separate document links, view links and database links.
- **The target properties are read-write.** `DBReplicaID`, `ServerHint`, `DocUnID`, `ViewUnID` and `DisplayComment` are all marked "Read-write", so you can retarget a link directly and then save the document.
- **HotSpotText has two limits.** You can only set it on a hotspot link, and never to an empty string. It can't turn a plain doclink into a hotspot, or a hotspot back into a plain link.
- **The SSJS docs have no removeLinkage.** Java has it (it drops the link and keeps the text); the SSJS class page doesn't list it and the matching page doesn't exist. In the SSJS docs, `remove()` is the only way to take a doclink out.
- **A section's remove takes its content with it.** Verbatim: "Removes the section and everything in the section."

---

## Walking the doclinks in an item

Per the [`NotesRichTextDoclink`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink.html) class page, existing doclinks come from the navigator. In SSJS, `getFirstElement(type)` and `getNextElement(type)` return `NotesBase`, or `null` when nothing is found:

```javascript
var rt:NotesRichTextItem = doc.getFirstItem("Body");
var nav:NotesRichTextNavigator = rt.createNavigator();

var link:NotesRichTextDoclink = nav.getFirstElement(RichTextItem.RTELEM_TYPE_DOCLINK);
while (link != null) {
    print(link.getDBReplicaID() + " / " + link.getDocUnID());
    link = nav.getNextElement(RichTextItem.RTELEM_TYPE_DOCLINK);
}
```

The `get` methods only return object elements (doclinks, sections, tables, attachments, OLE objects); asking for a text paragraph throws. [The SSJS navigator piece](/domino-news/en/posts/ssjs-richtext-navigator/) covers that.

## Telling what a doclink points to

A doclink can point to a document, a view or a whole database. There's no "link type" property, but the two UNID properties give you what you need:

- `DocUnID`: "If the doclink does not target a document, this property is 32 zeros."
- `ViewUnID`: "If the doclink does not target a view, this property is 32 zeros."

So you can sort them like this:

| DocUnID | ViewUnID | Link type |
|---|---|---|
| not all zeros | (ignored) | document |
| all zeros | not all zeros | view |
| all zeros | all zeros | database |

Checking `DocUnID` first is deliberate. The docs don't say whether a document link's `ViewUnID` is filled in, and checking documents first makes that question irrelevant. The table is inferred from the two sentences above; the docs don't present it as a classification.

```javascript
var ZERO = "00000000000000000000000000000000";

function linkKind(link:NotesRichTextDoclink) {
    if (String(link.getDocUnID()) != ZERO) return "document";
    if (String(link.getViewUnID()) != ZERO) return "view";
    return "database";
}
```

(`String(...)` turns the return value into a JavaScript string before comparing, so you don't have to think about whether it came back as a Java string.)

Two more properties you'll use: `ServerHint` is the server holding the target database ("This property is an empty string if the database is local."), and `DisplayComment` is the link's comment text ("Comment text of the doclink.").

## Retargeting: the target properties are writable

The docs mark all of these "Read-write"; in SSJS they come as get/set pairs:

| Property | Read | Write |
|---|---|---|
| DBReplicaID | `getDBReplicaID()` | `setDBReplicaID(replicaid)` |
| ServerHint | `getServerHint()` | `setServerHint(server)` |
| DocUnID | `getDocUnID()` | `setDocUnID(unid)` |
| ViewUnID | `getViewUnID()` | `setViewUnID(unid)` |
| DisplayComment | `getDisplayComment()` | `setDisplayComment(comment)` |

Back to the opening scenario, pointing links at the old database to the new replica ID:

```javascript
var OLD_REPLICA = "replica ID of the old database";
var NEW_REPLICA = "replica ID of the new database";

var rt:NotesRichTextItem = doc.getFirstItem("Body");
var nav:NotesRichTextNavigator = rt.createNavigator();
var changed = 0;

var link:NotesRichTextDoclink = nav.getFirstElement(RichTextItem.RTELEM_TYPE_DOCLINK);
while (link != null) {
    if (String(link.getDBReplicaID()) == OLD_REPLICA) {
        link.setDBReplicaID(NEW_REPLICA);
        changed++;
    }
    link = nav.getNextElement(RichTextItem.RTELEM_TYPE_DOCLINK);
}

if (changed > 0) {
    doc.save();   // back-end changes are only written when the document is saved
}
```

This only changes the replica ID. If the database also moved to another server, `ServerHint` needs changing too; document links carry a `DocUnID` and view links a `ViewUnID`, and if the matching UNIDs in the new database differ from the old ones, the link still won't open, so you'll need a mapping to update those as well. The docs only say these properties are writable and don't show a full migration, so try a few documents first and click the links in the Notes client before running the whole batch.

## Hotspot text: readable, with limits on changing it

A doclink shows up either as a small icon in the rich text or as clickable text, a hotspot. The [`HotSpotText`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink_HotSpotText.html) page says three things:

- "If this property is an empty string, the doclink is not a hotspot doclink."
- "You can set this property only for a hotspot doclink."
- "You cannot set this property to an empty string."

So an empty `getHotSpotText()` means a plain icon link. You can change the text only on a link that is already a hotspot; this property can't turn a plain link into a hotspot or a hotspot back into an icon. The hotspot's formatting is read with `getHotSpotTextStyle()` (read-only) and changed with `setHotSpotTextStyle(style)`.

One small wrinkle when reading hotspot text: the class page says you can get it by "navigating to the doclink, enclosing it in a RichTextRange, and retrieving the associated text with TextRun", but the `TextRun` property page calls it "meaningless" for `RTELEM_TYPE_DOCLINK`. The two pages disagree; `getHotSpotText()` is the simpler route.

## Deleting: the SSJS docs only have remove

`remove()` takes the whole doclink out of the rich text item. Java also has `removeLinkage()`, described as "Removes the doclink link from the rich text item while keeping hotspot text and formatting", available since Release 8.5.

The SSJS `NotesRichTextDoclink` class page doesn't list that method, and following the SSJS page naming to `r_domino_RichTextDoclink_removeLinkage.html` returns a 404. Whether SSJS can still reach it isn't documented; if you want to use it, try it in your own environment before it goes into production code.

## Sections: one thing to watch when creating, one when deleting

A collapsible section is a [`NotesRichTextSection`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextSection.html), also fetched through the navigator, with `RTELEM_TYPE_SECTION`. You create one with `beginSection` and `endSection` on `RichTextItem`, wrapping whatever you write in between, and the docs are explicit that "You cannot create a section containing existing rich text." (details in [the Java piece](/domino-news/en/posts/java-richtext-doclink-section/)).

The SSJS [`beginSection`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextItem_beginSection.html) has three overloads:

```javascript
beginSection(title:string)
beginSection(title:string, titlestyle:NotesRichTextStyle)
beginSection(title:string, titlestyle:NotesRichTextStyle, barcolor:NotesColorObject, expand:boolean)
```

There's no title-plus-bar-color version. To set the bar color you also pass a title style, and `expand` too (it defaults to `false`, collapsed):

```javascript
var titleStyle:NotesRichTextStyle = session.createRichTextStyle();
titleStyle.setBold(RichTextStyle.YES);
var bar:NotesColorObject = session.createColorObject();
bar.setRGB(220, 230, 241);

rt.beginSection("Details", titleStyle, bar, true);   // expanded
rt.appendText("Item A, item B, item C");
rt.endSection();
doc.save();
```

(Why `setBold` takes a constant rather than `true`: see [the SSJS rich text formatting piece](/domino-news/en/posts/ssjs-richtext-style/).)

When deleting, note that a section's `remove()` "Removes the section and everything in the section." Its content goes with it, unlike a doclink's `remove()`, which only takes the link itself.

Other properties: `getTitle()` / `setTitle()` for the title, `isExpanded()` / `setExpanded(flag)` for the expanded state. The `IsExpanded` page carries a Release 6 note: the value is reliable only when the section is set to "Don't auto expand or collapse" (the default) for the context the code runs in (previewed, opened for reading, opened for editing, or printed); with "Auto-expand section" or "Auto-collapse section" it isn't (the docs don't say whether this still applies to later releases). `BarColor` and `TitleStyle` are marked read-only, but `setBarColor` and `setTitleStyle` change them.

## What about LotusScript and Java?

- **LotusScript**: `NotesRichTextDocLink` / `NotesRichTextSection`, with properties named `DocUNID` / `ViewUNID`. Both classes are covered in [the NotesRichTextDocLink and NotesRichTextSection piece](/domino-news/en/posts/notes-rich-text-doclink/).
- **Java**: `RichTextDoclink` / `RichTextSection`; `get*` returns `Base` and needs a cast, objects need recycling, and `removeLinkage()` is documented. See [the Java piece](/domino-news/en/posts/java-richtext-doclink-section/).
- **On the SSJS side, remember**: `null` ends the walk, 32 zeros tells you the target type, the target properties are writable but need `doc.save()`, `HotSpotText` can't be set to an empty string, and the docs have no `removeLinkage`.
