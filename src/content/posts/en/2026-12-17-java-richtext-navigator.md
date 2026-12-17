---
title: "Walking rich text in Java: getNextElement returns a Base you cast, and the navigator and elements need recycle"
description: "Walking a rich text item in back-end Domino Java (an agent, a servlet, an XPages managed bean): use RichTextNavigator as a cursor to find elements, use RichTextRange to select and change a span. This covers the Java-side concerns: getNextElement returns lotus.domino.Base, so you cast it to RichTextTable and the like; the whole chain throws NotesException; the navigator, the range, and the elements you retrieve are all back-end objects you recycle; plus the cross-language trap — pass TEXTPARAGRAPH / TEXTRUN / TABLECELL to the get family and it throws, text goes through the range, and findandReplace is lowercase with an int (replacement count) return."
pubDate: 2026-12-17T07:30:00+08:00
lang: en
slug: java-richtext-navigator
tags:
  - "Java"
sources:
  - title: "RichTextNavigator class (Java) (Represents a means of navigation in a rich text item; method list includes recycle) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTNAVIGATOR_CLASS_JAVA.html"
  - title: "getNextElement (RichTextNavigator - Java) (returns Base; throws NotesException; TABLECELL/TEXTPARAGRAPH/TEXTRUN throw) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETNEXTELEMENT_METHOD_RTNAV_JAVA.html"
  - title: "findandReplace (RichTextRange - Java) (public int findandReplace…; returns the number of replacements) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FINDANDREPLACE_METHOD_RTRANGE_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextNavigator"
  - "RichTextRange"
apiLang: "java"
cover: "/covers/java-richtext-navigator.webp"
coverStyle: "ink-wash"
---

You're writing back-end Java in Domino — maybe an agent, a servlet, or an XPages managed bean — and you've got a document's rich text item in hand to work inside: pull out the embedded tables one at a time, or replace a string throughout the body. `RichTextItem`'s own `appendText` / `getUnformattedText` either append to the item or read the whole thing out; to "locate an element, select a span, and change only that span," you need two other classes: `RichTextNavigator` (the cursor) and `RichTextRange` (the span).

These classes are shared across the three languages, and how the cursor moves and how find / get divide the work is covered in [the SSJS piece](/domino-news/en/posts/ssjs-richtext-navigator/). This one focuses on **what's different, and bites harder, on the Java side**: the return type is `lotus.domino.Base` so you cast it, the whole chain `throws NotesException`, and the navigator / range / retrieved elements are all back-end objects you recycle.

---

## TL;DR

- **The return is `Base`, so you cast.** [`getNextElement`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETNEXTELEMENT_METHOD_RTNAV_JAVA.html)'s signature is `public Base getNextElement()` (with `int type` and `int type, int occurrence` overloads); it returns the common `lotus.domino.Base` supertype, and you cast what you get to the concrete `RichTextTable`, `RichTextSection`, etc. before using it.
- **The whole chain `throws NotesException`.** All three `getNextElement` overloads are declared `throws NotesException`, and so is `findandReplace`. On the Java side you wrap in try / catch or propagate; the SSJS side doesn't.
- **Navigator, range, and elements all need recycle.** They're back-end Domino objects; the class page's method list carries `recycle`. Like every `lotus.domino` object, release them when done, and don't let them pile up in a long loop.
- **Cross-language trap ①: get can't reach text.** Pass `getNextElement` a `RTELEM_TYPE_TABLECELL` (7), `TEXTPARAGRAPH` (4), or `TEXTRUN` (3) and it throws; the docs say "Access these elements through RichTextRange." Text goes through the range.
- **Trap ②: the method is `findandReplace`, lowercase 'and', and returns a count.** [The docs](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FINDANDREPLACE_METHOD_RTRANGE_JAVA.html) give `public int findandReplace(String target, String replacement, long options)`, and the `int` is "The number of replacements made," not a success flag.
- **It's back-end mutation.** As with [reading and writing a rich text item in Java](/domino-news/en/posts/java-richtextitem/), nothing lands until the parent `Document`'s `save()`.

---

## Obtaining them: createNavigator / createRange, then face the Base

Both grow out of the rich text item in your hand:

```java
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");
RichTextNavigator nav = rt.createNavigator();
RichTextRange range   = rt.createRange();
```

`getFirstItem` itself returns an `Item`, so that first line is already one cast — which is the norm in back-end Domino Java: the API returns a common supertype in a lot of places, and you cast to the concrete type the docs name. [`RichTextNavigator`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTNAVIGATOR_CLASS_JAVA.html)'s official definition is "Represents a means of navigation in a rich text item," and its method list carries `recycle` (listed by name, no separate page, but it's the same release method every back-end object has).

## The cursor model: find returns a boolean, get returns a Base

As in the other languages, the navigator is a cursor, not a list: its core is a "current position." `find*` searches the item for a type, returns a `boolean`, and moves the cursor when found; `get*` retrieves the element at/near the cursor and **also moves the cursor**. The Java difference is that `get*` returns `Base`:

```java
RichTextNavigator nav = rt.createNavigator();
int tables = 0;
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {   // value 1
    tables = 1;
    while (nav.findNextElement()) {   // type omitted = reuse the last find's type
        tables++;
    }
}
```

With `type` omitted, `findNextElement()` reuses the last type a find method was given; and it **needs a `findFirstElement` (or `findNthElement`) first** — without a current position it returns `false` forever. That semantics is identical across the three languages.

