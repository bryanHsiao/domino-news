---
title: "Paragraph styles and tab stops in Java rich text: cast 0.75 inch to int, and addTab inserts a character, not a stop"
description: "Setting margins, alignment, spacing and tab stops with RichTextParagraphStyle in Domino back-end Java, and reading stops with RichTextTab. This piece covers where Java trips you up: the margin property pages reuse the LotusScript page's \"RULER_ONE_INCH * 0.75\", which fails to compile in Java because of the double-to-int conversion (the official Java example and the setTab page both add (int)); tab stops live on the paragraph style while RichTextItem.addTab inserts tab characters, and you need both; RichTextTab only comes from getTabs, Position and Type are read-only, and copying or deleting stops follows the official example."
pubDate: 2026-12-27T07:30:00+08:00
lang: en
tags:
  - "Java"
slug: java-richtext-paragraphstyle
sources:
  - title: "RichTextParagraphStyle class (Java) (represents rich text paragraph attributes; created with createRichTextParagraphStyle; used with appendParagraphStyle) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTPARAGRAPHSTYLE_CLASS_JAVA.html"
  - title: "LeftMargin (RichTextParagraphStyle - Java) (twips; the \"RULER_ONE_INCH * 0.75\" wording) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LEFTMARGIN_PROPERTY_JAVA.html"
  - title: "setTab (RichTextParagraphStyle - Java) (setTab(position, type); \"(int)(RULER_ONE_INCH * 0.75)\") — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETTAB_METHOD_JAVA.html"
  - title: "RichTextTab class (Java) (stops only come from getTabs; tab characters are inserted with RichTextItem.addTab) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTTAB_CLASS_JAVA.html"
  - title: "Examples: RichTextTab class (Java: copying stops with getTabs, clearing the last stop) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTTAB_CLASS_JAVA.html"
  - title: "Examples: RichTextParagraphStyle class (Java: header and body styles applied in turn; setFirstLineLeftMargin((int)(... * 1.5))) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTPARAGRAPHSTYLE_CLASS_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextParagraphStyle"
  - "RichTextTab"
apiLang: "java"
cover: "/covers/java-richtext-paragraphstyle.webp"
coverStyle: "watercolor"
---

You're writing a Java agent on the Domino back end that produces a daily inventory report as text: item, warehouse, quantity. You don't want a table, just columns lined up with tabs. The docs say a left margin can be written as "`RULER_ONE_INCH * 0.75`", so you paste that into Java and the compile fails. Once that's fixed you set tab stops, and the output still runs together on one line, because there are no tab characters between the words.

Both problems come down to how `RichTextParagraphStyle` and `RichTextTab` work. The paragraph-style concepts (apply the style first, then write; units in twips) are covered in [the LotusScript piece](/domino-news/en/posts/notes-rich-text-paragraph-style/); this one is only about what to watch for in Java.

---

## TL;DR

- **A paragraph style applies from that point on.** [`RichTextParagraphStyle`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTPARAGRAPHSTYLE_CLASS_JAVA.html) is created with `session.createRichTextParagraphStyle()` and applied with `RichTextItem.appendParagraphStyle()`. Verbatim: "Text that follows a rich text paragraph style assumes the attributes of the rich text paragraph style."
- **Fractional twips need a cast to int.** The margin property pages say "RULER_ONE_INCH * 0.75 for three-quarters of an inch", but the Java setters take an `int`, and `int` times `0.75` is a `double`, so it won't compile without a cast. The Usage section of the [`setTab`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETTAB_METHOD_JAVA.html) page and the official Java example both write `(int)(...)`.
- **Tab stops and tab characters are different things.** Stops are set on the paragraph style with `setTab` / `setTabs`; tab characters in the text are inserted with `RichTextItem.addTab()`. Set stops without inserting tabs and the columns don't separate.
- **RichTextTab is read-only.** [`RichTextTab`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTTAB_CLASS_JAVA.html) has no constructor; you only get one from the `Vector` that `getTabs()` returns. `Position` and `Type` are read-only, and the only thing it can do is `clear()` itself.
- **The constants all live on `RichTextParagraphStyle`**, tab types `TAB_LEFT`, `TAB_RIGHT` included, not on `RichTextTab`.

