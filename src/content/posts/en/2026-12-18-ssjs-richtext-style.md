---
title: "Styling rich text in SSJS: setBold takes a constant, not true, and color is a 240-entry palette, not RGB"
description: "Applying formatting to rich text from XPages back-end SSJS (bold, font size, color) goes through the RichTextStyle class, with ColorObject for color. This covers the traps: setBold takes the int constant RichTextStyle.YES / NO, not a boolean true; a freshly created style has every attribute set to STYLE_NO_CHANGE, so appendStyle only touches what you explicitly set and is a going-forward 'mode', not a selection; rich text color is a 0–240 Domino palette index, not RGB, so from an RGB value you go through ColorObject.setRGB which snaps to the nearest palette color; and the SSJS property names are Color / Font / StrikeThrough, different from LotusScript's NotesColor / NotesFont."
pubDate: 2026-12-18T07:30:00+08:00
lang: en
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-richtext-style
sources:
  - title: "NotesRichTextStyle (JavaScript) (Represents rich-text attributes; obtained via createRichTextStyle; properties default to STYLE_NO_CHANGE, reflected by IsDefault) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextStyle.html"
  - title: "Bold property (RichTextStyle - JavaScript) (getBold():int / setBold(value:int); constants YES / NO / STYLE_NO_CHANGE / MAYBE) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextStyle_Bold.html"
  - title: "NotesColorObject (JavaScript) (obtained via createColorObject; setRGB maps to the nearest Domino palette color; colors numbered 0 through 240) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ColorObject.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextStyle"
  - "ColorObject"
apiLang: "ssjs"
cover: "/covers/ssjs-richtext-style.webp"
coverStyle: "embroidery"
---

You're assembling a span of rich text from XPages back-end SSJS and you want a few words bold, a different size, a red color. You find `appendStyle` on `NotesRichTextItem`, figure it takes a "style object," so you build a `RichTextStyle`, call `style.setBold(true)` — and then `true` doesn't take, or no color you set matches the red you wanted.

It isn't you. Rich text's styling model is very unlike CSS: bold is a tri-state constant, color is a 240-cell palette, and `appendStyle` is an "apply from here on" mode, not something that styles an existing span. This piece pins down where `RichTextStyle` and its partner `ColorObject` bite on the SSJS side.

---

## TL;DR

- **Obtain them.** [`RichTextStyle`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextStyle.html) is officially "Represents rich-text attributes." and is built with `session.createRichTextStyle()`; a color object with `session.createColorObject()`.
- **Trap ①: `setBold` takes an int constant, not a boolean.** The [Bold property](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextStyle_Bold.html) signature is `setBold(value:int)`, and the legal values are `RichTextStyle.YES` (bold), `RichTextStyle.NO` (not bold), `RichTextStyle.STYLE_NO_CHANGE` (leave as is). `setBold(true)` is not the documented usage.
- **Trap ②: a fresh style has every attribute at `STYLE_NO_CHANGE`.** The `Bold`, `Color`, and `FontSize` property pages each list `RichTextStyle.STYLE_NO_CHANGE` "to maintain the previous state" as a legal value, and the read-only `IsDefault` property reflects that initial state. So `appendStyle` only touches the ones you explicitly set; the rest stay "don't change" — it's a going-forward **mode**, not something applied to a selected span of text.
- **Trap ③: color is a 0–240 Domino palette index, not RGB.** [`ColorObject`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ColorObject.html) says "Domino defines colors numbered 0 through 240." To set a color from RGB you call `setRGB(red, green, blue)` (each 0–255), which returns the **nearest-matching** Domino color number — not true color; it snaps to the closest palette entry.
- **SSJS property names differ from LotusScript**: SSJS / Java use `Color`, `Font`, `StrikeThrough`; LotusScript uses `NotesColor`, `NotesFont`, `Strikethrough`. Use the SSJS names.
- **It's back-end mutation.** As with [appending rich text in XPages](/domino-news/en/posts/ssjs-richtextitem/), nothing lands until the parent `NotesDocument`'s `save()`.

---

## Obtaining and applying: appendStyle is a "mode"

`RichTextStyle` isn't grown from the item, it's built from the session; once built, the rich text item's `appendStyle` "switches it on," and text you `appendText` after that carries the style:

```javascript
var rt:NotesRichTextItem = doc.getFirstItem("Body");
var style:NotesRichTextStyle = session.createRichTextStyle();
style.setBold(RichTextStyle.YES);
style.setFontSize(14);

rt.appendStyle(style);      // applies from here on
rt.appendText("this is bold 14pt");
```

The order is the point: `appendStyle` doesn't "apply a style to an existing span of text," it **sets the style of the text you append next**. It behaves like a switch state, not a selection operation. To style a span, `appendStyle` then `appendText`; to restyle existing text, that's `RichTextRange.setStyle`'s job (see [the navigator / range piece](/domino-news/en/posts/ssjs-richtext-navigator/)).

