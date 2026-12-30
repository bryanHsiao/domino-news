---
title: "Saving DXL to a file and importing it elsewhere: write UTF-8, and mind the replica ID (tested on Notes 12.0.2 and 14.5.1)"
description: "Exporting documents to a DXL file and importing them into another database is a common way to move data. This piece tests two preconditions on Windows with Notes 12.0.2 FP5 (Traditional Chinese) and 14.5.1 FP2: write the file with Print # and no Charset, and Chinese and Korean text come back corrupted, while NotesStream with UTF-8 or Open with Charset works; and REPLACE_ELSE_CREATE only replaces in place when the target shares the DXL's replica ID, otherwise a matching UNID raises 4522, and with no matching UNID the importer silently creates a new document with a new UNID. It ends with the stale-value trap you hit while verifying, plus the test code."
pubDate: 2027-01-05T07:30:00+08:00
lang: en
slug: dxl-file-encoding-replica-test
tags:
  - "LotusScript"
  - "Migration"
  - "Tutorial"
sources:
  - title: "Open statement (Charset: platform code page when omitted) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/LSAZ_OPEN_STATEMENT.html"
  - title: "Open method (NotesStream) (charset$ defaults to System) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_OPEN_METHOD_STREAM.html"
  - title: "WriteText method (NotesStream) (BOM only for Unicode/UTF-16) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_WRITETEXT_METHOD_STREAM.html"
  - title: "Import method (NotesDXLImporter) (close and reopen a used stream) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_IMPORT_METHOD_IMPORTER.html"
  - title: "ReplicaRequiredForReplaceOrUpdate (NotesDXLImporter) (default True, 4522) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER.html"
  - title: "DocumentImportOption (NotesDXLImporter) (a match = replica ID + UNID) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENTIMPORTOPTION_PROPERTY_IMPORTER.html"
  - title: "UniversalID (NotesDocument) (Read-write) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html"
  - title: "Extensible Markup Language (XML) 1.0 — 4.3.3 Character Encoding in Entities (W3C)"
    url: "https://www.w3.org/TR/xml/"
  - title: "Automating Document Migration in HCL Notes with DXL Export and Import (IT Precinct, the starting point for this piece)"
    url: "https://www.itprecinct.com/blog/automating-document-migration-in-hcl-notes-with-dxl-export-and-import"
relatedJava: ["DxlImporter", "Stream"]
relatedSsjs: ["NotesDxlImporter", "NotesStream"]
---

A common way to move a batch of documents from database A to database B: export them with `NotesDXLExporter`, write the DXL to a file, then import it into B with `NotesDXLImporter`. IT Precinct's [Automating Document Migration in HCL Notes with DXL Export and Import](https://www.itprecinct.com/blog/automating-document-migration-in-hcl-notes-with-dxl-export-and-import) walks through exactly that flow, writing the file with `Open ... For Output` and `Print #` and no Charset; its import example sets `ReplicaRequiredForReplaceOrUpdate` to `False` without saying why.

Two things in this flow are documented but easy to miss: which encoding the file is written in, and whether B is a replica of A. The first doesn't show up while the data is English only; the second only shows up when B already holds a document with the same UNID. So I wrote three test agents and ran them on Notes 12.0.2 FP5 on Traditional Chinese Windows, and on Notes 14.5.1 FP2 on another Windows machine. Both versions produced identical results, down to the file sizes, so the numbers below hold for both.

This piece reports the results. The earlier [DXL round-trip pitfalls](/domino-news/en/posts/dxl-round-trip-pitfalls/) covered `DocumentImportOption` defaulting to create and switching to `REPLACE_ELSE_CREATE` for in-place updates, but it left out the replica precondition. That gets filled in here.

---

## TL;DR

