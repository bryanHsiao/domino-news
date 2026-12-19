---
title: "Styling rich text in Java: getBold returns an int constant, not a boolean, and the style and colorObject need recycle"
description: "Applying formatting to rich text in back-end Domino Java (an agent, a servlet, a managed bean): RichTextStyle for bold / size / color, ColorObject for color. This covers the Java-side concerns: createRichTextStyle and setBold throw NotesException; getBold() returns an int you compare against RichTextStyle.YES / NO / STYLE_NO_CHANGE, not a boolean; the style and colorObject are back-end objects you recycle; plus the cross-language facts — a fresh style has every attribute at STYLE_NO_CHANGE, appendStyle is a going-forward mode, and color is a 0–240 palette index, not RGB."
pubDate: 2026-12-19T07:30:00+08:00
lang: en
tags:
  - "Java"
slug: java-richtext-style
sources:
  - title: "RichTextStyle class (Java) (Represents rich-text attributes; all properties STYLE_NO_CHANGE at creation; includes recycle) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTSTYLE_CLASS_JAVA.html"
  - title: "Bold (RichTextStyle - Java) (public int getBold() / setBold(int value); constants YES / NO / STYLE_NO_CHANGE / MAYBE; throws NotesException) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_BOLD_PROPERTY_JAVA.html"
  - title: "ColorObject class (Java) (Represents a color; setRGB / setHSL map to the nearest Domino palette color; new with Release 6.5) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESCOLOROBJECT_CLASS_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextStyle"
  - "ColorObject"
apiLang: "java"
cover: "/covers/java-richtext-style.webp"
coverStyle: "art-deco"
---

You're writing back-end Java in Domino and assembling a span of styled rich text: a bold heading, a color, a larger size. `RichTextStyle` handles the formatting, `ColorObject` handles color. These classes are shared across the three languages, and the "appendStyle is a mode, not a selection" and "color is a palette, not RGB" points are covered in [the SSJS piece](/domino-news/en/posts/ssjs-richtext-style/). This one focuses on **what's different on the Java side**: every call `throws NotesException`, `getBold()` returns an `int` (not a boolean), and the style and colorObject are back-end objects you recycle.

---

## TL;DR

- **Obtain them.** [`createRichTextStyle`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTSTYLE_CLASS_JAVA.html) is on `Session`, signature `public RichTextStyle createRichTextStyle() throws NotesException`; a color object is `session.createColorObject()`. Both `throws NotesException`.
- **Trap ①: `getBold` / `setBold` are `int`, not boolean.** The [Bold property](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_BOLD_PROPERTY_JAVA.html) is `public int getBold()` / `public void setBold(int value)`, legal values `RichTextStyle.YES` (-1), `RichTextStyle.NO` (0), `RichTextStyle.STYLE_NO_CHANGE` (255). Compare the read-back against a constant; `if (style.getBold())` won't even compile.
- **Trap ②: a fresh style has every attribute at `STYLE_NO_CHANGE`.** Official: "At creation, all the RichTextStyle properties are STYLE_NO_CHANGE." Set only what you want to change; `appendStyle` is a going-forward mode, not something applied to a selected span.
- **Trap ③: color is a 0–240 Domino palette index, not RGB.** [`ColorObject`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESCOLOROBJECT_CLASS_JAVA.html)'s `setRGB(red, green, blue)` (each 0–255) returns the **nearest-matching** color number, not true color. The color attribute is called `Color` in SSJS / Java (LotusScript's is `NotesColor`).
- **Java-specific: recycle.** `style` and `colorObject` are back-end objects; release them when done, and don't pile them up in a long loop.

---

## Obtaining: both throw NotesException

`RichTextStyle` is built from the `Session`, not grown from the item; so is `ColorObject`. The Java-side difference: these create methods, and every setter / getter after them, are declared `throws NotesException`, so you wrap in try or propagate.

```java
RichTextStyle style = session.createRichTextStyle();   // throws NotesException
style.setBold(RichTextStyle.YES);
style.setFontSize(14);

RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");
rt.appendStyle(style);          // applies from here on
rt.appendText("this is bold 14pt");
```

`appendStyle` is the same **going-forward mode** as in the other languages: it sets the style of the text you `appendText` next, not of some existing span. To restyle existing text, use `RichTextRange.setStyle` (see [the Java navigator / range piece](/domino-news/en/posts/java-richtext-navigator/)).

