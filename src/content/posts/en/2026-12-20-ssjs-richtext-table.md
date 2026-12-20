---
title: "Tables in rich text from SSJS: columns are fixed at creation, you can only add rows, and color is a palette"
description: "Putting a table into rich text from XPages back-end SSJS: build it with RichTextItem.appendTable, change it with the RichTextTable class. The traps: you don't new a RichTextTable, you appendTable(rows, columns) or get an existing one from a navigator with RTELEM_TYPE_TABLE; ColumnCount / RowCount are read-only, the column count is fixed at creation, and only addRow adds rows — there's no addColumn; addRow's targetrow is 1 for the first row and 0 for before the first row; color is a Domino palette via ColorObject; and the labels parameter turns it into a tabbed table."
pubDate: 2026-12-20T07:30:00+08:00
lang: en
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-richtext-table
sources:
  - title: "NotesRichTextTable (JavaScript) (Represents a table in a rich text item; ColumnCount / RowCount read-only; Style pairs with Color) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTable.html"
  - title: "appendTable (RichTextItem - JavaScript) (appendTable(rows, columns[, labels…]); labels makes it a tabbed table) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextItem_appendTable.html"
  - title: "addRow (RichTextTable - JavaScript) (addRow([count][, targetrow]); targetrow 1=first row, 0=before first row) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTable_addRow.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextTable"
apiLang: "ssjs"
cover: "/covers/ssjs-richtext-table.webp"
coverStyle: "paper-craft"
---

You're assembling a notification email or a report body from XPages back-end SSJS, and it needs a table. You look for `NotesRichTextTable` to `new` one — there's no constructor. Then you finally build a 3-column table and want to add a column at run time based on the data — there's no method for that either.

Rich text's table model is more rigid than you'd expect: **a table grows out of the rich text item, the column count is fixed the moment it's created, and afterwards you can only add rows, not columns.** This piece pins down how to build a `RichTextTable`, how to change it, and where it bites on the SSJS side.

---

## TL;DR

- **Not `new`, but appendTable.** [`RichTextTable`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTable.html) has no constructor; the LotusScript class page says it plainest: "To create a new NotesRichTextTable object, use the AppendTable method," and to access an existing one "use the NotesRichTextNavigator methods in conjunction with the type RTELEM_TYPE_TABLE." On the SSJS side that's `rt.appendTable(rows, columns)` to build and a navigator to fetch.
- **Columns are fixed at creation; only rows can be added.** `ColumnCount` and `RowCount` are both read-only; the only structural methods are `addRow` / `removeRow` / `remove` — **no addColumn**. Once the `columns` parameter of `appendTable` is set, the count can't change. (That's an inference from "ColumnCount is read-only + no add-column method"; no single sentence in the docs says "columns can't change.")
- **addRow's targetrow is easy to get backwards.** [`addRow`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTable_addRow.html): `count` defaults to 1; `targetrow` is "Row after which to add the new rows, where 1 is the first row and 0 means before the first row. Defaults to last row." — 1 means "after the first row," 0 means "before the first row."
- **Color is a Domino palette, via ColorObject.** `setColor` takes a `NotesColorObject`; the `Style` property (`TABLESTYLE_*` constants) controls single/alternating color and pairs with `Color` / `AlternateColor`.
- **labels parameter → tabbed table.** On [`appendTable`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextItem_appendTable.html), passing `labels` means "The number of elements must equal the number of rows. Specifying this parameter appends a tabbed table." — labels turn it into a tabbed table, and the label count must equal the row count.
- **Back-end mutation.** Nothing lands until the parent `NotesDocument`'s `save()` (see [appending rich text in XPages](/domino-news/en/posts/ssjs-richtextitem/)).

---

## Creating: appendTable on the item, not new RichTextTable

A table grows out of the rich text item:

```javascript
var rt:NotesRichTextItem = doc.getFirstItem("Body");
rt.appendTable(3, 4);   // 3 rows, 4 columns
```

The official SSJS `appendTable` has three overloads:

- `appendTable(rows:int, columns:int)`
- `appendTable(rows:int, columns:int, labels:java.util.Vector)`
- `appendTable(rows:int, columns:int, labels, leftmargin:int, rtpstyles:java.util.Vector)`

`rows` and `columns` are the row and column counts. `labels`, if given, makes a tabbed table and must have one element per row. `leftmargin` is the left margin (twips; default 1440 = one inch, 567 = one centimeter), and `rtpstyles` gives fixed-width columns with per-column styles (the default is auto-width). Like `appendText`, `appendTable` adds at the end of the item, and it writes the table structure (how many rows and columns) right then.

