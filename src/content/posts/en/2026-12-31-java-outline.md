---
title: "Changing an outline's structure from Java: where an entry goes is set by after and asChild, and Level is read-only"
description: "Changing a navigation outline in Domino back-end Java with Outline and OutlineEntry. This piece covers what trips you up on the Java side: an entry's place in the tree is set only by the referenceEntry, after and asChild parameters of createEntry / moveEntry, and although the class page lists setLevel, the Notes.jar from Notes 12.0.2 has no such method; asChild defaults differ between methods and releases, and the official createEntry example doesn't match its own description, so spell every parameter out; setNoteLink has three overloads for Database / View / Document, and all four set methods return a boolean; and you must call save, which the docs say returns void while the Notes 12.0.2 jar declares int."
pubDate: 2026-12-31T07:30:00+08:00
lang: en
tags:
  - "Java"
slug: java-outline
sources:
  - title: "Outline class (Java) (represents an outline in a database; navigation and manipulation methods; createOutline / getOutline) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESOUTLINE_CLASS_JAVA.html"
  - title: "createEntry (Outline - Java) (eight overloads; after defaults to true, asChild to false; copying an existing entry) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATEENTRY_METHOD_OUTLINE_JAVA.html"
  - title: "moveEntry (Outline - Java) (asChild default changed to false in Release 5.0.2; after false with asChild true raises an exception) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MOVEENTRY_METHOD_OUTLINE_JAVA.html"
  - title: "setNoteLink (OutlineEntry - Java) (Database / Document / View overloads; sets OUTLINE_TYPE_NOTELINK and the matching entry class) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETNOTELINK_METHOD_OUTLINEENTRY_JAVA.html"
  - title: "Level (OutlineEntry - Java) (read-only; Level 0 is the top level) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LEVEL_PROPERTY_OUTLINEENTRY_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "Outline"
  - "OutlineEntry"
apiLang: "java"
cover: "/covers/java-outline.webp"
coverStyle: "paper-craft"
---

Your company has added a department, and in the navigation outline of a few dozen databases you need to put "Reports" under "Sales" as a child entry. You open the Java `OutlineEntry` class page and its property list says "Level through getLevel and setLevel", so you plan to create the entry and then call `setLevel(1)`. It fails to compile: there is no `setLevel` method.

In Java, an entry's place in the tree can only be set by parameters when you call `createEntry` or `moveEntry`. [The LotusScript piece](/domino-news/en/posts/notes-outline/) covers outline properties, constants and traversal; this one covers the parameters, overloads, and places where the docs and Notes.jar disagree when you change an outline's structure from Java.

---

## TL;DR

- **Position comes from three parameters.** [`createEntry`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATEENTRY_METHOD_OUTLINE_JAVA.html) and `moveEntry` use `referenceEntry`, `after` and `asChild` to decide where an entry goes. `after` defaults to true, `asChild` to false.
- **Level is read-only.** The [`Level`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LEVEL_PROPERTY_OUTLINEENTRY_JAVA.html) page says read-only, but the class page lists `setLevel`. Running `javap` on the Notes.jar from Notes 12.0.2 shows `OutlineEntry` has only `getLevel()`.
- **asChild defaults are inconsistent, so pass every parameter.** The old `addEntry` defaults to true, and [`moveEntry`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MOVEENTRY_METHOD_OUTLINE_JAVA.html) changed to false in Release 5.0.2. The official createEntry example is described as creating an entry "as a subentry", but its code passes `asChild=false`.
- **setNoteLink has three overloads by target.** [`setNoteLink`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETNOTELINK_METHOD_OUTLINEENTRY_JAVA.html) takes a `Database`, `View` or `Document`, and the entry class follows from the parameter type. All four set methods return a `boolean`.
- **Always save at the end.** Without it, your changes are gone when the program exits. The docs say `save()` returns `void`; the Notes.jar from Notes 12.0.2 declares `int`, and the docs don't say what the value means.

---

## Where an entry goes: referenceEntry, after, asChild

[`Outline`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESOUTLINE_CLASS_JAVA.html) has eight `createEntry` overloads. The full one is:

