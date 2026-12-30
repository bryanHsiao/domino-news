---
title: "Reading ViewEntry column values in Java: numbers are Double, dates are DateTime objects you recycle"
description: "In Domino back-end Java, ViewEntry.getColumnValues() returns a Vector whose elements the docs list as just three types: Double, DateTime and String. This piece covers what trips you up when casting them: number columns are Double, so casting to Integer throws ClassCastException; date columns are lotus.domino.DateTime, a Domino object you recycle yourself; multi-value columns need handling as a Vector; values from constant and @DocNumber columns aren't returned, and the official example checks each element for null before using it. It also covers the entry's own type details: category and total rows return null from getDocument and an empty string from getNoteID, and getPosition takes a char separator."
pubDate: 2026-12-30T07:30:00+08:00
lang: en
tags:
  - "Java"
slug: java-viewentry
sources:
  - title: "ViewEntry class (Java) (a view entry describes a row in a view; three entry types; Documents from an entry have no ColumnValues) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESVIEWENTRY_CLASS_JAVA.html"
  - title: "ColumnValues (ViewEntry - Java) (elements are Double, DateTime, or String; constant and UI-only function columns not returned) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COLUMNVALUES_PROPERTY_ENTRY_JAVA.html"
  - title: "ColumnValues (Document - Java) (Take care to treat a column with multiple values as type java.util.Vector) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COLUMNVALUES_PROPERTY_JAVA.html"
  - title: "recycle (Java) (recycle() and recycle(Vector); recycle on the thread that created the object) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_RECYCLE_METHOD_JAVA.html"
  - title: "Document (ViewEntry - Java) (null for non-document entries, and if the document is deleted after the entry is created) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENT_PROPERTY_ENTRY_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "ViewEntry"
apiLang: "java"
cover: "/covers/java-viewentry.webp"
coverStyle: "art-deco"
---

You write a Java agent to add up the quantity of every order in the "Orders" view. The quantity column shows 3, 12, 40 in the view, which look like integers, so you write `(Integer) cols.elementAt(2)`, and the first run throws `ClassCastException`.

That's because in the Vector from `ViewEntry.getColumnValues()`, numbers are `Double`. Dates aren't `java.util.Date` either: they're `lotus.domino.DateTime`, a Domino object you have to recycle yourself. Walking the view and tuning it is covered in [the Java ViewNavigator piece](/domino-news/en/posts/java-viewnavigator/); this one is about what to do with the column values once you have them in Java.

---

## TL;DR

- **The docs list three element types.** The [`ColumnValues`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COLUMNVALUES_PROPERTY_ENTRY_JAVA.html) page says "elements are Double, DateTime, or String". Number columns are `Double`, and casting one to `Integer` throws `ClassCastException`; for an integer, use `((Double) o).intValue()`.
- **Dates are Domino objects.** `DateTime` is a `lotus.domino` object like `Document` and `ViewEntry`, and needs `recycle()` when you're done. Convert it to a Java date with `toJavaDate()`.
- **Treat multi-value columns as Vectors.** The ViewEntry page doesn't mention them, but the `Document.getColumnValues()` page says "Take care to treat a column with multiple values as type java.util.Vector.", so check with `instanceof` first.
- **Some columns return nothing.** When a column value is determined by a constant or a UI-only function such as `@DocNumber`, "A column value is not returned". The official example checks each element for `!= null` before using it.
- **The entry itself has types too.** For category and total rows, [`getDocument()`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENT_PROPERTY_ENTRY_JAVA.html) returns `null`, and `getNoteID()` and `getUniversalID()` return an empty string.

---

## getColumnValues: the three element types the docs list

The data type on the `ColumnValues` page reads:

> java.util.Vector; elements are Double, DateTime, or String

So once you have the values, check the type with `instanceof` before casting:

