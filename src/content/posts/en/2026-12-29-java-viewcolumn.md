---
title: "Changing view columns from Java: create and remove count from 1, the getColumns Vector counts from 0"
description: "Changing a view's column design in Domino back-end Java with View.createColumn / copyColumn / removeColumn and the ViewColumn setters. This piece covers what trips you up: the three column methods count positions from 1 while the Vector from getColumns counts from 0, which the docs repeat on each of those three pages; setFormula can't take an empty string, and a bare field name turns the column into a field column; IsCategory and ItemName only have getters, so the API can't make a column categorized or rename its programmatic name; the docs disagree on Position, and Notes.jar does have setPosition; and neither View nor ViewColumn has a save method, so in a database that inherits from a template your changes may be overwritten."
pubDate: 2026-12-29T07:30:00+08:00
lang: en
tags:
  - "Java"
slug: java-viewcolumn
sources:
  - title: "ViewColumn class (Java) (represents a column in a view or folder; property list; new columns via createColumn / copyColumn) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESVIEWCOLUMN_CLASS_JAVA.html"
  - title: "createColumn (View - Java) (four overloads; default formula @DocNumber; Positioning is 1-based) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATECOLUMN_METHOD_VIEW_JAVA.html"
  - title: "Formula (ViewColumn - Java) (writable since Release 6.5; can't be empty; writing a field name makes a field column) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMULA_PROPERTY_JAVA.html"
  - title: "Position (ViewColumn - Java) (read-only; counts from 1; add one to the 0-based Vector index) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_POSITION_PROPERTY_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "ViewColumn"
apiLang: "java"
cover: "/covers/java-viewcolumn.webp"
coverStyle: "embroidery"
---

You need to add a "Status" column to the "Orders" view in over a hundred branch databases. Opening each one in Designer is too slow, so you write a Java agent to do it in bulk. `View.createColumn(2, "Status", "Status")` puts it in column 2, and when you read it back with `getColumns()` to check, `columns.elementAt(2)` isn't the column you just added.

That's the easiest mistake to make with the view column API: creating and removing columns counts positions from 1, while the `Vector` from `getColumns()` counts from 0. [The SSJS piece](/domino-news/en/posts/ssjs-viewcolumn/) and [the LotusScript piece](/domino-news/en/posts/notes-view-column/) are about *reading* column design; this one is about what to watch for when *changing* it from Java.

---

## TL;DR

- **Positions count from 1; the Vector counts from 0.** The [`createColumn`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATECOLUMN_METHOD_VIEW_JAVA.html), `copyColumn` and `removeColumn` pages all say the same thing: "Positioning is 1-based. This differs from the vector returned by Columns, which is 0-based."
- **setFormula changes the column's type.** [`Formula`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMULA_PROPERTY_JAVA.html) can't be set to an empty string; write a bare field name and the column becomes a field column (`isField()` turns true); write a real formula to a field column and it becomes a formula column again.
- **Some properties are read-only.** `isCategory()`, `getItemName()`, `isField()`, `isFormula()` and `isResponse()` only have getters, so with this API you can't make a column categorized or change its programmatic name. The `Position` page says read-only, but the class page lists `setPosition`; the Notes.jar in Notes 12.0.2 does have `setPosition(int)`, though the docs don't describe what it does.
- **Title, Width, IsHidden, IsSorted and Formula became writable in Release 6.5**, which is also when `createColumn` / `copyColumn` / `removeColumn` arrived.
- **There's no save method.** Neither [`ViewColumn`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESVIEWCOLUMN_CLASS_JAVA.html) nor `View` has one. If the database inherits its design from a template, your changes may be overwritten at the next design refresh.

---

## Positions count from 1, the Vector from 0

`View` has four methods that deal with column positions:

```java
public ViewColumn createColumn(int position, String columntitle, String formula) throws NotesException
public ViewColumn copyColumn(int sourcecolumn, int destinationindex) throws NotesException
public void removeColumn(int columnindex) throws NotesException
public ViewColumn getColumn(int columnNumber) throws NotesException
```

The pages for the first three all say "Positioning is 1-based. This differs from the vector returned by Columns, which is 0-based."; `getColumn` describes its parameter as "A column number where 1 is the first column". All four count from 1.

`getColumns()`, on the other hand, returns a `java.util.Vector` that counts from 0. The [`Position`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_POSITION_PROPERTY_JAVA.html) page spells out the conversion: "Remember to add one to the vector index to get the correct position value."

So the opening example should read:

```java
View view = db.getView("Orders");
view.createColumn(2, "Status", "Status");                     // column 2, counting from 1

java.util.Vector columns = view.getColumns();
ViewColumn check = (ViewColumn) columns.elementAt(1);          // the 2nd element is index 1
System.out.println(check.getPosition() + " " + check.getTitle());   // 2 Status
```

If you'd rather not convert, read a single column with `view.getColumn(2)`, which counts the same way as `createColumn`.

## createColumn and copyColumn parameters

`createColumn` has four overloads: no arguments, position only, position and title, and position, title and formula. Leave out the position and the column goes last; leave out the formula and the docs say the default is `"@DocNumber"`.