## The trap: columns are fixed, afterwards only addRow

This is the design limit people hit. You built a 4-column table and later want to "grow it to 5 columns based on the data" — there's no method for that. The only structural methods on `RichTextTable` are:

| Method | What it does |
|---|---|
| `addRow([count][, targetrow])` | add rows |
| `removeRow([count][, targetrow])` | remove rows |
| `remove()` | remove the whole table |

`ColumnCount` and `RowCount` are both read-only — you read them, you don't set them. Being able to add rows but having no addColumn at all, plus a read-only ColumnCount, together mean: **the column count is fixed the moment `appendTable` runs and can't change for the life of the table.** To change it, `remove()` the old table and `appendTable` a new one. When you design a data-driven table, work out the column count before you build it.

## addRow: keep the 1 and 0 of targetrow straight

Both parameters of `addRow` are optional:

```javascript
// locate the table with a navigator first (a table is object-type, so the get family is fine)
var nav:NotesRichTextNavigator = rt.createNavigator();
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
    var tbl:NotesRichTextTable = nav.getFirstElement();
    tbl.addRow(2);        // add 2 rows at the end (targetrow omitted = last row)
    tbl.addRow(1, 0);     // insert 1 row before the first row
}
```

The official definition of `targetrow` is easy to reverse: "1 is the first row and 0 means before the first row." So `addRow(1, 1)` inserts **after the first row**, and `addRow(1, 0)` is the one that inserts **at the very top**. Omitted, it adds at the last row; `count` omitted defaults to 1.

(Fetching the table uses the navigator's `getFirstElement` / `getNextElement`, because a table is an object-type element — the division covered in [the navigator / range piece](/domino-news/en/posts/ssjs-richtext-navigator/): object-type goes through get, text goes through range.)

## Color and style: Style + Color + AlternateColor

A table's coloring is three things used together: `Style` (overall color scheme), `Color` (primary), `AlternateColor` (alternating). `Style` takes `TABLESTYLE_*` constants: the official JS page states "The default style for new tables is TABLESTYLE_NONE", and there's also `TABLESTYLE_SOLID` (whole table one color), `TABLESTYLE_ALTERNATINGROWS` (alternating by row), `TABLESTYLE_ALTERNATINGCOLS` (alternating by column), and so on. (The underlying integer values — NONE=0, ALTERNATINGCOLS=4, ALTERNATINGROWS=5, SOLID=8 — come from the LotusScript constants listing; the JS property page lists only the names and behavior, and code uses the names anyway.) Color, like everywhere else in rich text, is a Domino palette, and `setColor` takes a `NotesColorObject`:

```javascript
var color:NotesColorObject = session.createColorObject();
color.setRGB(220, 230, 241);     // snaps to the nearest Domino color number
tbl.setColor(color);
tbl.setStyle(RichTextItem.TABLESTYLE_SOLID);
```

(Why color isn't RGB and why `setRGB` returns the "closest" color is in [styling rich text in SSJS](/domino-news/en/posts/ssjs-richtext-style/).)

## A complete example

Build a two-column table and add a row:

```javascript
var doc:NotesDocument = database.getDocumentByUNID(unid);
var rt:NotesRichTextItem = doc.getFirstItem("Body");

rt.appendTable(2, 2);    // 2 rows, 2 columns (columns can't change later, so plan ahead)

var nav:NotesRichTextNavigator = rt.createNavigator();
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
    var tbl:NotesRichTextTable = nav.getFirstElement();
    tbl.addRow(1);       // one more data row (columns stay at 2)
    print("now " + tbl.getRowCount() + " rows, " + tbl.getColumnCount() + " columns");
}

doc.save();   // back-end mutation needs the save
```

Filling the text inside a cell is a separate operation (move the cursor into the cell, write with a range), not part of this table's structural methods — and remember text always goes through the range, not the navigator's get.

## What about Java and LotusScript?

`RichTextTable` is a back-end class, shared across the three languages:

- **LotusScript**: `NotesRichTextTable`, PascalCase `AppendTable` / `AddRow`; same semantics (columns fixed at creation, rows only).
- **Java**: same `appendTable` to build and a navigator to fetch; the difference is that back-end Java recycles its own objects, the methods `throws NotesException`, and `get*` returns a `Base` you cast to `RichTextTable`.
- **What to remember on the SSJS side**: no constructor (go through `appendTable`), `ColumnCount` read-only, `addRow`'s `targetrow` (1 = after the first row, 0 = before it), and color via `ColorObject`.