---

## Paragraph style: apply it, and the text after it picks it up

```java
RichTextParagraphStyle ps = session.createRichTextParagraphStyle();
ps.setAlignment(RichTextParagraphStyle.ALIGN_CENTER);
body.appendParagraphStyle(ps);   // apply the style first
body.appendText("Daily inventory");  // this text is centered
```

`appendParagraphStyle` adds to the end of the item just like `appendText`. Everything written after it uses those settings until you apply another style. The official [Java example](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTPARAGRAPHSTYLE_CLASS_JAVA.html) applies a header style and then a body style, one after the other.

These are the properties you can set, all `int`, all read-write:

| Property | Legal values |
|---|---|
| `Alignment` | `ALIGN_LEFT`, `ALIGN_CENTER`, `ALIGN_RIGHT`, `ALIGN_FULL`, `ALIGN_NOWRAP` |
| `LeftMargin`, `FirstLineLeftMargin`, `RightMargin` | twips, computed from `RULER_ONE_INCH`, `RULER_ONE_CENTIMETER` |
| `SpacingAbove`, `SpacingBelow`, `InterLineSpacing` | one of `SPACING_SINGLE`, `SPACING_ONE_POINT_50`, `SPACING_DOUBLE` |
| `Pagination` | `PAGINATE_DEFAULT`, `PAGINATE_BEFORE`, `PAGINATE_KEEP_TOGETHER`, `PAGINATE_KEEP_WITH_NEXT` |

`LeftMargin` is the left margin of every line except the first; the first line is controlled separately by `FirstLineLeftMargin`. Line spacing only comes in those three fixed values; you can't give it a point size.

## Units are twips, and fractions need an int cast

One inch is 1440 twips and one centimeter is 567, exposed as `RULER_ONE_INCH` and `RULER_ONE_CENTIMETER`. The margin property pages such as [`LeftMargin`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LEFTMARGIN_PROPERTY_JAVA.html) say:

> For example, RULER_ONE_CENTIMETER * 2 for two centimeters or RULER_ONE_INCH * 0.75 for three-quarters of an inch.

That's fine in LotusScript but not in Java: `RULER_ONE_INCH * 0.75` is a `double`, `setLeftMargin(int)` won't take it, and javac reports a possible lossy conversion from double to int. The Usage section of the `setTab` and `setTabs` pages gets it right (the parameter description on the same page still has the uncast version):

> For example, RULER_ONE_CENTIMETER * 2 for two centimeters or (int)(RULER_ONE_INCH * 0.75) for three-quarters of an inch.

The official Java example does the same: `r.setFirstLineLeftMargin((int)(RichTextParagraphStyle.RULER_ONE_INCH * 1.5))`. So in Java you have two options:

```java
ps.setLeftMargin((int) (RichTextParagraphStyle.RULER_ONE_INCH * 0.75));  // cast
ps.setLeftMargin(RichTextParagraphStyle.RULER_ONE_INCH * 3 / 4);         // integer math, = 1080
```

Whole multiples (`RULER_ONE_INCH * 2`) are already `int` and need no cast.

## Two kinds of tab: stops on the style, characters in the text

The `RichTextTab` class page spells out the split: set stops with `setTab` / `setTabs` on `RichTextParagraphStyle`, and "To insert tabs in rich text, use addTab in RichTextItem."

- **Stops** decide where a tab jumps to and how text aligns there. `setTab(position, type)` sets one; `setTabs(count, startpos, interval[, type])` sets `count` stops starting at `startpos`, `interval` apart.
- **Tab characters** are the actual jumps in the text. `body.addTab()` inserts one, `addTab(count)` inserts several.

The legal values for `type` are `RichTextParagraphStyle.TAB_LEFT`, `TAB_RIGHT`, `TAB_CENTER` and `TAB_DECIMAL`. Note that the constants are on `RichTextParagraphStyle`, not `RichTextTab.TAB_LEFT`.

## Reading and copying stops: only through getTabs

`getTabs()` returns a `java.util.Vector` of `RichTextTab` elements. Each `RichTextTab` has two read-only properties, `getPosition()` and `getType()`, and one method, `clear()`. You can't move a stop, so "changing" one means clearing it and setting a new one with `setTab`.

