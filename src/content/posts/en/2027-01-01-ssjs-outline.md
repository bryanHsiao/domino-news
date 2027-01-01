---
title: "Moving a Notes outline into XPages navigation with SSJS: getOutline throws when it's missing, and hide settings are read separately"
description: "When moving an app to XPages, you can reuse the database's existing Notes outline as web navigation by reading it in SSJS with NotesOutline / NotesOutlineEntry and handing it to a repeat. This piece covers what trips you up when reading it: database.getOutline doesn't return null for a missing outline, it throws; hiding comes from three settings, isHidden, isHiddenFromWeb and the hide formula, where isHidden on read reflects the current user's context and this API won't evaluate the hide formula for you; getLevel gives you indentation and getType tells you whether to read getURL or getNamedElement. It ends with one difference when writing: the SSJS createEntry page doesn't list the string overload that takes asChild, so by the docs, creating a child entry takes createEntry followed by moveEntry."
pubDate: 2027-01-01T07:30:00+08:00
lang: en
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-outline
sources:
  - title: "NotesOutline (JavaScript) (represents an outline in a database; navigation and manipulation methods) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Outline.html"
  - title: "getOutline (NotesDatabase - JavaScript) (An exception occurs if the outline does not exist; the official example uses try/catch) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_getOutline.html"
  - title: "IsHidden (NotesOutlineEntry - JavaScript) (current user context on read, all contexts on write; see IsHiddenFromWeb etc. for precision) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_OutlineEntry_IsHidden.html"
  - title: "Type (NotesOutlineEntry - JavaScript) (OutlineEntry.OUTLINE_TYPE_URL / NAMEDELEMENT / NOTELINK / ACTION and other constants) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_OutlineEntry_Type.html"
  - title: "createEntry (NotesOutline - JavaScript) (syntax lists six overloads; the string ones stop at referenceEntry) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Outline_createEntry.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "Outline"
  - "OutlineEntry"
apiLang: "ssjs"
cover: "/covers/ssjs-outline.webp"
coverStyle: "stained-glass"
---

A Notes app that's been in use for over a decade is moving to XPages. Its navigation in Notes is an outline: three levels, twenty-odd entries, some marked hidden on the web, some hidden by role through a hide formula. You don't want to rebuild it by hand in XPages, so you plan to read the outline in SSJS and hand it to a repeat.

Reading an outline uses `NotesOutline` and `NotesOutlineEntry`. [The LotusScript piece](/domino-news/en/posts/notes-outline/) covers the properties and constants, and [the Java piece](/domino-news/en/posts/java-outline/) covers changing the tree through parameters. This one covers what to watch for when reading an outline with SSJS in XPages: getting the outline, deciding what's hidden, working out link targets, and finally one place where the SSJS docs differ from Java when writing.

---

## TL;DR

- **A missing outline throws.** The [`getOutline`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_getOutline.html) page says "An exception occurs if the outline does not exist.", so wrap it in `try/catch`; checking for `null` isn't enough.
- **Hiding comes from three settings.** On read, [`isHidden()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_OutlineEntry_IsHidden.html) means "hidden in the current user context"; hidden on the web is `isHiddenFromWeb()`, and conditional hiding is `getUseHideFormula()` and `getHideFormula()`. `NotesOutlineEntry` has no method that evaluates the hide formula, only its text; whether `isHidden()` factors it in on read, the docs don't say.
- **getLevel for indentation, getType for links.** When [`getType()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_OutlineEntry_Type.html) returns `OutlineEntry.OUTLINE_TYPE_URL`, read `getURL()`; for `OUTLINE_TYPE_NAMEDELEMENT`, read `getNamedElement()`.
- **Skip a hidden parent's children with it.** Skip only the parent and, given `getNext`'s depth-first order (inferred), its children end up under a different parent.
- **The SSJS docs don't list the string overload with asChild.** The [`createEntry`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Outline_createEntry.html) syntax stops at `createEntry(entryName, referenceEntry)`, so by the docs, a child entry takes `createEntry` followed by `moveEntry`.

