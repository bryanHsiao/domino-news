---
title: "Auditing a view's column design from SSJS: a field column's Formula is empty, a formula column's ItemName is $1"
description: "Reading a view's column design from XPages back-end SSJS for an inventory (which columns are fields, which are formulas, how sorting is set) goes through NotesViewColumn, fetched via View.getColumns(). The traps when you read the design: a column can be a field, a simple function, or a formula, and IsField is true only for a plain field (@Trim(Subject) is a formula, Subject is a field); a field column's Formula returns an empty string, while a formula column's Formula returns the formula; and a formula column's ItemName is not a field name but an auto-name like $1 / $2. So to know what a column shows, check IsField first, then read ItemName or Formula accordingly."
pubDate: 2026-12-21T07:30:00+08:00
lang: en
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-viewcolumn
sources:
  - title: "NotesViewColumn (JavaScript) (Represents a column in a view or folder; accessed via getColumns / getColumn) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewColumn.html"
  - title: "Columns (NotesView - JavaScript) (getColumns() : java.util.Vector; elements are NotesViewColumn; left to right) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_View_Columns.html"
  - title: "IsField (NotesViewColumn - JavaScript) (whether the value is based on a field; Subject is a field, @Trim(Subject) is a formula) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewColumn_IsField.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "ViewColumn"
apiLang: "ssjs"
cover: "/covers/ssjs-viewcolumn.webp"
coverStyle: "stained-glass"
---

You've inherited an NSF that's been running for years and you're doing a pre-migration inventory: how many columns this view has, which ones map straight to a field, which are computed by a formula, how sorting and categorization are set. Clicking through each column in Designer by hand is slow, so you want to sweep that "column design" out from XPages back-end SSJS and write it to a list.

Sweeping it out is easy — `NotesViewColumn` reads it all. The hard part is **reading it correctly**: a column's source can be one of three things — a field, a simple function, or a formula — and the two properties you'd reach for to learn "what does this column show," `ItemName` and `Formula`, return different things in different cases. A `field` column's `Formula` is an empty string; a `formula` column's `ItemName` is a meaningless auto-name like `$1`. Miss that and the inventory comes out wrong.

---

## TL;DR

- **Get the column collection from the view.** [`NotesViewColumn`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewColumn.html) is officially "Represents a column in a view or folder." and is accessed through the view's `getColumns` / `getColumn`. [`getColumns()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_View_Columns.html) returns a `java.util.Vector` of `NotesViewColumn`, ordered "from left to right."
- **A column has three sources: field / simple function / formula.** [`IsField`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewColumn_IsField.html) is `true` only for a plain field; the docs give "Subject is a field but @Trim(Subject) is a formula" — once the formula is anything more than a bare field name, it's a formula and `IsField` is `false`.
- **Trap: `Formula` is an empty string on a field column.** Official: "If the column is based on a field, this property returns an empty string." So reading `Formula` on a field column gives you an empty string, not the field name — the field name is in `ItemName`.
- **Trap: `ItemName` is `$1` / `$2` on a formula column, not a field name.** Official: a formula / simple-function column's programmatic name "is a dollar sign followed by a digit or digits -- $1, $2, and so on." Don't treat it as a data field name.
- **So the correct read is: check `IsField` first, then pick.** A field column reads `ItemName` (= field name); a formula column reads `Formula` (= formula); a simple function (e.g. Creation Date) returns its equivalent formula (e.g. `@Created`) from `Formula`.
- **Other inventory properties**: `Title`, `Position` (1-based, left to right), `Width`, `IsSorted`, `IsCategory`, `IsHidden`, `IsResortToView`.

---

## Getting them: View.getColumns() returns a Vector

From an open view, grab its column collection:

```javascript
var view:NotesView = database.getView("main");
var cols:java.util.Vector = view.getColumns();   // elements are NotesViewColumn, left to right
var it = cols.iterator();
while (it.hasNext()) {
    var col:NotesViewColumn = it.next();
    print(col.getPosition() + ". " + col.getTitle());
}
```

