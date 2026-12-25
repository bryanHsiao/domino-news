---
title: "Filling a rich text table from Java: cells run row by row, and beginInsert writes them one at a time"
description: "Once you've built a table in Domino back-end Java with RichTextItem.appendTable, RichTextTable itself has no method that writes a cell. This piece covers how to fill and read cells: walk RTELEM_TYPE_TABLECELL with a navigator (cells are ordered by row, then column) and wrap appendText in beginInsert/endInsert; to read, note that getFirstElement throws for TABLECELL, so go through RichTextRange; with more than one table, frame the table in a range and use that range's navigator. Also covers appendTable's parameters and the two official pages that disagree on the default alternate color."
pubDate: 2026-12-25T07:30:00+08:00
lang: en
tags:
  - "Java"
slug: java-richtext-table
sources:
  - title: "RichTextTable class (Java) (represents a table; built with appendTable; cells accessed with RTELEM_TYPE_TABLECELL, ordered by row then column) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTTABLE_CLASS_JAVA.html"
  - title: "appendTable (RichTextItem - Java) (three overloads; labels / leftmargin / rtpstyles; null takes the default) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_APPENDTABLE_METHOD_RTITEM_JAVA.html"
  - title: "Examples: RichTextTable class (Java: filling cells with beginInsert after creating a table; reading cells through a range) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTTABLE_CLASS_JAVA.html"
  - title: "beginInsert (RichTextItem - Java) (moves the insertion position to an element; accepts a RichTextNavigator) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_BEGININSERT_METHOD_RTITEM_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextTable"
apiLang: "java"
cover: "/covers/java-richtext-table.webp"
coverStyle: "risograph"
---

You're writing a Java agent on the Domino back end that produces an inventory report document every day. The body needs a table: a header row, then one row per item. `RichTextItem.appendTable(rows, columns)` builds the empty table in one line. Then you go to put text in the cells, open the method list for `RichTextTable`, and find `addRow`, `removeRow`, `remove`, `setColor` and so on, but nothing that writes a cell.

The answer isn't on the table object. It's on `RichTextItem` and the navigator: walk the navigator to a cell, then use `beginInsert` to move the insertion point there. [The SSJS piece](/domino-news/en/posts/ssjs-richtext-table/) covered how a table is built and why its column count is fixed once it exists. This one picks up from there: writing cells, reading them, and what to watch for when an item holds more than one table.

---

## TL;DR

- **The table can't write text.** [`RichTextTable`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTTABLE_CLASS_JAVA.html) only handles structure and color. To reach the cells, the docs say to "use the RichTextNavigator methods in conjunction with the type RTELEM_TYPE_TABLECELL."
- **Cells run row by row.** Verbatim: "The order of cells in a table is by row, then column." In a 3-column table, the 4th cell is row 2, column 1.
- **Write with appendText wrapped in beginInsert/endInsert.** `beginInsert(nav)` moves the insertion point to the cell the navigator is on, `appendText` writes, `endInsert()` puts the insertion point back at the end of the item, and `findNextElement()` moves to the next cell.
- **Read through a range.** `getFirstElement` only returns object elements; the docs state that asking it for `RTELEM_TYPE_TABLECELL` throws an exception, and to "Access these elements through RichTextRange."
- **More than one table: frame the one you want.** `findNthElement` counts elements of a type across the whole item, so the second table's cells continue the numbering from the first. The official example frames the table in a range and uses the range's navigator, which stays inside the range.
- **Color: `Color` / `AlternateColor` are read-only properties; use `setColor` / `setAlternateColor`.** The two method pages disagree on the "default alternate color" (one says `COLOR_LIGHT_GRAY`, the other `COLOR_GRAY`), so read the values back if it matters.

---

## Building the table: three forms of appendTable

[`appendTable`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_APPENDTABLE_METHOD_RTITEM_JAVA.html) lives on `RichTextItem` and has three overloads:

```java
public void appendTable(int rows, int columns) throws NotesException
public void appendTable(int rows, int columns, java.util.Vector labels) throws NotesException
public void appendTable(int rows, int columns, java.util.Vector labels,
                        int leftmargin, java.util.Vector rtpstyles) throws NotesException
```