## The trap: getBold returns an int, compared against constants

This is the easiest thing to get wrong on the Java side. `Bold`'s Java signature is `public int getBold()` / `public void setBold(int value)` — **both the return and the parameter are `int`**, not boolean. The legal values are constants:

| Constant | Value | Meaning |
|---|---|---|
| `RichTextStyle.YES` | -1 | bold |
| `RichTextStyle.NO` | 0 | non-bold |
| `RichTextStyle.STYLE_NO_CHANGE` | 255 | leave as is (default) |

So you set with `style.setBold(RichTextStyle.YES)`, not `setBold(true)` — in Java `true` is the wrong type and won't compile. And you read with `if (style.getBold() == RichTextStyle.YES)`, not `if (style.getBold())` — which also won't compile, because `int` isn't `boolean`.

That int tri-state ties straight into trap ②: a freshly built style starts with every attribute at `STYLE_NO_CHANGE` (official: "At creation, all the RichTextStyle properties are STYLE_NO_CHANGE."). So set only the attributes you want to change; the rest stay at "don't change." `Italic` / `Underline` / `StrikeThrough` are the same group as `Bold`; `Effects` (superscript 1 / subscript 2 / shadow 3 / emboss 4 / extrude 5 / none 0) and `FontSize` (1–250) are separate int attributes.

## The trap: color is a palette index, via ColorObject

Domino rich text color is a fixed palette (0–240). `RichTextStyle`'s color attribute is `Color` in Java (not LotusScript's `NotesColor`), taking the 0–240 index. Common colors have named constants like `RichTextStyle.COLOR_RED`. To go from RGB, use `ColorObject`:

```java
ColorObject color = session.createColorObject();
int idx = color.setRGB(220, 20, 60);   // each 0–255; returns the nearest Domino color number
style.setColor(idx);
color.recycle();
```

`setRGB` returns the **closest** number in the palette, not the exact RGB — rich text color is quantized. `setHSL` (each 0–240) is the same idea.

## recycle: the Java back-end's homework

On the SSJS side the runtime manages object lifetimes; back-end Java does it itself. `style` and `colorObject` are `lotus.domino` objects; the `RichTextStyle` class page lists `recycle` in its method list, while the `ColorObject` page lists only `setHSL` / `setRGB` and inherits its `recycle` from the common `Base` supertype. It doesn't matter for a single application, but in a loop that scans many documents and builds a style / colorObject each time, not recycling lets an agent's C-side handles climb. Hoist a reusable style outside the loop; a colorObject can be recycled once it's returned the color number you wanted (you keep the returned `int`, not the object).

## A complete example

```java
Document doc = database.getDocumentByUNID(unid);
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");

ColorObject color = session.createColorObject();
int red = color.setRGB(200, 0, 0);
color.recycle();                          // got the number, release the object

RichTextStyle head = session.createRichTextStyle();
head.setBold(RichTextStyle.YES);          // a constant, not true
head.setFontSize(16);
head.setColor(red);
rt.appendStyle(head);
rt.appendText("Quarterly Report");
rt.addNewLine(1);

RichTextStyle body = session.createRichTextStyle();
body.setBold(RichTextStyle.NO);           // explicitly switch back; nothing "reverts"
body.setFontSize(10);
rt.appendStyle(body);
rt.appendText("Here is this quarter's summary…");

doc.save();                               // back-end mutation needs the save
head.recycle(); body.recycle();
```

The switch back to body text needs an explicit `setBold(RichTextStyle.NO)`: because `appendStyle` is a going-forward mode, the heading's bold carries on and won't revert on its own.

## What about SSJS and LotusScript?

- **SSJS / XPages**: method names match Java (camelCase), `setBold` takes the same int constants, color is the same palette; the difference is no manual recycle and no `NotesException` to handle. See [the SSJS piece](/domino-news/en/posts/ssjs-richtext-style/).
- **LotusScript**: the property names are `NotesColor`, `NotesFont`, `Strikethrough` (vs Java / SSJS's `Color`, `Font`, `StrikeThrough`). `Bold` accepts a Boolean or a constant; True's underlying value is -1, False is 0.
- **What's extra on the Java side**: every call `throws NotesException`, `getBold()` returns an `int` to compare against constants, and the `style` / `colorObject` recycle.