`getColumns()` returns a `java.util.Vector`, "Each vector element is of type NotesViewColumn," and "The order of objects in the vector corresponds to the order of the columns in the view, from left to right." `Position` follows that same left-to-right order, starting at 1.

## The trap: three sources, with ItemName and Formula each owning one

This is the core of a wrong inventory. A Domino view column has one of three sources, and the two properties you'd most use to learn "what does this column show" are only meaningful in the matching case:

| Column source | `IsField` | `ItemName` | `Formula` |
|---|---|---|---|
| Field (e.g. `Subject`) | `true` | field name (e.g. `Subject`) | **empty string** |
| Simple function (e.g. Creation Date) | `false` | `$1` / `$2`… | equivalent formula (e.g. `@Created`) |
| Formula (e.g. `@Trim(Subject)`) | `false` | `$1` / `$2`… | the formula itself |

Two verbatim lines pin the two traps:

- `Formula` on a field column: "If the column is based on a field, this property returns an empty string." — read `Formula` on a field column and you get an empty string.
- `ItemName` on a formula column: a formula / simple-function column's programmatic name "is a dollar sign followed by a digit or digits -- $1, $2, and so on." — it's an auto-number, not the data field name you'd assume (and "The view designer can change the programmatic name," so it may have been renamed).

`IsField`'s test matters too: "If you specify a column as a formula whose value is the name of a field, the column is considered a field. The formula must contain only the name of the field." — if the column's formula is **only** a field name, it counts as a field; wrap it in a function (`@Trim(Subject)`) and it's a formula, `IsField` is `false`.

## The correct inventory read: ask IsField first

Since the three sources each read differently, the inventory branches first:

```javascript
function describeColumn(col:NotesViewColumn) {
    var title = col.getTitle();                 // column title (may be empty)
    if (col.isField()) {
        return title + " ← field " + col.getItemName();   // field: read ItemName
    } else {
        return title + " ← formula " + col.getFormula();   // formula/simple fn: read Formula
    }
}
```

Read `getFormula()` on a field column and you get an empty string; read `getItemName()` on a formula column and you get `$1` — neither is what you want. Branch on `isField()` first and you read the right one.

(A simple-function column has `IsField` `false` too, so it takes the "read Formula" branch — the docs say its `Formula` returns the equivalent formula, e.g. `@Created` for a creation-date column, which is exactly right for an inventory: you see what it actually computes.)

## Other properties an inventory uses

A decent column list usually also wants these (all on the class page):

- `getPosition()` — which column (1-based, left to right).
- `isSorted()` / `isCategory()` — sorted column / categorized column.
- `isHidden()` — hidden column.
- `isResortToView()` — clicking the header can switch to another view (user re-sort).
- `getWidth()` — column width.

Most are read-only (`IsCategory`, `Position` are marked Read-only; `Title`, `Width`, `IsSorted`, `IsHidden` are Read-Write). Note the scope: this piece is about **reading the design for an inventory**; whether, and under what conditions, writing back to the view design persists is not stated on the official pages and isn't covered here.

## What about Java and LotusScript?

`NotesViewColumn` is a back-end class, shared across the three languages:

- **LotusScript**: `NotesViewColumn`, accessed through `NotesView`'s `Columns` property; the three sources and the `ItemName` / `Formula` semantics are the same.
- **Java**: the same `getColumns()` returning a `java.util.Vector`; the difference is that back-end Java recycles its own objects and the methods `throws NotesException`.
- **What to remember on the SSJS side**: branch on `isField()` before reading `ItemName` / `Formula`, don't read `Formula` on a field column (empty string), and don't take a formula column's `ItemName` (`$1`) for a field name. For reading a view's *data* from SSJS rather than its design, see [working with views in SSJS](/domino-news/en/posts/ssjs-view/).