- **`labels`**: `String` elements. Passing it makes a tabbed table, and the number of elements must equal the number of rows.
- **`leftmargin`**: left margin in twips; the constants are `RichTextParagraphStyle.RULER_ONE_INCH` (the default) and `RULER_ONE_CENTIMETER`.
- **`rtpstyles`**: `RichTextParagraphStyle` elements, one per column, for fixed-width columns; leave it out for an auto-width table.
- The page also says passing `null` gets you the default: "A default is taken if the signature does not include the parameter or the parameter is specified as null." So if you want `rtpstyles` but not a tabbed table, pass `null` for `labels`.

The table goes at the end of the item by default. After that, the only structural methods add or remove rows and `ColumnCount` is read-only, so in practice the column count can't change (inferred from those two facts; the docs never say it in one sentence). [The SSJS piece](/domino-news/en/posts/ssjs-richtext-table/) covers this in full, and Java behaves the same way.

## Writing: walk the cells, wrap appendText in beginInsert

The [official Java example](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTTABLE_CLASS_JAVA.html) fills a table like this: `findFirstElement(RTELEM_TYPE_TABLECELL)` lands on the first cell, each cell gets "`beginInsert` → `appendText` → `endInsert`", then `findNextElement()` moves on. Here it is shaped as the report:

```java
import lotus.domino.*;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        Document doc = null;
        RichTextItem body = null;
        RichTextNavigator nav = null;
        try {
            Session session = getSession();
            Database db = session.getAgentContext().getCurrentDatabase();

            String[][] data = {
                {"Item", "Qty"},
                {"A4 paper", "20"},
                {"Toner", "3"}
            };
            int rows = data.length;
            int cols = data[0].length;

            doc = db.createDocument();
            doc.replaceItemValue("Form", "Report");
            body = doc.createRichTextItem("Body");
            body.appendTable(rows, cols);

            nav = body.createNavigator();
            nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLECELL);
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    body.beginInsert(nav);      // insertion point -> current cell
                    body.appendText(data[r][c]);
                    body.endInsert();           // insertion point -> end of item
                    nav.findNextElement();      // same type as last find: next TABLECELL
                }
            }
            doc.save(true, false);
        } catch (NotesException e) {
            e.printStackTrace();
        } finally {
            try {
                if (nav != null) nav.recycle();
                if (body != null) body.recycle();
                if (doc != null) doc.recycle();
            } catch (NotesException e) {
                // ignore errors while recycling
            }
        }
    }
}
```

A few details:

- **The loops must follow the cell order**: rows outside, columns inside, because cells are ordered by row, then column.
- **`findNextElement()` with no argument** "Defaults to the type last specified by a find method", so it keeps going with `RTELEM_TYPE_TABLECELL`.
- **`endInsert` has to pair with `beginInsert`** ("Must be paired with beginInsert"). Without it the insertion point isn't reset to the end of the item, so later `appendText` calls would presumably still land in that cell.
- This assumes the item holds only this table. `findFirstElement(RTELEM_TYPE_TABLECELL)` finds the first cell in the whole item, so if the item already had another table earlier on, you'd write in the wrong place. The section after next deals with that.

