---
title: "A Christmas Eve tree in LotusScript: centered rich text, a monospace font and random bulbs"
description: "A Christmas Eve agent that does nothing useful: it grows a lit-up Christmas tree inside a Notes document. A Formula warm-up draws an ASCII tree with @For and @Prompt, then LotusScript writes a coloured tree into rich text with NotesRichTextStyle, NotesRichTextParagraphStyle and NotesColorObject, with the bulbs landing somewhere different on every run."
pubDate: 2026-12-24T07:30:00+08:00
lang: en
slug: lotusscript-christmas-tree
tags:
  - "LotusScript"
  - "Formula"
  - "Tutorial"
sources:
  - title: "@Prompt (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_PROMPT.html"
  - title: "@For (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FOR_FUNCTION.html"
  - title: "@Repeat (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPEAT.html"
  - title: "SetRGB (NotesColorObject - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETRGB_METHOD_COLOR.html"
  - title: "AppendParagraphStyle (NotesRichTextItem - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_APPENDPARAGRAPHSTYLE_METHOD_1636_ABOUT.html"
  - title: "AppendStyle (NotesRichTextItem - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_APPENDSTYLE_METHOD.html"
  - title: "NotesFont (NotesRichTextStyle - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESFONT_PROPERTY.html"
  - title: "EditDocument (NotesUIWorkspace - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EDITDOCUMENT_METHOD.html"
relatedJava: ["RichTextStyle", "RichTextParagraphStyle", "ColorObject"]
relatedSsjs: ["RichTextStyle", "RichTextParagraphStyle", "ColorObject"]
cover: "/covers/lotusscript-christmas-tree.webp"
coverStyle: "ukiyo-e"
---

It's Christmas Eve and the real agents are all scheduled, so here's one that does nothing useful: it grows a Christmas tree inside a Notes document, hangs coloured bulbs on it, and puts the bulbs somewhere different every time it runs.

It's also an excuse to use a few rich text classes this site has covered: [`NotesRichTextStyle`](/domino-news/en/posts/notes-rich-text-style/) for character colour and font, [`NotesRichTextParagraphStyle`](/domino-news/en/posts/notes-rich-text-paragraph-style/) for paragraph alignment, and `NotesColorObject` to turn RGB into a Domino colour index. A plain ASCII tree in Formula comes first as a warm-up, then a coloured one in LotusScript.

---

## TL;DR

- The Formula version builds each row with `@For` and shows the tree with `@Prompt([Ok]; ...)`. Line breaks inside `@Prompt` need `@Char(13)`; the official page says `@NewLine` can't be used there.
- The LotusScript version writes the tree into rich text. The paragraph is set to `ALIGN_CENTER`, so every row centres itself and there's no need to work out leading spaces the way the ASCII version does.
- The font is `FONT_COURIER` (monospace), so leaves and bulbs are the same width and the outline stays straight.
- Colours go through `NotesColorObject.SetRGB`, which turns RGB into the closest Domino colour index, and that index is assigned to `NotesRichTextStyle.NotesColor`.
- Every colour change needs another `AppendStyle`; text appended afterwards uses that style until the next `AppendStyle`.
- Both programs were run in the Notes 12.0.2 client; screenshots are below. The Formula tree comes out lopsided, and the reason is explained there.

## Warm-up: a tree in a dialog box, in Formula

```text
h := 7;
tree := "";
@For(i := 1; i <= h; i := i + 1;
  tree := tree + @Repeat(" "; h - i) + @Repeat("*"; 2 * i - 1) + @Char(13)
);
tree := tree + @Repeat(" "; h - 1) + "|";
@Prompt([Ok]; "Merry Christmas"; tree)
```

Row i gets `h - i` leading spaces and `2i - 1` stars, the usual ASCII-triangle formula. `@For` is covered in the [`@For` piece](/domino-news/en/posts/formula-for-loop/), and `@Repeat` just repeats a string n times.

There's one small trap with line breaks. `@NewLine` is the obvious choice, but the [`@Prompt`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_PROMPT.html) page is explicit:

