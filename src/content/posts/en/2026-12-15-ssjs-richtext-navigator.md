---
title: "Rich text in SSJS: the navigator's get* methods can't reach a text paragraph — that's the range's job"
description: "You're reading a rich text item in XPages back-end code: pull out the embedded tables one by one, or replace a string throughout the body. Two classes do this — RichTextNavigator (a cursor that moves inside the item) and RichTextRange (a selected span). This covers the SSJS-side traps: the navigator's find* methods return a boolean and get* return an element, and both move the current position; but getNextElement only takes object-type elements (table / section / doclink / attachment / OLE) — pass TEXTPARAGRAPH, a text run, or a table cell and it throws, because those must go through RichTextRange. And findandReplace: the spelling is lowercase 'and', the return is an int (replacement count, not a success flag), and the docs state the range is reset after the call."
pubDate: 2026-12-15T07:30:00+08:00
lang: en
slug: ssjs-richtext-navigator
tags:
  - "XPages"
  - "SSJS"
sources:
  - title: "NotesRichTextNavigator (JavaScript) (obtained via createNavigator; find* return boolean and move the cursor; get* return the element) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextNavigator.html"
  - title: "getNextElement (RichTextNavigator - JavaScript) (get* only yield object-type elements; TABLECELL/TEXTPARAGRAPH/TEXTRUN throw; use RichTextRange) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextNavigator_getNextElement.html"
  - title: "findandReplace (RichTextRange - JavaScript) (returns int = number of replacements; range is reset after the call) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextRange_findandReplace.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextNavigator"
  - "RichTextRange"
apiLang: "ssjs"
cover: "/covers/ssjs-richtext-navigator.webp"
coverStyle: "minimalist-mono"
---

You've got a document's rich text item in XPages back-end code and you want to work inside it: pull the embedded tables out one at a time, or replace a string throughout the body. You scan `NotesRichTextItem`'s member list — `appendText`, `embedObject`, `getUnformattedText` are all there, but those **append to the item or read the whole thing out**. To "locate an element inside the item, select a span, and change only that span," you need two other classes: `RichTextNavigator` and `RichTextRange`.

The two names make it sound like two ways of doing the same thing. They aren't. **The navigator is a moving cursor** — it advances through the rich text and reports which element it's parked on; **the range is a selected span** — it has a start and an end, and you replace / restyle / delete that span. The navigator finds positions, the range changes content, and you use them together.

This covers the parts that actually bite on the SSJS side: how the cursor moves, a hard limit where the `get` family can't reach a text paragraph, and `findandReplace`'s spelling, return value, and the "range goes stale afterwards" gotcha.

---

## TL;DR

- **Obtain them from the item.** [`RichTextNavigator`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextNavigator.html)'s official Access note says "use the createNavigator method in RichTextItem or the Navigator property in RichTextRange"; `RichTextRange` says "use the createRange method in RichTextItem." So `rt.createNavigator()` and `rt.createRange()`.
- **Cursor model.** The navigator keeps a current position. `findFirstElement(type)` returns a `boolean`: "true if the element exists and the current position is reset." Found means the cursor moves there; not found returns `false` and leaves it. `findNextElement` returns `false` unless a `findFirstElement` came first.
- **Trap ①: the `get` family can't reach text.** [`getNextElement`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextNavigator_getNextElement.html) only accepts the **object-type** elements `TABLE` (1), `DOCLINK` (5), `SECTION` (6), `FILEATTACHMENT` (8), `OLE` (9); pass `TABLECELL` (7), `TEXTPARAGRAPH` (4), or `TEXTRUN` (3) and it **throws** — the docs say to "Access these elements through NotesRichTextRange." Text goes through the range.
- **Trap ②: the method is `findandReplace`, lowercase 'and'.** Not `findAndReplace` (that URL is a 404). And it returns an `int` — [the docs](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextRange_findandReplace.html) call it "The number of replacements made," a **count**, not a success/failure flag. It replaces the next occurrence by default; add `RT_REPL_ALL` for all.
- **Trap ③: the range is reset after `findandReplace`.** The docs state plainly "The range is reset after a findAndReplace operation" — you can't replace a string and then keep using the same range for something else; re-`setBegin` / `setEnd` first. This bites hardest inside a loop.
- **It's all back-end mutation.** As with [appending rich text in XPages](/domino-news/en/posts/ssjs-richtextitem/), the change isn't persisted until the parent `NotesDocument`'s `save()`, and you need to be clear about who owns the save (see [the back-end NotesDocument piece](/domino-news/en/posts/ssjs-backend-document/)).