To write a single cell, compute its position. Going by the documented row-then-column order, row r, column c (both counted from 1) should be cell number `(r - 1) * columns + c` (the docs don't cover merged cells, where this may not hold). Jump there with `nav.findNthElement(RichTextItem.RTELEM_TYPE_TABLECELL, n)`, then `beginInsert(nav)`. `findNthElement` returns `false` and leaves the position alone when the cell doesn't exist, so check the return value before writing.

## Reading: you can't get a TABLECELL, use a range

A navigator's `getFirstElement` only returns object elements: doclinks, attachments, OLE objects, sections and tables. The docs are blunt about it: "An exception occurs occurs if you try to get an element of type RTELEM_TYPE_TABLECELL, RTELEM_TYPE_TEXTPARAGRAPH, or RTELEM_TYPE_TEXTRUN. Access these elements through RichTextRange." (The doubled "occurs" is in the original.)

So to read a cell, put the navigator on it, position a range with `setBegin(nav)`, and read `getTextParagraph()`.

## More than one table: frame the table in a range

`findNthElement` is documented as "The position of the element within elements of the same type in the rich text item", so it counts across the whole item. Reading that literally, if the first table has 6 cells, the second table's first cell should be `TABLECELL` number 7 (the docs give no cross-table example).

The official example uses a different approach when reading: frame the table in a range and take the range's navigator. `RichTextRange.getNavigator()` is "A rich text navigator confined to the range", so it only walks the cells of that table:

```java
RichTextNavigator nav = body.createNavigator();
if (nav.findNthElement(RichTextItem.RTELEM_TYPE_TABLE, 2)) {   // second table
    RichTextRange tableRange = body.createRange();
    tableRange.setBegin(nav);
    tableRange.setEnd(nav);
    RichTextNavigator cellNav = tableRange.getNavigator();       // stays inside this table
    RichTextRange cellRange = body.createRange();
    if (cellNav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLECELL)) {
        do {
            cellRange.setBegin(cellNav);
            System.out.println(cellRange.getTextParagraph());   // first paragraph of each cell
        } while (cellNav.findNextElement());
    }
}
// recycle() cellRange, cellNav, tableRange and nav when done
```

This reads the same way as the official example, except it uses `findNthElement` to pick the second table instead of the first. Two things to keep in mind:

- `getTextParagraph()` returns the **first** paragraph of the cell. The docs also warn: "You cannot determine the contents of a cell (text paragraphs, text runs, doclinks, and so on) unless you know the exact structure of the rich text item." If a cell holds several paragraphs or a doclink, you need to know that structure to read it correctly.
- To **write** into the second table there are two approaches, and the docs show neither: pass the range's navigator to `beginInsert` (which accepts a `RichTextNavigator`), or count across tables on the main navigator (the first table's cell count plus the target position) and use `findNthElement`. Try it on a scratch document first and check which cell the text lands in.

## Color: read-only properties, set methods, and two pages that disagree

`Color` and `AlternateColor` are marked "Read-only" and typed `ColorObject`; you change them with `setColor` and `setAlternateColor`. How the two colors are applied is up to `setStyle(int)`: `TABLESTYLE_NONE` (the default for new tables), `TABLESTYLE_SOLID`, `TABLESTYLE_ALTERNATINGROWS`, `TABLESTYLE_ALTERNATINGCOLS`, plus `TABLESTYLE_LEFT`, `TABLESTYLE_TOP`, `TABLESTYLE_LEFTTOP`, `TABLESTYLE_RIGHT` and `TABLESTYLE_RIGHTTOP`, which put the primary color on the left or right column and/or the first row (`LEFTTOP` / `RIGHTTOP` are that column plus the first row) and the alternate color on all other cells.

The defaults are documented inconsistently. The `setColor` page says "The default alternate color for new tables is RichTextStyle.COLOR_LIGHT_GRAY", while the `setAlternateColor` page says "The default alternate color for new tables is RichTextStyle.COLOR_GRAY". Both say "alternate", and the LotusScript pages say the same. The `Color` property page calls it "The primary table color," so the likelier reading is that the `setColor` sentence means the primary color, but the docs haven't corrected it. If you need to know, do what the official example does and print `getColor().getNotesColor()` and `getAlternateColor().getNotesColor()`. For how ColorObject works, see [the Java rich text formatting piece](/domino-news/en/posts/java-richtext-style/).

## On the Java side

- **Cast when you fetch the table**: `nav.getFirstElement(RichTextItem.RTELEM_TYPE_TABLE)` returns `Base`; cast it to `(RichTextTable)`. Navigator basics are in [the Java navigator piece](/domino-news/en/posts/java-richtext-navigator/).
- **Every method `throws NotesException`**, and `RichTextTable`, `RichTextNavigator` and `RichTextRange` all need `recycle()` (see [recycle in Java](/domino-news/en/posts/java-recycle-memory/)).
- **Save the parent document**: the table and its cell text live in the rich text item and are only written back by `doc.save()`.
- **If the document is open in edit mode in the Notes client**, the screen won't update. The `appendTable` page says there's no method to force it; close and reopen the document to see the change.

The full LotusScript class tour is in [the NotesRichTextTable piece](/domino-news/en/posts/notes-rich-text-table/), and the SSJS version is in [building tables in rich text from SSJS](/domino-news/en/posts/ssjs-richtext-table/).