```java
public OutlineEntry createEntry(String entryName, OutlineEntry referenceEntry,
                                boolean after, boolean asChild) throws NotesException
```

What the three parameters mean, per the docs:

- `referenceEntry`: the entry the new one is placed before or after.
- `after`: "true (default) to place the entry after the specified reference entry".
- `asChild`: "true to place the entry as a child of the specified reference entry. The default is false."

So "put it under Sales as a child entry" is `outline.createEntry("Reports", sales, true, true)`. If `sales` already has children, the docs don't say where among them the new child lands; afterwards you can walk them with `getChild(sales)` and `getNextSibling` to check.

`moveEntry` uses the same three parameters to move an entry along with its subentries. The moveEntry page describes asChild as making the entry "a child of the preceding entry", which I read as `referenceEntry` when `after` is true; if `referenceEntry` already has children, the docs don't say where the entry lands, so check with `getParent` afterwards. The docs add two rules:

- "If "boolean after" is false and "boolean asChild" is true, an exception is raised." This comes from the `moveEntry` page, and the `addEntry` page has the same rule; the `createEntry` page doesn't say it, but I avoid that combination anyway.
- "Moving an entry to the beginning of the outline makes it a top-level (level 0) entry." The official example `outline.moveEntry(entry, outline.getFirst(), false)` moves an entry to the front, which makes it top-level.

## Level is read-only, and the class page's setLevel doesn't exist

The `OutlineEntry` class page's property list says "Level through getLevel and setLevel". But the `Level` page says "Read-only. The level of this entry.", lists only `getLevel()` in its syntax, and explains "Level 0 is the top level."

With the two pages disagreeing, I ran `javap` on the Notes.jar from Notes 12.0.2: `lotus.domino.OutlineEntry` has only `public abstract int getLevel()`, no `setLevel`. So `entry.setLevel(1)` won't compile, and the only way to change an entry's level is `moveEntry`.

This is the opposite of what happened in [the piece on changing view columns from Java](/domino-news/en/posts/java-viewcolumn/): there, the `ViewColumn` property page says read-only and the class page lists `setPosition`, and the jar really does have `setPosition(int)`. Both times the class page and the property page disagreed, yet one method exists and the other doesn't, so when I hit this now I check the jar directly.

## asChild defaults: different methods, different answers

What happens when you leave out `asChild` depends on the method:

| Method | asChild when omitted | Note |
|---|---|---|
| `createEntry` | false | All overloads except `createEntry(String)` are new in Release 5.0.2 |
| `moveEntry` | false | "The parameter default changed to false in Release 5.0.2." |
| `addEntry` | true | "obsolete as of Release 5.0.2"; the docs say to use `createEntry` |

The official createEntry example has a mismatch too. It's described as "This agent creates an entry as a subentry to the first entry in an outline.", but the code is:

```java
OutlineEntry entry = outline.createEntry("Some Documents", outline.getFirst(), true, false);
```

By the parameter descriptions, `asChild=false` places it after the first entry at the same level, not as a child. For a child entry, the fourth parameter must be `true`.

Because the defaults changed between releases and the example doesn't match its description, I always write out `after` and `asChild` in code instead of relying on defaults.

## Copying an entry: the other set of createEntry overloads

The first parameter of `createEntry` can also be an `OutlineEntry`: "The createEntry(OutlineEntry fromEntry) methods create a copy of an existing outline entry and add it to the outline." The official example copies the first entry and places the copy after the second:

```java
OutlineEntry entryA = outline.getFirst();
OutlineEntry entryB = outline.getNext(entryA);
outline.createEntry(entryA, entryB, true, false);
outline.save();
```

When you need the same entry with the same settings in several places, set one up and copy it with these overloads to other positions in the same outline.

## Links: the three setNoteLink overloads

Java's `setNoteLink` comes in three overloads by link target:

```java
public boolean setNoteLink(Database db) throws NotesException
public boolean setNoteLink(Document doc) throws NotesException
public boolean setNoteLink(View view) throws NotesException
```