---

## Obtaining them: createNavigator and createRange

Both grow out of the rich text item in your hand. Get the back-end item first (from the back-end doc's `getFirstItem`, or the data source's `getDocument().getFirstItem`), then:

```javascript
var rt:NotesRichTextItem = doc.getFirstItem("Body");
var nav:NotesRichTextNavigator = rt.createNavigator();
var range:NotesRichTextRange   = rt.createRange();
```

`RichTextNavigator`'s one-line official definition is "Represents a means of navigation in a rich text item," and `RichTextRange` is "Represents a range of elements in a rich text item." A freshly created range covers the whole item from beginning to end and its `Type` is 0 (no type), not yet pointed at any specific element.

## The navigator's cursor model: find returns a boolean, get returns an element, both move the position

The thing people misread about the navigator: it isn't a list you `for`-loop over, it's **a cursor**. At its core is a "current position," and every operation revolves around it.

Two groups of verbs:

- **`find*`** — **search** the item for an element of some type. Returns a `boolean`. Found moves the cursor there ("true if the element exists and the current position is reset"); not found returns `false` and the cursor stays put.
- **`get*`** — **retrieve** the element object at/near the cursor. Returns that element (or `null`). `get` **also moves the cursor** to the element it retrieved.

So the idiom is find-as-loop-condition, get-as-value — or `findFirst` + `findNext`:

```javascript
// count the tables in a rich text item
var nav:NotesRichTextNavigator = rt.createNavigator();
var count = 0;
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {   // value 1
    count = 1;
    while (nav.findNextElement()) {   // type omitted = reuse the last type given
        count++;
    }
}
```

Two details not to miss. When `findNextElement()`'s `type` is omitted, the docs say it "Defaults to the type last specified by a find method" — it reuses the type from `findFirstElement`, so you don't pass it again above. And `findNextElement` **needs a `findFirstElement` (or `findNthElement`) first** — otherwise it "returns false if a current position does not exist." Call `findNext` without locating first and it returns `false` forever.

To hold a position while still advancing, use `clone()`: it "Creates another RichTextNavigator object with the same position as the current one" — a second cursor frozen in place, one to keep running, one to keep as a bookmark.

## The signature trap: get can't reach a text paragraph — that's the range's job

This is the easiest one to hit, and the compiler won't stop you — it blows up at run time.

`getNextElement`'s type parameter **doesn't accept the text types**. The docs list what it can return as `EmbeddedObject`, `RichTextDocLink`, `RichTextSection`, `RichTextTable`, the **object-type** elements `TABLE` (1), `DOCLINK` (5), `SECTION` (6), `FILEATTACHMENT` (8), `OLE` (9). Pass `RTELEM_TYPE_TEXTPARAGRAPH` (4), `RTELEM_TYPE_TEXTRUN` (3), or `RTELEM_TYPE_TABLECELL` (7) to grab a span of text and it doesn't return `null` — it **throws**. The official instruction for those three is one line: "Access these elements through NotesRichTextRange."

In other words, the navigator's `get` only hands you whole objects (tables, sections, attachments…); **the text itself is read/changed through a range**. That line draws the division of labour cleanly:

- Want "a table object" or "a collapsible section" → `nav.getNextElement(type)`.
- Want to read/change "a span of text" → `rt.createRange()`, use the navigator to delimit start and end, then operate on the range.

The `find*` family's type list is wider than `get*`'s (all eight types, including TEXTPARAGRAPH / TEXTRUN), so you **can** `findFirstElement(RTELEM_TYPE_TEXTPARAGRAPH)` to locate a paragraph — but once located, retrieving/modifying that text still hands off to the range. Find can walk to it, get can't take it out: that's the distinction here.

## Changing things with the range: findandReplace returns a count, and the range goes stale