---

## Getting the outline: try/catch, not a null check

[`NotesOutline`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Outline.html) comes from `database.getOutline(name)`. The SSJS `getOutline` page makes a point of saying:

> An exception occurs if the outline does not exist.

So with a mistyped outline name, or a database that doesn't have that outline, you don't get `null`, you get an exception. The official example wraps it in `try/catch` too:

```javascript
var outline:NotesOutline;
try {
    outline = database.getOutline("MainNav");
} catch (e) {
    return [];   // no such outline: return empty navigation
}
```

`getOutline` takes the outline's name.

## Deciding what's hidden: read the three settings separately

An outline entry can be hidden in three ways, and the SSJS pages describe each clearly:

| Method | What the docs say |
|---|---|
| `isHidden()` | "Indicates whether an entry is hidden in the current user context (read) or hides the entry in all contexts (write)." |
| `isHiddenFromWeb()` | "Indicates whether an entry is hidden in the context of a Web browser." |
| `getUseHideFormula()` / `getHideFormula()` | "Indicates whether an entry is hidden when the hide formula is true." / the hide formula's text |

`isHidden()` reads "the current user context", which the docs say "can be the Notes client or a Web browser". Whether it takes the hide formula into account, the docs don't say. The `isHidden()` page itself points elsewhere: "To read and write the hide properties with precision, see IsHiddenFromNotes, IsHiddenFromWeb, HideFormula, and UseHideFormula."

Since `isHidden()` depends on "the current user context", which the docs don't define for server-side XPages, the example doesn't rely on it and reads only the web and formula settings:

- `isHiddenFromWeb()` is true: the entry was never meant for the web in Notes, so skip it.
- `getUseHideFormula()` is true: `getHideFormula()` returns the formula's text. `NotesOutlineEntry` has no method that evaluates it, so either skip these entries for now or write an equivalent check on the XPages side based on what the formula does. The example skips them, which is less likely to show something that should stay hidden.

## Working out links: check getType