The docs say: "This method sets the outline entry type to OUTLINE_TYPE_NOTELINK and the entry class to OUTLINE_CLASS_DATABASE, OUTLINE_CLASS_DOCUMENT, or OUTLINE_CLASS_VIEW depending on the particular method." The entry class depends on which overload you call.

The other three set methods:

- `setNamedElement(Database db, String elementName, int entryClass)`: links to a view, form, page and so on by name, with the entry class you pass.
- `setURL(String url)`: the type becomes `OUTLINE_TYPE_URL`.
- `setAction(String formula)`: the type becomes `OUTLINE_TYPE_ACTION`.

All four return a `boolean`, documented along the lines of "true if the link is set successfully". Check the return value in code, and don't save if it failed.

When reading back, the docs describe `getDocument()`, `getView()` and `getDatabase()` each as the resource link "or null", and each applies only to certain types and entry classes (`getDatabase()` also covers `OUTLINE_TYPE_NAMEDELEMENT`). For example, `getView()` only applies when the type is `OUTLINE_TYPE_NOTELINK` and the entry class is `OUTLINE_CLASS_DOCUMENT` or `OUTLINE_CLASS_VIEW`.

## save: always call it, don't rely on its return value

The `createEntry`, `moveEntry` and `removeEntry` pages all say "You must save the outline or the effect of this method is lost when the program exits." Call `outline.save()` once at the end of your changes.

The `save` page's syntax says `public void save()`, but the Notes.jar from Notes 12.0.2 declares `public abstract int save() throws lotus.domino.NotesException`. The docs don't say what the `int` means, so I call it and ignore the value.

Also, `removeEntry` removes an entry's subentries along with it, and touching those entries afterwards throws: "An attempt to access entries removed with this method throws an exception."

## Full example: put "Reports" under "Sales"

```java
import lotus.domino.*;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        Outline outline = null;
        OutlineEntry sales = null;
        OutlineEntry report = null;
        try {
            Session session = getSession();
            Database db = session.getAgentContext().getCurrentDatabase();
            outline = db.getOutline("MainNav");
            if (outline == null) return;

            // find the entry labelled "Sales" (getNext isn't limited to one level; it walks into children)
            sales = outline.getFirst();
            while (sales != null && !"Sales".equals(sales.getLabel())) {
                OutlineEntry next = outline.getNext(sales);
                sales.recycle();
                sales = next;
            }
            if (sales == null) return;

            // every parameter spelled out: after "Sales", as its child
            report = outline.createEntry("Reports", sales, true, true);
            report.setLabel("Reports");
            boolean ok = report.setNamedElement(db, "Sales Reports",
                                                OutlineEntry.OUTLINE_CLASS_VIEW);
            if (!ok) {
                System.out.println("Link not set, not saving");
                return;
            }
            outline.save();
            System.out.println("Added, level=" + report.getLevel());
        } catch (NotesException e) {
            e.printStackTrace();
        } finally {
            try {
                if (report != null) report.recycle();
                if (sales != null) sales.recycle();
                if (outline != null) outline.recycle();
            } catch (NotesException e) {
                // ignore errors while recycling
            }
        }
    }
}
```

The docs only describe `createEntry`'s first parameter as "The name of the entry", and the official example calls `setLabel` again after creating the entry, so this does the same. On failure it returns without calling `save`; per the save page, unsaved changes don't survive the program's exit.

## What about LotusScript and SSJS?

- **LotusScript**: `NotesOutline` / `NotesOutlineEntry`; `Level` is read-only there too. For properties, constants and traversal, see [the LotusScript piece](/domino-news/en/posts/notes-outline/).
- **SSJS**: `NotesOutline` / `NotesOutlineEntry`, with the same method names as Java (the SSJS pages don't list recycle); `Level` is read-only there too.
- **On the Java side, remember**: position comes only from `createEntry` / `moveEntry` parameters, so spell out `after` and `asChild`; pick the right `setNoteLink` overload; check the return value of the four set methods; call `save()` when done, and recycle objects (see [recycle in Java](/domino-news/en/posts/java-recycle-memory/)).
