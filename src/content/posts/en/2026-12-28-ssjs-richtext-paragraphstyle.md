---
title: "Paragraph styles and tabs in SSJS rich text: the (int) in the docs is Java, and getTabs returns a Java Vector"
description: "Setting margins, alignment, spacing and tab stops from XPages back-end SSJS with NotesRichTextParagraphStyle, and reading stops with NotesRichTextTab. This piece covers what to handle the JavaScript way: the setTab page's example \"(int)(RULER_ONE_INCH * 0.75)\" is a Java cast, so in JavaScript use Math.round for an integer; the setters are typed int and the docs don't say what happens with a fractional value; getTabs is typed any but returns a java.util.Vector, walked with size() / elementAt(); and tab stops live on the style while tab characters are inserted separately with addTab."
pubDate: 2026-12-28T07:30:00+08:00
lang: en
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-richtext-paragraphstyle
sources:
  - title: "NotesRichTextParagraphStyle (JavaScript) (represents rich text paragraph attributes; property and method list) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle.html"
  - title: "setTab (NotesRichTextParagraphStyle - JavaScript) (setTab(position:int, type:int); the page has both \"RULER_ONE_INCH * 0.75\" and \"(int)(RULER_ONE_INCH * 0.75)\") — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle_setTab.html"
  - title: "Tabs (NotesRichTextParagraphStyle - JavaScript) (getTabs() : any; returns a java.util.Vector of RichTextTab) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle_Tabs.html"
  - title: "NotesRichTextTab (JavaScript) (Position and Type read-only; clear) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTab.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextParagraphStyle"
  - "RichTextTab"
apiLang: "ssjs"
cover: "/covers/ssjs-richtext-paragraphstyle.webp"
coverStyle: "ligne-claire"
---

You're building a "generate minutes" button in XPages, and its SSJS writes two kinds of paragraph into the document's Body: an indented block of decisions, and an attendee list lined up with tabs. The official `setTab` page has the example "`(int)(RULER_ONE_INCH * 0.75)`"; you paste it into SSJS, and find JavaScript has no such syntax.

The reason is simple: `(int)` is Java's cast syntax; the Java `setTab` page has the identical sentence, so it looks like it came across from there. This piece goes through the places where SSJS paragraph styles and tab stops need handling the JavaScript way. For the paragraph-style concepts see [the LotusScript piece](/domino-news/en/posts/notes-rich-text-paragraph-style/); for Java, [the Java piece](/domino-news/en/posts/java-richtext-paragraphstyle/).

---

## TL;DR

- **Create and apply.** Create with `session.createRichTextParagraphStyle()`, apply with `rt.appendParagraphStyle(ps)`. Every writable property of [`NotesRichTextParagraphStyle`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle.html) (margins, alignment, spacing, pagination) is an `int` with a getter/setter pair; `Tabs` is read-only.
- **`(int)` is Java.** The [`setTab`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle_setTab.html) page (and the `setTabs` page) has both "RULER_ONE_INCH * 0.75" and "(int)(RULER_ONE_INCH * 0.75)". The second is a Java cast, and JavaScript has no such syntax; use `Math.round()` when you need an integer.
- **The docs don't say what happens with a fractional value.** The setters are typed `int`. An inch times 0.75 is exactly 1080, but a centimeter times 0.5 is 283.5. Round it yourself and you don't have to guess how the decimal is handled.
- **getTabs returns a Java Vector.** The [`Tabs`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle_Tabs.html) page gives the syntax as `getTabs() : any`, and the return value as `java.util.Vector`. Going by that type, walk it with the Vector's `size()` and `elementAt(i)`.
- **Stops and tab characters go together.** Stops are set on the style with `setTab` / `setTabs`; tab characters in the text are inserted with `rt.addTab()`.

---

## Create and apply

```javascript
var ps:NotesRichTextParagraphStyle = session.createRichTextParagraphStyle();
ps.setLeftMargin(RichTextParagraphStyle.RULER_ONE_INCH);   // one-inch left margin
rt.appendParagraphStyle(ps);   // apply the style first
rt.appendText("Decisions...");   // the text after it picks it up
```

The `appendParagraphStyle` page says "Text following the paragraph style is rendered using the attributes of that paragraph style." Once applied, everything you write after it uses these settings until you apply another style.

All the settable properties are `int`: `Alignment` (`ALIGN_*`), the three margins `LeftMargin` / `FirstLineLeftMargin` / `RightMargin` (twips), the three spacings `SpacingAbove` / `SpacingBelow` / `InterLineSpacing` (`SPACING_SINGLE`, `SPACING_ONE_POINT_50`, `SPACING_DOUBLE`), and `Pagination` (`PAGINATE_*`). The constants all live on `RichTextParagraphStyle`; the SSJS pages write them as `RichTextParagraphStyle.RULER_ONE_INCH` and `RichTextParagraphStyle.TAB_LEFT`.

## Units are twips, and SSJS has to round for itself

One inch is 1440 twips and one centimeter is 567. The SSJS margin property pages and the `setTab` parameter description say:

> For example, RULER_ONE_CENTIMETER * 2 for two centimeters or RULER_ONE_INCH * 0.75 for three-quarters of an inch.

But the Usage section of the `setTab` page (and of `setTabs`) says it again, this time as:

> For example, RULER_ONE_CENTIMETER * 2 for two centimeters or (int)(RULER_ONE_INCH * 0.75) for three-quarters of an inch.