- **Test setup**: Notes 12.0.2 FP5 on 64-bit Traditional Chinese Windows; 14.5.1 FP2 on another 64-bit Windows client. Results matched item for item, including file A's 660 bytes. Test strings are Chinese 「繁體中文測試 許功蓋」 and Korean 「한글 테스트」; the Korean is outside the CP950 character set.
- **`Print #` without a Charset breaks the text**: Chinese and Korean both come back garbled, whether the stream is opened with its default charset or `"UTF-8"`; the Korean is already lost at write time. The docs say that without one, file I/O uses the platform code page, which is CP950 on Traditional Chinese Windows.
- **Two ways that work**: `NotesStream.Open(path, "UTF-8")` with `WriteText`, or `Open path For Output As fn Charset = "UTF-8"` with `Print #`. Both keep the Chinese and Korean intact.
- **Replacing depends on the replica ID**: `ReplicaRequiredForReplaceOrUpdate` defaults to `True`. When the target isn't a replica and already has a document with the same UNID, `Import` raises error 4522 and leaves the document alone; set it to `False` to replace in place.
- **No matching UNID, no error**: with `True` or `False`, the importer simply creates a new document with a new UNID. So the first move into a new database never shows 4522, and the original UNIDs don't come along either.
- **Don't verify through pre-import variables**: a `NotesDocument` object you still hold from before the import keeps the old values, and even `GetDocumentByUNID` hands back that same object.

---

## Precondition one: the file's encoding

### What the docs say