> @NewLine cannot be used in prompt. Use @Char(13) to insert a carriage return.

The same paragraph caps the displayed text at 255 characters, so don't grow the tree too tall. Seven rows plus a trunk is about 80 characters. The other `@Prompt` styles are covered in the [`@Prompt` piece](/domino-news/en/posts/formula-prompt-picklist/).

Here's what it looks like in Notes 12.0.2:

![A Notes 12.0.2 @Prompt dialog titled Merry Christmas, showing an ASCII Christmas tree made of asterisks with a ragged left edge and the trunk off to the left](/domino-news/post-images/xmas-tree-formula-prompt.png)

It's a tree, but not a pretty one: the left edge is ragged and the trunk isn't under the middle of the tree. The dialog uses a proportional font where a space is narrower than `*`, and the "pad with h - i spaces" approach only works if every character has the same width. `@Prompt` has no parameter for the font, so this is about as far as the Formula version goes. A tidy tree needs somewhere you can control font and alignment, which means rich text.

## Main course: the tree in rich text, in LotusScript

This agent creates a Memo, writes the tree into `Body`, saves it and opens it. Set the trigger to Action menu selection and the target to None.

```lotusscript
Option Public
Option Declare

Sub Initialize
	Const HEIGHT = 9                      ' number of rows
	Dim session As New NotesSession
	Dim ws As New NotesUIWorkspace
	Dim db As NotesDatabase
	Dim doc As NotesDocument
	Dim body As NotesRichTextItem
	Dim style As NotesRichTextStyle
	Dim para As NotesRichTextParagraphStyle
	Dim c As NotesColorObject
	Dim leaf As Integer, trunk As Integer, star As Integer
	Dim bulbs(3) As Integer
	Dim i As Integer, j As Integer

	' 1. Pick colours as RGB; SetRGB returns the closest Domino colour index
	Set c = session.CreateColorObject
	leaf = c.SetRGB(0, 128, 0)
	trunk = c.SetRGB(128, 64, 0)
	star = c.SetRGB(255, 200, 0)
	bulbs(0) = c.SetRGB(255, 0, 0)
	bulbs(1) = c.SetRGB(255, 200, 0)
	bulbs(2) = c.SetRGB(0, 128, 255)
	bulbs(3) = c.SetRGB(255, 0, 255)

	Set db = session.CurrentDatabase
	Set doc = db.CreateDocument
	doc.Form = "Memo"
	doc.Subject = "Merry Christmas from LotusScript"
	Set body = doc.CreateRichTextItem("Body")

	' 2. Centre the paragraphs: each row centres itself, no leading spaces needed
	Set para = session.CreateRichTextParagraphStyle
	para.Alignment = ALIGN_CENTER
	Call body.AppendParagraphStyle(para)

	' 3. Monospace font, so leaves and bulbs are the same width
	Set style = session.CreateRichTextStyle
	style.NotesFont = FONT_COURIER
	style.FontSize = 16
	style.Bold = True

	style.NotesColor = star
	Call body.AppendStyle(style)
	Call body.AppendText("*")
	Call body.AddNewLine(1)

	' 4. Grow it row by row; about one cell in five gets a coloured bulb
	Randomize
	For i = 1 To HEIGHT
		For j = 1 To 2 * i - 1
			If Rnd < 0.2 Then
				style.NotesColor = bulbs(Int(Rnd * 4))
				Call body.AppendStyle(style)
				Call body.AppendText("o")
			Else
				style.NotesColor = leaf
				Call body.AppendStyle(style)
				Call body.AppendText("^")
			End If
		Next
		Call body.AddNewLine(1)
	Next

	style.NotesColor = trunk
	Call body.AppendStyle(style)
	For i = 1 To 2
		Call body.AppendText("###")
		Call body.AddNewLine(1)
	Next

	style.NotesColor = bulbs(0)
	style.FontSize = 12
	Call body.AppendStyle(style)
	Call body.AppendText("Merry Christmas")

	Call doc.Save(True, False)
	Call ws.EditDocument(False, doc)      ' open the saved document in read mode
End Sub
```