What an entry points to is given by [`getType()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_OutlineEntry_Type.html). The constants on the SSJS page include `OutlineEntry.OUTLINE_TYPE_URL`, `OUTLINE_TYPE_NAMEDELEMENT`, `OUTLINE_TYPE_NOTELINK` and `OUTLINE_TYPE_ACTION`, written with the `OutlineEntry.` prefix. What to read for each:

- `OUTLINE_TYPE_URL`: `getURL()`; the docs say "This property applies if the outline entry type is OUTLINE_TYPE_URL."
- `OUTLINE_TYPE_NAMEDELEMENT`: `getNamedElement()` returns the element's name, and `getEntryClass()` tells you whether it's a view, form or page.
- `OUTLINE_TYPE_NOTELINK`: `getView()`, `getDocument()` and `getDatabase()`, each documented as "or null" and each applying only to certain entry classes.
- `OUTLINE_TYPE_ACTION`: `getFormula()` returns the text of a formula action meant for Notes; doing the same thing in XPages means writing it separately.

Which XPage a Notes view name maps to differs from app to app, so the example only hands over the element name, and your XPages decide how the URL is built.

## Traversal order and indentation: use getLevel

`getLevel()` returns the entry's level, and "Level 0 is the top level.", which is just what indentation needs.

Walk with `getFirst()` and `getNext()`. The `getNext` page says "Gets the entry immediately following a specified entry", while the `getNextSibling` page specifically says "at the same level"; side by side, `getNext` isn't limited to one level. [The LotusScript piece](/domino-news/en/posts/notes-outline/) also describes `GetNext` as depth-first, going into children first.

That raises one thing to handle: when a parent is skipped, its children still come along one by one afterwards. Skip only the parent, and its children show up under the previous parent. The example handles this by remembering the skipped level and skipping everything after it with a higher level. This follows from the depth-first order; for a complicated outline, print each label and level once to confirm the order.

## Full example: turn the outline into an array for a repeat

In a server-side script library:

```javascript
function getNavItems(outlineName) {
    var items = [];
    var outline:NotesOutline;
    try {
        outline = database.getOutline(outlineName);
    } catch (e) {
        return items;                       // no such outline
    }

    var skipBelow = -1;                     // level of a skipped parent; -1 means none
    var entry:NotesOutlineEntry = outline.getFirst();
    while (entry != null) {
        var level = entry.getLevel();
        if (skipBelow >= 0 && level > skipBelow) {
            entry = outline.getNext(entry); // under a skipped parent: skip too
            continue;
        }
        skipBelow = -1;

        if (entry.isHiddenFromWeb() || entry.getUseHideFormula()) {
            skipBelow = level;              // skip this entry and its children
            entry = outline.getNext(entry);
            continue;
        }

        var target = "";
        var type = entry.getType();
        if (type == OutlineEntry.OUTLINE_TYPE_URL) {
            target = entry.getURL();
        } else if (type == OutlineEntry.OUTLINE_TYPE_NAMEDELEMENT) {
            target = entry.getNamedElement();
        }
        items.push({ label: entry.getLabel(), level: level, type: type, target: target });

        entry = outline.getNext(entry);
    }
    return items;
}
```

Add the script library to the XPage's Resources first (for example `<xp:script src="/nav.jss" clientSide="false" />`), then show it with a repeat, using `level` for indentation:

```xml
<xp:repeat value="#{javascript:getNavItems('MainNav')}" var="item">
    <xp:div style="#{javascript:'padding-left:' + (item.level * 16) + 'px'}">
        <xp:text value="#{javascript:item.label}" />
    </xp:div>
</xp:repeat>
```

The example only shows the label. To turn `target` into a link, build it from `type` and your XPages URL scheme, as described in the previous section.

## A difference when writing: a child entry takes two steps

If you also want to change the outline from XPages, note that the SSJS [`createEntry`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Outline_createEntry.html) page differs from Java. Its syntax lists six overloads: four `createEntry(fromEntry, ...)` ones for copying, plus `createEntry(entryName)` and `createEntry(entryName, referenceEntry)`. Java also has `createEntry(String, OutlineEntry, boolean, boolean)`, which sets `after` and `asChild` in one call; the SSJS page doesn't list it (nor `createEntry(String, OutlineEntry, boolean)`, which takes only `after`).

The SSJS parameter table still describes `after` and `asChild`, but in the syntax lines, only the `fromEntry` overloads take them. Going only by the SSJS docs, creating a child entry by name takes two steps:

```javascript
var e:NotesOutlineEntry = outline.createEntry("Reports", sales);   // first, after sales
outline.moveEntry(e, sales, true, true);                            // then, as a child of sales

var parent:NotesOutlineEntry = outline.getParent(e);                 // check the parent really is sales
if (parent != null && String(parent.getLabel()) == String(sales.getLabel())) {
    outline.save();
}
```

The `moveEntry` page describes `asChild` as "true to make the entry a child of the preceding entry". I read "the preceding entry" as `sales` when `after` is true, but the page doesn't say where the entry lands if `sales` already has children, so the example checks with `getParent` that the parent is `sales` before saving. Always call `save()` afterwards; the `createEntry` and `moveEntry` pages both say "You must save the outline or the effect of this method is lost when the program exits."

## What about LotusScript and Java?

- **LotusScript**: `NotesOutline` / `NotesOutlineEntry`; for a full rundown of properties and constants, see [the LotusScript piece](/domino-news/en/posts/notes-outline/).
- **Java**: `Outline` / `OutlineEntry`; `createEntry` has string overloads that take `after` and `asChild`. For where the docs and the jar disagree (no `setLevel`, the `save()` return type), see [the Java piece](/domino-news/en/posts/java-outline/).
- **On the SSJS side, remember**: `getOutline` throws when the outline is missing; read the hide settings separately, and you only get the hide formula's text; constants use the `OutlineEntry.` prefix.