The LotusScript [Open statement](https://help.hcl-software.com/dom_designer/14.5.1/basic/LSAZ_OPEN_STATEMENT.html) takes a `Charset` argument, documented as:

> If no character set is provided, file I/O is done in the platform code page with the following exceptions: If a UTF-16 or UTF-8 byte order mark (BOM) is detected at the beginning of the file, the file I/O is done in the code page specified by the BOM.

So without `Charset`, the operating system's code page is used. That's harmless while the data is all ASCII. Characters such as é or ü on English Windows, or Chinese on Traditional Chinese Windows, are written in the platform code page; on Traditional Chinese Windows that is CP950.

The exported DXL starts like this (as read in this test):

```xml
<?xml version='1.0'?>
<document xmlns='http://www.lotus.com/dxl' ...
```

There's no `encoding` declaration. Section 4.3.3 of the [XML specification](https://www.w3.org/TR/xml/) says a file in anything other than UTF-8 or UTF-16 must declare its encoding:

> In the absence of external character encoding information (such as MIME headers), parsed entities which are stored in an encoding other than UTF-8 or UTF-16 MUST begin with a text declaration (see 4.3.1 The Text Declaration) containing an encoding declaration

With no declaration, the spec says to read it as UTF-8, yet `Print #` wrote CP950. The two don't line up.

### The test

The same DXL string was written to a file three ways, then each file was imported through a `NotesStream` opened two ways:

| Write method | File size | Stream default | Stream `"UTF-8"` |
|---|---|---|---|
| A: `Open ... For Output` + `Print #`, no Charset | 660 | Chinese wrong, Korean wrong | Chinese wrong, Korean wrong |
| B: `NotesStream.Open(path, "UTF-8")` + `WriteText` | 677 | correct | correct |
| C: `Open ... Charset = "UTF-8"` + `Print #` | 679 | correct | correct |

All three files start with the bytes `3C 3F 78` (that is, `<?x`): no BOM. B having no BOM matches the docs: [WriteText](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_WRITETEXT_METHOD_STREAM.html) writes one only when the stream is opened on an empty file and the charset is Unicode, UTF-16, UTF-16BE or UTF-16LE.

The file sizes add up. A is 17 bytes smaller than B:

- 9 Chinese characters: 2 bytes each in CP950, 3 in UTF-8, so A is 9 bytes shorter.
- 5 Korean characters: 3 bytes each in UTF-8 and only 1 each in A, so 10 bytes shorter. Judging from the size, characters CP950 can't represent were replaced by a single character each; that part is an inference.
- `Print #` adds a line ending (CR LF) at the end, so A gains 2 bytes.

9 + 10 − 2 = 17. C is 2 bytes larger than B for the same line ending; its content is UTF-8 like B's.

The Korean result shows this isn't just "picked the wrong charset when reading". The characters were already lost when the file was written, and no way of reading it brings them back.

### A safer way to write it

Name UTF-8 explicitly when writing and when reading:

```lotusscript
' Write
Dim st As NotesStream
Set st = session.CreateStream
Call st.Open(path, "UTF-8")      ' creates the file if it doesn't exist
Call st.Truncate                  ' empty it if it already exists
Call st.WriteText(dxl)
Call st.Close

' Read and import (with a fresh stream object)
Dim inSt As NotesStream
Set inSt = session.CreateStream
Call inSt.Open(path, "UTF-8")
Call importer.Import(inSt, targetDb)
Call inSt.Close
```

Two details:

- B also imported correctly with the stream's default charset, but [NotesStream.Open](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_OPEN_METHOD_STREAM.html) says the charset defaults to "System", and the docs don't explain why the importer wasn't affected. That's undocumented behavior; writing `"UTF-8"` explicitly is safer.
- Don't import from the same stream you just wrote. The [Import](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_IMPORT_METHOD_IMPORTER.html) docs say a stream tied to a file that has been read or written must be closed and reopened before it can be used as XML input. The example opens a separate stream.

## Precondition two: the target's replica ID

### What the docs say

[DocumentImportOption](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENTIMPORTOPTION_PROPERTY_IMPORTER.html) defines a match with two conditions:

> For purposes of replacement, two documents match if: The replica ID of the output database matches the replica ID of the incoming DXL. The universal IDs of the two documents match.

[ReplicaRequiredForReplaceOrUpdate](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER.html) defaults to `True`, and when the replica IDs differ:

> If this property is True and the replica IDs do not match, the import operation raises lsERR_NOTES_DXLIMPORTER_PROCESS (4522) and adds the following message to the log: "Could not replace/update a matching NoteType note because the ReplicaRequiredForReplaceUpdate property is true and the DXL and database are not replicas."

That sentence doesn't mention a matching UNID, but the log message refers to a matching note, and in testing 4522 only appeared when the target already held a document with the same UNID.

### The test

`DocumentImportOption` was `DXLIMPORTOPTION_REPLACE_ELSE_CREATE` throughout. The target was an empty database made with `NotesDatabase.Create`, so its replica ID differs from the source.

Round one imported straight into it:

| Case | Result |
|---|---|
| Empty target, default `True` | success, a new document **with a new UNID** |
| Empty target, `False` | success, a new document, **still a new UNID** |

Even `False` produced a new UNID, so the next case in round one, "target already has the same UNID", never actually happened: the target never held a document with that UNID. Round two first put an "old version" document with the source's UNID into the target, then imported the "second version". [NotesDocument.UniversalID](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html) is read-write, which makes that easy:

```lotusscript
Set d = targetDb.CreateDocument
Call d.ReplaceItemValue("Subject", "old version")
d.UniversalID = srcUnid
Call d.Save(True, False)
```

Round two:

| Case | Result |
|---|---|
| Not a replica, same UNID present, default `True` | **error 4522**, target document stays "old version" |
| Not a replica, same UNID present, `False` | success, replaced in place, UNID unchanged, Subject now "second version", still 1 document |
| First-version DXL imported back into the source database (same replica), default `True` | success, replaced in place, NoteID unchanged |

On the Traditional Chinese client, the 4522 message in `importer.Log` is localized:

```xml
<error source='NotesInputSource' line='2' column='2' id='7016'>無法更新/置換相符的 'document' 文件，因為 ReplicaRequiredForReplaceUpdate 內容為真而且 DXL 及資料庫不是抄本。</error>
```

Searching the log for the English text won't find it on a localized client; search for `id='7016'` or the error code 4522.

### Pick the setting for your case

- **The target is a replica** (the same database, or one copied as a replica): the default replaces in place.
- **The target isn't a replica and you want to overwrite same-UNID documents already in it**: set `importer.ReplicaRequiredForReplaceOrUpdate = False`. That tells the importer "I know these aren't replicas, match on UNID anyway", so make sure that's really what you want.
- **The target isn't a replica and doesn't hold these documents** (a first move into a new database): no error, but every document gets a new UNID. If code or doclinks rely on UNIDs, decide how to handle that before moving.

In [DXL round-trip pitfalls](/domino-news/en/posts/dxl-round-trip-pitfalls/), the example `importer.Import(dxlText, targetDb)` updates in place only when `targetDb` is a replica of the DXL's database; for a database with a different replica ID, go back to the three cases above.

## Verifying reads stale values

In round two's same-replica row, the Subject I first read back was "second version", although I had imported the first version. The NoteID hadn't changed, so the replacement did happen; the problem was how I read it back.

Round three ran the same flow twice:

| Case | `GetDocumentByUNID` reads | `GetDocumentByID` reads |
|---|---|---|
| Still holding the source document in variable `src` during the import | second version (stale), and it's the very same `src` object | second version (stale) |
| `Delete src` before the import | first version (correct) | first version (correct) |

As long as the pre-import `NotesDocument` object exists, fetching it again by UNID in the same session returns that same in-memory object, and fetching by NoteID also reads the stale values; neither re-reads the database. [DXL round-trip pitfalls](/domino-news/en/posts/dxl-round-trip-pitfalls/) mentioned this stale-handle problem; this run reproduces it. Before verifying an import, `Delete` the pre-import object and fetch again.

## Run it yourself

The three rounds above were three agents (Action menu, Target None). The core of it is below and can be pasted into a test database as is. To test encodings, swap `ZH` and `KO` for text your environment will actually see:

```lotusscript
Option Public
Option Declare

Const ZH = "繁體中文測試 許功蓋"
Const KO = "한글 테스트"

Sub Initialize
	Dim session As New NotesSession
	Dim db As NotesDatabase, src As NotesDocument, d As NotesDocument
	Dim exporter As NotesDXLExporter, importer As NotesDXLImporter
	Dim st As NotesStream, dxl As String, path As String, fn As Integer

	Set db = session.CurrentDatabase
	Set src = db.CreateDocument
	Call src.ReplaceItemValue("Form", "DxlTest")
	Call src.ReplaceItemValue("Subject", ZH)
	Call src.ReplaceItemValue("Korean", KO)
	Call src.Save(True, False)

	Set exporter = session.CreateDXLExporter
	dxl = exporter.Export(src)

	' To compare with method B: Set st = session.CreateStream: Call st.Open(path, "UTF-8"): Call st.WriteText(dxl): Call st.Close
	path = Environ("TEMP") & "\dxltest_print.dxl"
	fn = Freefile
	Open path For Output As fn
	Print #fn, dxl
	Close fn

	Set importer = session.CreateDXLImporter
	importer.DocumentImportOption = DXLIMPORTOPTION_CREATE
	Set st = session.CreateStream
	Call st.Open(path, "UTF-8")
	Call importer.Import(st, db)
	Call st.Close

	Set d = db.GetDocumentByID(importer.GetFirstImportedNoteID)
	Messagebox "Read back: " & d.GetItemValue("Subject")(0) & " | " & d.GetItemValue("Korean")(0)

	Call d.Remove(True)
	Call src.Remove(True)
	Kill path
End Sub
```

For the replica part, follow "Precondition two": create a new database with `NotesDatabase.Create`, put in a document with the same UNID via `UniversalID`, then import with `REPLACE_ELSE_CREATE`, once with `True` and once with `False`. Don't name the importer variable `imp`: `Imp` is a LotusScript logical operator, and Designer reports "Unexpected: Imp; Expected: Identifier".

These results cover Notes 12.0.2 FP5 and 14.5.1 FP2 on these two Windows clients only. English Windows has a different code page, so `Print #` with Chinese text behaves differently there; an agent running on a server uses the server operating system's code page.

## What about Java and SSJS?

| Language | Classes | Setting the replica condition |
|---|---|---|
| Java | `DxlImporter`, `Stream` | `setReplicaRequiredForReplaceOrUpdate(boolean)`, default `true` ([Java docs](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER_JAVA.html)) |
| SSJS | `NotesDxlImporter`, `NotesStream` | `setReplicaRequiredForReplaceOrUpdate(flag)`, default `true` ([SSJS docs](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DxlImporter_ReplicaRequiredForReplaceOrUpdate.html)) |

The replica condition is the importer's own behavior, so it applies in every language. File encoding depends on how you write the file: in Java with `java.io`, name UTF-8 explicitly too rather than relying on the platform default. For the classes in general, see [DXL in Java: Exporting and Importing Domino Data with DxlExporter / DxlImporter](/domino-news/en/posts/java-dxl-exporter-importer/) and [NotesDXLImporter](/domino-news/en/posts/notes-dxl-importer/).