One run in Notes 12.0.2:

![A memo opened in read mode in Notes 12.0.2, subject Merry Christmas from LotusScript, with a centred coloured Christmas tree in the Body: a gold star, green ^ leaves, red, gold, blue and magenta o bulbs, a brown ### trunk, and Merry Christmas in red underneath](/domino-news/post-images/xmas-tree-richtext.png)

Every row sits on the centre line and the bulbs are scattered at random. Run it again and they move and change colour.

### Centring instead of padding

The fiddly part of the ASCII version is the padding: how many spaces row i needs for the tree to line up. Rich text skips that. At the start, [`AppendParagraphStyle`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_APPENDPARAGRAPHSTYLE_METHOD_1636_ABOUT.html) inserts a paragraph style with `Alignment = ALIGN_CENTER`; in the docs' words, "Text following the paragraph style is rendered using that paragraph style's attributes". Each row ends with `AddNewLine(1)`, whose `forceParagraph` defaults to True, so every row is its own paragraph. The docs don't say outright that later paragraphs keep the centring, but in the test run every row was centred.

Centring only handles horizontal position, not character width. With a proportional font, `^` and `o` differ in width and each row's width would drift with the number of bulbs in it. So `NotesFont` is `FONT_COURIER`. The official page lists only three predefined fonts, `FONT_COURIER`, `FONT_HELV` and `FONT_ROMAN`; anything else comes from `GetNotesFont`.

### Colour: SetRGB gives you the closest index

`NotesRichTextStyle.NotesColor` takes a Domino colour index (0–240), not RGB. To use your own green and gold, go through `NotesColorObject`: the return value of [`SetRGB`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETRGB_METHOD_COLOR.html) is the "Closest Domino color to the RGB value". What you see on screen is the nearest palette entry, not necessarily the exact RGB you passed. One `NotesColorObject` can be reused; just keep each return value.

### Every colour change needs another AppendStyle

The `AppendStyle` page says:

> Text following the style is rendered using that style's attributes until another style is appended.

So after changing `style.NotesColor`, call `AppendStyle(style)` again or the new colour won't take effect. The example appends a style for every cell, which is the plainest way to write it. To save a little, remember the previous cell's colour and skip the append when it's unchanged.

`Randomize` plus `Rnd` decides whether each cell is a leaf or a bulb: `Rnd < 0.2` puts a bulb on roughly one cell in five, and `Int(Rnd * 4)` picks one of four colours. That's why the bulbs move and change colour on every run.

## Before you run it

- **Save first, then open.** The pages for `AppendText`, `AppendStyle` and the other append methods all note that rich text changes made to a document that's open in edit mode don't show on screen right away: "You must close and reopen the document to see changes". That's why the agent builds the document in the back end, calls `Save`, and only then opens it with [`EditDocument`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EDITDOCUMENT_METHOD.html), passing `False` as the first argument for read mode.
- **In a mail file it lands in Drafts.** The form is `Memo` and nothing is sent, so it sits in Drafts. Delete it when you're done.
- **To send it to a colleague,** add two lines before `doc.Save`: `doc.SendTo = "colleague's name"` and `Call doc.Send(False)`, and you have a Notes Christmas card.

## What about Java and SSJS?

| LotusScript | Java | SSJS |
|---|---|---|
| `NotesRichTextStyle` | `RichTextStyle` | `NotesRichTextStyle` |
| `NotesRichTextParagraphStyle` | `RichTextParagraphStyle` | `NotesRichTextParagraphStyle` |
| `NotesColorObject` | `ColorObject` | `NotesColorObject` |

For Java, see the [Java RichTextStyle piece](/domino-news/en/posts/java-richtext-style/); for SSJS, the [SSJS RichTextStyle piece](/domino-news/en/posts/ssjs-richtext-style/). `NotesUIWorkspace` is a client UI class, so back-end Java and SSJS code has no "save and open it" equivalent; open the document from the UI instead.

Merry Christmas.