## The trap: setBold takes a constant, and attributes are tri-state

This is the most counter-intuitive bit. You'd naturally write `style.setBold(true)`, but the official `Bold` is `setBold(value:int)`, and the legal values are three (strictly four) constants:

| Constant | Meaning |
|---|---|
| `RichTextStyle.YES` | make it bold |
| `RichTextStyle.NO` | make it non-bold |
| `RichTextStyle.STYLE_NO_CHANGE` | leave as is (default) |

Why not plain true / false? Because rich text styling is **tri-state**, not on/off: besides "bold" and "not bold," there's a third "don't touch it." That ties straight into trap ②: a freshly built style starts with every attribute at `STYLE_NO_CHANGE` — the `Bold`, `Color`, and `FontSize` property pages each list it as the "maintain the previous state" value.

Which gives a practical rule: **set only the attributes you want to change.** To make text bold and leave the rest (size, color, italic) alone, just `setBold(RichTextStyle.YES)` and touch nothing else; they stay at `STYLE_NO_CHANGE` and don't interfere. This is the opposite of CSS, where unset properties fall back to a default: here an unset attribute means "leave the current state."

`Italic`, `Underline`, and `StrikeThrough` are the same switch-type attributes as `Bold`; `Effects` (superscript / subscript / shadow…) and `FontSize` (1–250) are separate int attributes, also defaulting to `STYLE_NO_CHANGE`.

## The trap: color is a palette index, not RGB

To make text red you might look for `setColor` and expect to pass a `#FF0000`. Rich text doesn't work that way. Domino rich text color is a **fixed palette**: official, "Domino defines colors numbered 0 through 240." — 241 predefined color numbers, 0 through 240. `RichTextStyle`'s color attribute is called `Color` in SSJS (not LotusScript's `NotesColor`), and it takes that 0–240 index.

Common colors have named constants like `RichTextStyle.COLOR_BLACK`, `COLOR_RED`, and so on, usable directly. But if you have an RGB value, you convert it through `ColorObject`:

```javascript
var color:NotesColorObject = session.createColorObject();
var idx = color.setRGB(220, 20, 60);   // each 0–255; returns the nearest Domino color number
style.setColor(idx);
```

`setRGB(red, green, blue)` takes three 0–255 parameters, but it returns the **nearest-matching** number in the 241-color palette — not the exact RGB you gave. So rich text color is inherently quantized and limited; expecting arbitrary true color like CSS won't line up. (There's also `setHSL(hue, saturation, luminance)`, each 0–240, which likewise returns the closest color number.)

## A complete example

A heading in bold, red, 16pt:

```javascript
var doc:NotesDocument = database.getDocumentByUNID(unid);
var rt:NotesRichTextItem = doc.getFirstItem("Body");

var color:NotesColorObject = session.createColorObject();
var red = color.setRGB(200, 0, 0);        // maps to the nearest Domino red

var head:NotesRichTextStyle = session.createRichTextStyle();
head.setBold(RichTextStyle.YES);          // a constant, not true
head.setFontSize(16);
head.setColor(red);

rt.appendStyle(head);
rt.appendText("Quarterly Report");
rt.addNewLine(1);

// switch back to body text: explicitly reset the attributes that would carry over
var body:NotesRichTextStyle = session.createRichTextStyle();
body.setBold(RichTextStyle.NO);
body.setFontSize(10);
body.setColor(RichTextStyle.COLOR_BLACK);
rt.appendStyle(body);
rt.appendText("Here is this quarter's summary…");

doc.save();   // back-end mutation needs the save
```

Note the switch back to body text: because `appendStyle` is a going-forward mode, the heading's bold / color carry on, so you explicitly reset them with a second style rather than expecting them to "revert."

## What about Java and LotusScript?

`RichTextStyle` / `ColorObject` are back-end classes, shared across the three languages:

- **Java**: method names match SSJS (camelCase), `setBold` takes the same int constants, color is the same palette; the difference is that back-end Java recycles its own objects and the methods `throws NotesException`. Covered in [the Java piece](/domino-news/en/posts/java-richtext-style/).
- **LotusScript**: the property names differ — `NotesColor`, `NotesFont`, `Strikethrough` (vs SSJS / Java's `Color`, `Font`, `StrikeThrough`). `Bold` in LotusScript accepts a Boolean or a constant; True's underlying value is -1, False is 0, and `STYLE_NO_CHANGE` is 255.
- **What to remember on the SSJS side**: `setBold` takes a constant not `true`, the property names are `Color` / `Font`, and color is a palette index — go through `ColorObject.setRGB` to snap an RGB value to the nearest one.