```java
java.util.Vector cols = entry.getColumnValues();
Object qty = cols.elementAt(2);              // the Vector counts from 0: this is column 3

if (qty instanceof Double) {
    int n = ((Double) qty).intValue();       // not (Integer) qty
}
```

The Vector index is one less than the column position: `elementAt(2)` is column 3. It's the same conversion as for `View.getColumns()`, covered in [the piece on changing view columns from Java](/domino-news/en/posts/java-viewcolumn/). The official example prints the column number as `"Column " + (i+1)` too.

Text columns come back as `String` and can be used as they are. Numbers and dates are where you need care.

## Numbers are Double

Of the element types the docs list, the only numeric one is `Double`, so a column that shows 3, 12, 40 in the view still comes back as `Double`. `(Integer) o` casts a `Double` object to `Integer`, which always throws `ClassCastException` in Java. For an integer, call `intValue()` on the `Double`; to round, use `Math.round(((Double) o).doubleValue())`.

If you'd rather not depend on which number type it is, cast to `Number`: `((Number) o).intValue()`. `Double` is a subclass of `Number`, so this holds up better if the type ever changes.

## Dates are DateTime objects to recycle

Elements from a date column are `lotus.domino.DateTime`, not `java.util.Date`. Like `Document` and `ViewEntry`, it stands for a Domino back-end object, so the [`recycle`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_RECYCLE_METHOD_JAVA.html) rules apply to it: Java's garbage collection only reclaims the small Java-side object, and the back-end memory is freed only when you call `recycle()`.

```java
Object d = cols.elementAt(1);
if (d instanceof DateTime) {
    DateTime dt = (DateTime) d;
    java.util.Date when = dt.toJavaDate();   // convert to a Java Date
    // ...use when...
    dt.recycle();                            // recycle when done
}
```

The recycle page also has `recycle(java.util.Vector objects)`, described as "the vector contains the Domino Objects to be recycled". The column-value Vector mixes in `Double` and `String`, and the docs don't say what happens if you pass it in, so I recycle each `DateTime` one at a time in the loop.

Another line on the recycle page, "Recycling a parent recycles all the children.", looks like a shortcut, but the docs don't say whether a `DateTime` in the column values counts as a child of the entry. When walking a large view, don't rely on it; recycling them yourself is safer. For the order of recycling inside a loop, see [the Java recycle piece](/domino-news/en/posts/java-recycle-memory/).

## Multi-value columns and missing values

**Multi-value columns.** The ViewEntry `ColumnValues` page lists only three types and says nothing about multiple values. The [`Document.getColumnValues()`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COLUMNVALUES_PROPERTY_JAVA.html) page does say "Take care to treat a column with multiple values as type java.util.Vector." Both methods read the same kind of view column value, so I apply the same handling to ViewEntry: when an element is `instanceof java.util.Vector`, take its items one by one and handle each by the three types above. The Document page gives the element type as `Object`, not limited to three, which also suggests the ViewEntry page's list isn't necessarily complete.

**Missing values.** Both pages say a column value is not returned when it's determined by:

- a formula containing a UI-only function such as `@IsExpandable` or `@DocNumber`
- a constant

The official example checks `if (v.elementAt(i) != null)` before reading each element. The ViewEntry page doesn't say whether "not returned" means a `null` in that slot or no slot at all. The `Document.getColumnValues()` page says "each element of which corresponds to a column value" and "Some elements in the vector might have no value.", which reads as the slot staying with no value in it, but that's the Document page; the ViewEntry page makes no such promise. If the view has a constant or `@DocNumber` column, print `cols.size()` for one entry and compare it with the view's column count before matching indexes to columns.

## Type details of the entry itself

The [`ViewEntry`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESVIEWENTRY_CLASS_JAVA.html) docs say "The three types of view entries are document, category, and total." What you can get from each differs:

| Method | document | category / total |
|---|---|---|
| `getDocument()` | returns the `Document` (`null` if it was deleted after the entry was created) | returns `null` |
| `getNoteID()` / `getUniversalID()` | returns the ID | returns an empty string |
| `getColumnValues()` | the row's column values | not described separately by type in the docs |