When you actually want the element object, cast the `Base` the `get` hands back:

```java
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
    RichTextTable tbl = (RichTextTable) nav.getFirstElement();   // returns Base, cast
    int rows = tbl.getRowCount();
    // …remember tbl.recycle();
}
```

Cast to the wrong type and you get a `ClassCastException` at run time, so the type parameter you find / get with (`RTELEM_TYPE_*`) has to line up with what you cast to: `TABLE` → `RichTextTable`, `SECTION` → `RichTextSection`, `DOCLINK` → `RichTextDoclink`, `FILEATTACHMENT` / `OLE` → `EmbeddedObject`.

## The trap: get can't reach a text paragraph — that's the range's job

This one is cross-language, but on the Java side it surfaces as a `NotesException`. `getNextElement`'s type parameter **doesn't accept the text types**: the docs list what it can return as `EmbeddedObject`, `RichTextDocLink`, `RichTextSection`, `RichTextTable` (the `TABLE` / `DOCLINK` / `SECTION` / `FILEATTACHMENT` / `OLE` types). Pass `RTELEM_TYPE_TABLECELL` (7), `TEXTPARAGRAPH` (4), or `TEXTRUN` (3) to grab a span of text and it doesn't return `null` — it throws. The official wording (duplicated "occurs" typo and all): "An exception occurs occurs if you try to get an element of type RTELEM_TYPE_TABLECELL, RTELEM_TYPE_TEXTPARAGRAPH, or RTELEM_TYPE_TEXTRUN. Access these elements through RichTextRange."

So the split is: the navigator's `get` only casts you whole objects (tables, sections, attachments…); **the text itself is read/changed through a range**. The `find*` type list is wider than `get*`'s (all eight types), so you can `findFirstElement(RTELEM_TYPE_TEXTPARAGRAPH)` to walk to a span of text — but to retrieve/modify it, you hand off to the range.

## Changing with the range: findandReplace returns a count, and the range resets

The most common need — replace a string in the body — uses `RichTextRange.findandReplace`:

```java
RichTextRange range = rt.createRange();
int n = range.findandReplace("draft", "final",
            RichTextItem.RT_REPL_ALL | RichTextItem.RT_FIND_CASEINSENSITIVE);
System.out.println("replaced " + n);
doc.save();   // back-end mutation needs the save
```

Three points: the **spelling** is `findandReplace`, lowercase 'and' — not the PascalCase LotusScript `FindAndReplace`. The **return** is an `int`, "The number of replacements made," not a boolean. **Flags**: it replaces the next occurrence by default, add `RT_REPL_ALL` for all, and OR the rest (`RT_FIND_CASEINSENSITIVE`, etc.) with `|` (bitwise OR reads cleaner than literal addition on the Java side).

Then the same cut as the other languages: "The range is reset after a findAndReplace operation." The same range is dead after the call; to continue, `createRange()` again or `setBegin` / `setEnd`. Loops are where this bites.

## recycle: the one thing most different from SSJS

On the SSJS / XPages side the runtime manages object lifetimes; **on the Java back-end side you release them yourself**. The navigator, the range, and every element you cast out of a `get*` are `lotus.domino` objects, and the class page's method list carries `recycle`. It doesn't matter in a short script, but in a loop that scans many documents or walks many elements with `findNext`, not recycling lets back-end memory (especially an agent's C-side handles) climb. The rule: recycle what you retrieve once you're done with it, and release child objects (elements) before their parents (navigator / range).

```java
RichTextNavigator nav = rt.createNavigator();
try {
    if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
        do {
            RichTextTable tbl = (RichTextTable) nav.getElement();
            // …handle tbl…
            tbl.recycle();
        } while (nav.findNextElement());
    }
} finally {
    nav.recycle();
}
```

## A complete example

```java
Document doc = database.getDocumentByUNID(unid);
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");
if (rt != null) {
    // 1) count tables (object-type → the get family is fine)
    RichTextNavigator nav = rt.createNavigator();
    int tables = 0;
    if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
        tables = 1;
        while (nav.findNextElement()) { tables++; }
    }
    // 2) replace text (text → always the range)
    RichTextRange range = rt.createRange();
    int replaced = range.findandReplace("draft", "final", RichTextItem.RT_REPL_ALL);

    doc.save();   // the parent doc's save persists it
    System.out.println("tables " + tables + ", replaced " + replaced);
    nav.recycle(); range.recycle();
}
```

Drop a `nav.getNextElement(RichTextItem.RTELEM_TYPE_TEXTPARAGRAPH)` in there to "also read the paragraph text" and that line throws a `NotesException` — don't pull text with the navigator's get.

## What about SSJS and LotusScript?

The same `RichTextNavigator` / `RichTextRange` (back-end classes, shared across the three languages):

- **SSJS / XPages**: camelCase method names like Java (`findandReplace`, same lowercase 'and'), but no cast (`get*` returns the concrete type) and no manual recycle. Details in [the SSJS piece](/domino-news/en/posts/ssjs-richtext-navigator/).
- **LotusScript**: PascalCase `FindFirstElement` / `FindAndReplace` (capital A). The LotusScript page for `FindAndReplace` carries a stronger claim — afterwards "all navigation markers in the RTitem, including ranges, are invalidated" — broader than the Java / SSJS "the range is reset," so follow the LS page when writing LotusScript.
- **What's extra on the Java side**: the `Base` cast out of `get*`, `throws NotesException`, and recycle. The API shape is shared; those three are the Java back-end's own homework.