`copyColumn` takes its source in three forms: a column title (`String`), a `ViewColumn` object, or a position (`int`). With a title or a position, the docs add "It must be in the same view"; a `ViewColumn` object has no such restriction, and the official example uses `viewTopics.copyColumn(viewAll.getColumn(1), 1)` to copy a column over from another view. Leave out the destination and the copy goes last.

`removeColumn` takes a title or a position, and removes the last column if you give it neither.

## setFormula: what you write changes the column's type

`Formula` has been writable since Release 6.5, and the docs list the rules for writing it:

- "The replacement formula must be valid and cannot be an empty string." You can't clear a formula with an empty string.
- "If the formula is simply the name of a field, the column basis changes to the value of that field, IsField becomes true, and IsFormula becomes false."
- Write a formula that's more than a field name to a field column, and it becomes a simple function or formula column: `isFormula()` turns true and `isField()` false.
- If the formula you write is equivalent to a simple function, the column becomes that simple function.

So `setFormula("Status")` and `setFormula("@Trim(Status)")` give different results: the first is a field column, the second a formula column. A field column's `getFormula()` reads back as an empty string, and a formula column's `getItemName()` is an automatic name like `$1` or `$2`; [the SSJS piece](/domino-news/en/posts/ssjs-viewcolumn/) covers both.

## Read-only properties: category and programmatic name; the docs disagree on position

Most `ViewColumn` properties have a getter and a setter, but these only have a getter:

| Property | What the docs say |
|---|---|
| `isCategory()` | Read-only. "If isCategory returns true, isSorted also returns true" |
| `getItemName()` | Read-only. The programmatic name is set on the Advanced tab of the column properties |
| `isField()` / `isFormula()` | Read-only. Determined by the formula, see the previous section |
| `isResponse()` | Read-only |

What that means in practice:

- **You can't make a column categorized with this API.** Sorting you can set (`setSorted(true)`); categorization you can only read.
- **The docs disagree on position.** The `Position` page says "Read-only." and its syntax lists only `getPosition()`; the class page's property list says "Position through getPosition and setPosition". Running `javap` on the Notes.jar from Notes 12.0.2 shows `lotus.domino.ViewColumn` does declare `public abstract void setPosition(int)`. The method exists, but the docs don't say how the other columns move when you call it, so try it on a test database first.
- **Moving a column the documented way.** To move column 5 to column 2, you can `view.copyColumn(5, 2)` to put a copy at position 2, then remove the original. With the destination to the left of the original, the original column 5 should now have been pushed to position 6, so that's `view.removeColumn(6)`; when moving right, the original keeps its position. The "plus one" is inferred from how positions are defined; the docs don't show moving a column, so check with `view.getColumn(6).getTitle()` before removing. The copy has the same title as the original, which is why this removes by position rather than by title.

## After the change: no save, and templates may overwrite it

`View` has no `save` method in its method list, and neither does `ViewColumn`; the docs don't mention saving separately after a change. In practice, run it against a test database first and open the view in Designer to check the result before running it against production databases.

Also, if a database is set to "Inherit design from template", a view design you change in code is no different from one changed by hand: the next design refresh may overwrite it with the template. For a lasting change, change the template itself, untick "Inherit design from template" on this database, or tick "Prohibit design refresh or replace to modify" on the view in the template (together with "Propagate this prohibition of design change"); see [the template inheritance piece](/domino-news/en/posts/domino-template-inheritance-design-task/).

## Full example: add a sorted column to a view

```java
import lotus.domino.*;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        View view = null;
        ViewColumn col = null;
        try {
            Session session = getSession();
            Database db = session.getAgentContext().getCurrentDatabase();
            view = db.getView("Orders");
            if (view == null) return;

            col = view.createColumn(2, "Status", "Status");   // column 2, counting from 1
            col.setSorted(true);
            col.setWidth(12);
            System.out.println("isField=" + col.isField() + ", position=" + col.getPosition());
        } catch (NotesException e) {
            e.printStackTrace();
        } finally {
            try {
                if (col != null) col.recycle();
                if (view != null) view.recycle();
            } catch (NotesException e) {
                // ignore errors while recycling
            }
        }
    }
}
```

The formula `"Status"` given to `createColumn` is just a field name, so by the `Formula` page's rules for writing, and the `IsField` page's "If you specify a column as a formula whose value is the name of a field, the column is considered a field.", the column should be a field column; printing `isField()` confirms it. The `setWidth` page doesn't state a unit.

## What about LotusScript and SSJS?

- **LotusScript**: `NotesViewColumn`, with properties assigned directly; `IsCategory` and `Position` are read-only in LotusScript too. For reading column design, see [the NotesViewColumn piece](/domino-news/en/posts/notes-view-column/).
- **SSJS**: `NotesViewColumn`, with the same getter/setter names as Java. For reading column design, see [the SSJS piece](/domino-news/en/posts/ssjs-viewcolumn/).
- **On the Java side, remember**: create/remove/`getColumn` count from 1, `getColumns()` counts from 0, `Vector` elements need a cast to `ViewColumn`, and objects need recycling (see [recycle in Java](/domino-news/en/posts/java-recycle-memory/)).