The official [RichTextTab example](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTTAB_CLASS_JAVA.html) copies the stops from one style to another and then clears the last one (the snippet uses `java.util.Enumeration`, which needs its own import):

```java
// needs import java.util.Enumeration;
b2.clearAllTabs();
Enumeration b1tabs = b1.getTabs().elements();
while (b1tabs.hasMoreElements()) {
    RichTextTab b1tab = (RichTextTab) b1tabs.nextElement();
    b2.setTab(b1tab.getPosition(), b1tab.getType());
}
RichTextTab b2tab = (RichTextTab) b2.getTabs().lastElement();
b2tab.clear();
```

`Vector` elements come back as `Object` and need a cast to `RichTextTab`. In the official RichTextTab example, both styles call `clearAllTabs()` right after creation and before setting stops; doing the same means you never have to wonder whether a new style starts with any stops.

## Full example: three columns lined up with tabs

```java
import lotus.domino.*;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        Document doc = null;
        RichTextItem body = null;
        RichTextParagraphStyle cols = null;
        try {
            Session session = getSession();
            Database db = session.getAgentContext().getCurrentDatabase();

            String[][] rows = {
                {"Item", "Warehouse", "Qty"},
                {"A4 paper", "Taipei", "20"},
                {"Toner", "Hsinchu", "3"}
            };

            doc = db.createDocument();
            doc.replaceItemValue("Form", "Report");
            body = doc.createRichTextItem("Body");

            cols = session.createRichTextParagraphStyle();
            cols.clearAllTabs();
            cols.setTab(RichTextParagraphStyle.RULER_ONE_INCH * 2, RichTextParagraphStyle.TAB_LEFT);
            cols.setTab(RichTextParagraphStyle.RULER_ONE_INCH * 4, RichTextParagraphStyle.TAB_RIGHT);
            body.appendParagraphStyle(cols);

            for (int i = 0; i < rows.length; i++) {
                body.appendText(rows[i][0]);
                body.addTab();                 // jump to the 2-inch stop
                body.appendText(rows[i][1]);
                body.addTab();                 // jump to the 4-inch stop
                body.appendText(rows[i][2]);
                body.addNewLine();             // new paragraph by default; the style carries on
            }
            doc.save(true, false);
        } catch (NotesException e) {
            e.printStackTrace();
        } finally {
            try {
                if (cols != null) cols.recycle();
                if (body != null) body.recycle();
                if (doc != null) doc.recycle();
            } catch (NotesException e) {
                // ignore errors while recycling
            }
        }
    }
}
```

With no arguments, `addNewLine()` uses `newparagraph` "If true (default), forces the new line to be a paragraph separator", so each row is a new paragraph. The style stays in effect until the next `appendParagraphStyle`, so all these paragraphs share the same stops.

## On the Java side

- **Every method `throws NotesException`.** The `RichTextParagraphStyle` and each `RichTextTab` you get from `getTabs()` need `recycle()` (see [recycle in Java](/domino-news/en/posts/java-recycle-memory/)).
- **Character formatting is a different class.** Bold, size and color come from `RichTextStyle`; see [the Java rich text formatting piece](/domino-news/en/posts/java-richtext-style/). The `rtpstyles` parameter of `appendTable` also takes `RichTextParagraphStyle` objects, one per column; see [the Java table piece](/domino-news/en/posts/java-richtext-table/).
- **If the document is open in edit mode in the Notes client**, the screen won't update; the docs say to close and reopen the document.

## What about LotusScript and SSJS?

- **LotusScript**: `NotesRichTextParagraphStyle` / `NotesRichTextTab`, with properties assigned directly (`rtps.LeftMargin = RULER_ONE_INCH * 0.75` works as written). See [the LotusScript piece](/domino-news/en/posts/notes-rich-text-paragraph-style/).
- **SSJS**: `session.createRichTextParagraphStyle()`, with the same getter/setter names as Java.
- **On the Java side, remember**: cast fractional twips to `int`, pair stops with `addTab`, cast `getTabs()` elements, and recycle.