`(int)(...)` is a Java cast; the Java `setTab` page has the same sentence, so it looks like it came across with the rest. Standard JavaScript has no cast syntax like that. To get an integer in SSJS, use `Math.round()` or `Math.floor()`:

```javascript
var cm = RichTextParagraphStyle.RULER_ONE_CENTIMETER;
ps.setLeftMargin(Math.round(cm * 1.5));   // 850.5 -> 851
```

Why round at all: the setters are typed `int` (for example `setLeftMargin(value:int)`), but JavaScript numbers don't distinguish integers from decimals. `RULER_ONE_INCH * 0.75` happens to be exactly 1080, so that's fine; `RULER_ONE_CENTIMETER * 1.5` is 850.5, and whether passing that truncates, rounds or throws isn't documented. Rounding it yourself takes the question away.

## Stops on the style, tab characters with addTab

Stops decide where a tab jumps to:

- `setTab(position:int, type:int)` sets one stop.
- `setTabs(count, startpos, interval[, type])` sets `count` stops starting at `startpos`, `interval` apart.
- `type` is one of `RichTextParagraphStyle.TAB_LEFT`, `TAB_RIGHT`, `TAB_CENTER`, `TAB_DECIMAL`.

Stops alone don't make columns; there have to be tab characters between the words. Those come from `addTab()` (or `addTab(count)`; the SSJS addTab page's syntax line misprints it as `addTax(count:int)`) on `NotesRichTextItem`, which is a different thing from a stop; [the Java piece](/domino-news/en/posts/java-richtext-paragraphstyle/) covers the details.

## getTabs: typed any, actually a java.util.Vector

[`NotesRichTextTab`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTab.html) SSJS has no method that creates one; you only get one from `getTabs()`. It has two read-only properties, `getPosition()` and `getType()`, and a `clear()` method that removes it.

The syntax for `getTabs()` says `any`, but the return value is described as "A vector of RichTextTab elements representing the tabs in the rich text paragraph style", with the type column reading `java.util.Vector`. So walk it with the Java `Vector` methods:

```javascript
var tabs:java.util.Vector = ps.getTabs();
for (var i = 0; i < tabs.size(); i++) {
    var t:NotesRichTextTab = tabs.elementAt(i);
    print("Stop " + (i + 1) + ": " + t.getPosition() + " twips, type " + t.getType());
}
```

`tabs.length` and `tabs[i]` are how you'd write it for a JavaScript array; what comes back is a Java object, and the docs don't say whether SSJS converts it to an array, so sticking to the `Vector` methods its type gives you avoids the guesswork.

To copy one style's stops to another: `clearAllTabs()` first, then `setTab(t.getPosition(), t.getType())` for each one. A stop's position can't be changed; to "change" one, `clear()` it and set a new one.

## Full example: an indented paragraph plus a tab-aligned list

```javascript
var doc:NotesDocument = database.createDocument();
doc.replaceItemValue("Form", "Minutes");
var rt:NotesRichTextItem = doc.createRichTextItem("Body");

// Decisions: 1.5 cm left margin
var indent:NotesRichTextParagraphStyle = session.createRichTextParagraphStyle();
indent.setLeftMargin(Math.round(RichTextParagraphStyle.RULER_ONE_CENTIMETER * 1.5));
indent.setFirstLineLeftMargin(Math.round(RichTextParagraphStyle.RULER_ONE_CENTIMETER * 1.5));
rt.appendParagraphStyle(indent);
rt.appendText("1. Next quarter's budget stays the same.");
rt.addNewLine();

// Attendees: name and department columns
var cols:NotesRichTextParagraphStyle = session.createRichTextParagraphStyle();
cols.clearAllTabs();
cols.setTab(RichTextParagraphStyle.RULER_ONE_INCH * 2, RichTextParagraphStyle.TAB_LEFT);
rt.appendParagraphStyle(cols);

var people = [["Alice Wang", "IT"], ["Bob Lee", "Finance"]];
for (var i = 0; i < people.length; i++) {
    rt.appendText(people[i][0]);
    rt.addTab();                 // jump to the 2-inch stop
    rt.appendText(people[i][1]);
    rt.addNewLine();
}

doc.save();
```

`LeftMargin` is the left margin of every line except the first; the first line is controlled by `FirstLineLeftMargin`, so to give the whole paragraph the same left margin you set both. `people` is a JavaScript array, so `.length` is fine there; it's the Java `Vector` from `getTabs()` that gets `size()`. With no arguments, `addNewLine()` starts a new paragraph by default, and the style carries on until the next `appendParagraphStyle`.

## What about LotusScript and Java?

- **LotusScript**: `NotesRichTextParagraphStyle` / `NotesRichTextTab`, properties assigned directly, and `Tabs` is an array. See [the LotusScript piece](/domino-news/en/posts/notes-rich-text-paragraph-style/).
- **Java**: `RichTextParagraphStyle` / `RichTextTab`; fractional twips need an `(int)` cast, `getTabs()` elements need a cast, and objects need recycling. See [the Java piece](/domino-news/en/posts/java-richtext-paragraphstyle/).
- **On the SSJS side, remember**: replace the docs' `(int)` with `Math.round()`, walk `getTabs()` with `size()` / `elementAt()`, pair stops with `addTab()`, and `doc.save()` when you're done. For character formatting (bold, color), see [SSJS rich text formatting](/domino-news/en/posts/ssjs-richtext-style/).