A few Java-specific details:

- **A Document from an entry is missing some properties.** The class page says such a Document doesn't have ColumnValues, FTSearchScore or ParentView set; the `Document` property page advises using the entry's `getColumnValues()`, `getFTSearchScore()` and `getParent()` instead. `getParent()` returns an `Object`, which may be a View, ViewEntryCollection or ViewNavigator.
- **`isValid()` catches deletion stubs.** If a document is deleted after the entry collection was built, the entry still works for navigation but can't reach the document. The docs advise checking `isValid()` before touching the document when deletion is possible.
- **`getPosition` takes a `char`.** The signature is `getPosition(char separator)`, so write `entry.getPosition('.')` with single quotes. It returns something like `"2.3"`, the third document in the second category.
- **`getRead()` arrived in Release 8.5.** The docs give its return type as `Boolean`; running `javap` on the Notes.jar from Notes 12.0.2 shows it declared as `boolean` (I didn't check a 14.5 jar). `if (entry.getRead())` compiles either way; you just don't need a `null` check.

Notes.jar also has two ViewEntry methods, `getNoteIDAsInt()` and `setPreferJavaDates(boolean)`, that the official Java pages don't document. `setPreferJavaDates` sounds related to date types, but with no documentation this piece doesn't use it, and I wouldn't rely on it.

## Full example: total the quantities and find the latest order date

Assume the "Orders" view isn't categorized, column 1 is the customer, column 2 the order date and column 3 the quantity, with no constant columns:

```java
import lotus.domino.*;
import java.util.Vector;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        View view = null;
        ViewNavigator nav = null;
        try {
            Session session = getSession();
            Database db = session.getAgentContext().getCurrentDatabase();
            view = db.getView("Orders");
            if (view == null) return;
            view.setAutoUpdate(false);
            nav = view.createViewNav();

            double total = 0;
            java.util.Date latest = null;

            ViewEntry entry = nav.getFirst();
            while (entry != null) {
                if (entry.isDocument()) {
                    Vector cols = entry.getColumnValues();

                    Object qty = cols.elementAt(2);            // column 3: quantity
                    if (qty instanceof Double) {
                        total += ((Double) qty).doubleValue();
                    }

                    Object d = cols.elementAt(1);              // column 2: date
                    if (d instanceof DateTime) {
                        DateTime dt = (DateTime) d;
                        java.util.Date when = dt.toJavaDate();
                        if (latest == null || when.after(latest)) latest = when;
                        dt.recycle();
                    }
                }
                ViewEntry next = nav.getNext(entry);
                entry.recycle();
                entry = next;
            }
            System.out.println("Total quantity " + (long) total + ", latest order " + latest);
        } catch (NotesException e) {
            e.printStackTrace();
        } finally {
            try {
                if (nav != null) nav.recycle();
                if (view != null) view.recycle();
            } catch (NotesException e) {
                // ignore errors while recycling
            }
        }
    }
}
```

`isDocument()` skips the total row (which appears when a column has totals set). The quantity is only added after an `instanceof Double` check, so rows with an empty or multi-value quantity are skipped; if your quantity column can be multi-value, add the `instanceof Vector` handling from the previous section.

## What about LotusScript and SSJS?

- **LotusScript**: `NotesViewEntry`. `ColumnValues` is a Variant array, so the Variant carries the type, and LotusScript has no concept of recycling. See [the NotesViewEntry piece](/domino-news/en/posts/notes-view-entry/).
- **SSJS**: `NotesViewEntry`, with the same methods as Java; for whether to recycle in XPages, see [the XPages ViewEntry piece](/domino-news/en/posts/ssjs-viewentry/).
- **On the Java side, remember**: in column values, numbers are `Double`, dates are `DateTime` objects to recycle and multiple values are a `Vector`; check with `instanceof` before casting.