The most common need — replace a string in the body — uses `RichTextRange.findandReplace`. Three points at once:

**Spelling.** It's `findandReplace`, lowercase 'and'. Not the LotusScript `FindAndReplace`. Type the camel-case `findAndReplace` in SSJS and you won't find the method (even the doc URL for that spelling 404s).

**Return value.** The signature is `findandReplace(target:string, replacement:string, options:long) : int`, and the `int` is "The number of replacements made," a **count**. Don't treat it as a boolean success test; 0 means nothing matched, 3 means three spots changed.

**Default replaces one; flags control the rest.** Per the docs it "Replaces the next occurrence" by default. For all occurrences add `RichTextItem.RT_REPL_ALL`. Other flags: `RT_FIND_CASEINSENSITIVE`, `RT_FIND_PITCHINSENSITIVE`, `RT_FIND_ACCENTINSENSITIVE`, `RT_REPL_PRESERVECASE`. Combine them with addition or OR.

```javascript
var range:NotesRichTextRange = rt.createRange();
// replace all, case-insensitive
var n = range.findandReplace("draft", "final",
            RichTextItem.RT_REPL_ALL + RichTextItem.RT_FIND_CASEINSENSITIVE);
print("replaced " + n);
doc.save();   // same rule: nothing lands without save
```

**Then the cut: the range is dead after the call.** The docs are blunt — "The range is reset after a findAndReplace operation." You can't replace a string and then keep using the **same range** to restyle or replace again; it's been reset, and its start/end are no longer the span you set. To continue, `createRange()` again or `setBegin` / `setEnd` a fresh span. Loops are where this bites: the next iteration still treats last iteration's range as a live state, and it won't be.

(For the record, `findandReplace` has one more navigation note: it "finds an element of type RTELEM_TYPE_TEXTRUN," and after replacing, "The current position becomes the first character of the search string within the element": it locates the text run and parks the cursor at the first character of the search string, not the start of the element.)

## A complete example

Putting it together: count all the tables in a document's body, then replace every "draft" in the text with "final."

```javascript
var doc:NotesDocument = database.getDocumentByUNID(unid);
var rt:NotesRichTextItem = doc.getFirstItem("Body");
if (rt != null && rt.getType() == 1) {   // 1 = RICHTEXT
    // 1) count tables with the navigator (object-type → get family is fine)
    var nav:NotesRichTextNavigator = rt.createNavigator();
    var tables = 0;
    if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
        tables = 1;
        while (nav.findNextElement()) { tables++; }
    }

    // 2) replace text with the range (text → always the range)
    var range:NotesRichTextRange = rt.createRange();
    var replaced = range.findandReplace("draft", "final", RichTextItem.RT_REPL_ALL);

    doc.save();   // back-end mutation needs the parent doc's save
    print("tables " + tables + ", replaced " + replaced);
}
```

Note where each class is used: tables are object-type, so the navigator's `findFirst` / `findNext` count them cleanly; text replacement hands the whole span to the range. Drop a `getNextElement(RichTextItem.RTELEM_TYPE_TEXTPARAGRAPH)` in there to "also read the paragraph text" and that line throws — don't mix them.

## What about LotusScript and Java?

The same `RichTextNavigator` / `RichTextRange` (both back-end classes, shared across the three languages):

- **LotusScript**: `NotesRichTextNavigator` / `NotesRichTextRange`, PascalCase methods `FindFirstElement` / `FindAndReplace` (note the capital A — different from SSJS's `findandReplace`). The LotusScript page for `FindAndReplace` carries a stronger claim: afterwards "all navigation markers in the RTitem, including ranges, are invalidated" — broader than the SSJS page's "the range is reset," so follow the LS page when writing LotusScript.
- **Java**: the same `RichTextNavigator` / `RichTextRange`, camelCase, with recycle. The cursor model and the get-family type limit are identical.
- **SSJS-specific** isn't the API (the methods are shared) — it's the method-name casing (`findandReplace`), how you spell the constants in SSJS (`RichTextItem.RTELEM_TYPE_*`, or just the integer value), and who calls `save` afterwards — which is a thing the XPages data source and the back-end doc have to agree on, not a concern of these two classes.
