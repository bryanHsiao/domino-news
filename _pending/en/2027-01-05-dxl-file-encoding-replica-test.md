---
title: "Moving Notes documents with DXL: why did the Chinese text break and the UNID change?"
description: "You export documents with NotesDXLExporter to a file and import them into another database with NotesDXLImporter. The code runs without errors, but the Chinese text is garbled and the original UNID finds nothing. Starting from a common DXL migration snippet, this piece tests three problems: no UTF-8 when writing the file causes the garbling, a document the target doesn't already hold always gets a new UNID (even with ReplicaRequiredForReplaceOrUpdate = False), and when error 4522 actually appears. It ends with a corrected version of the code."
pubDate: 2027-01-05T07:30:00+08:00
lang: en
slug: dxl-file-encoding-replica-test
tags:
  - "LotusScript"
  - "Migration"
  - "Tutorial"
sources:
  - title: "Automating Document Migration in HCL Notes with DXL Export and Import (IT Precinct, the starting point for this piece)"
    url: "https://www.itprecinct.com/blog/automating-document-migration-in-hcl-notes-with-dxl-export-and-import"
  - title: "Open statement (Charset: platform code page when omitted) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/LSAZ_OPEN_STATEMENT.html"
  - title: "Open method (NotesStream) (charset$ defaults to System) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_OPEN_METHOD_STREAM.html"
  - title: "DocumentImportOption (NotesDXLImporter) (default CREATE; a match = replica ID + UNID) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENTIMPORTOPTION_PROPERTY_IMPORTER.html"
  - title: "ReplicaRequiredForReplaceOrUpdate (NotesDXLImporter) (default True, 4522) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER.html"
  - title: "UniversalID (NotesDocument) (Read-write) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html"
  - title: "NotesDocument class (NotesDocument objects are cached in RAM) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESDOCUMENT_CLASS.html"
  - title: "Extensible Markup Language (XML) 1.0 — 4.3.3 Character Encoding in Entities (W3C)"
    url: "https://www.w3.org/TR/xml/"
relatedJava: ["DxlImporter", "Stream"]
relatedSsjs: ["NotesDxlImporter", "NotesStream"]
---

Say you need to move a batch of request forms from database A to database B. The approach is simple: export them with `NotesDXLExporter` to a DXL file, then import the file into B with `NotesDXLImporter`. The code runs without errors and the document count is right.

Then you open a document and the Chinese text is garbled. You look up the original UNID in B, and the document you just imported isn't there.

IT Precinct has a tutorial on moving documents with DXL, [Automating Document Migration in HCL Notes with DXL Export and Import](https://www.itprecinct.com/blog/automating-document-migration-in-hcl-notes-with-dxl-export-and-import), that walks through exactly this flow. I ran its approach on Notes 12.0.2 and 14.5.1 and wrote down the problems I hit and how to fix them.

---

## TL;DR

- If you write the DXL file without naming an encoding, Chinese text comes back garbled. Adding `Charset = "UTF-8"` fixes it.
- When the target database doesn't already hold the document, the imported copy always gets a new UNID, even if the target is a replica and even with `ReplicaRequiredForReplaceOrUpdate = False`. Import the same DXL into the same database twice and you get two copies.
- To replace in place, the target must already hold a document with the same UNID, which usually means the target is a replica of the source; with `REPLACE_ELSE_CREATE` and `ReplicaRequiredForReplaceOrUpdate` left at its default, it replaces in place. `ReplicaRequiredForReplaceOrUpdate` only matters for a non-replica that holds the same UNID, such as a database made with New Copy including documents: `True` raises error 4522, `False` overwrites it.

---

## The basic DXL migration flow

There are three steps:

1. Turn the document into a DXL string with `NotesDXLExporter.Export`.
2. Write the string to a file.
3. Open the file with `NotesStream` and pass it to `NotesDXLImporter.Import` for the target database.

The IT Precinct example looks roughly like this (excerpt):

```lotusscript
' Export
dxl = exporter.Export(doc)
fileNum = Freefile
Open "D:\Temp\SelectedDoc.dxl" For Output As fileNum
Print #fileNum, dxl
Close fileNum

' Import
If Not stream.Open("D:\Temp\SelectedDoc.dxl") Then ...
importer.ReplaceDbProperties = False
importer.ReplicaRequiredForReplaceOrUpdate = False
Call importer.Import(stream, db)
```

It's demo code: a hard-coded path and a single document, which is fine for explaining the idea. The trouble is in two things it doesn't explain: which encoding the file is written in, and what the `ReplicaRequiredForReplaceOrUpdate = False` line actually does.

## Problem 1: why is the Chinese text garbled?

The original code:

```lotusscript
Open path For Output As fn
Print #fn, dxl
Close fn
```

Change it to:

```lotusscript
Open path For Output As fn Charset = "UTF-8"
Print #fn, dxl
Close fn
```

And name the encoding on the reading side too:

```lotusscript
If Not stream.Open(path, "UTF-8") Then ...
```

Adding `Charset = "UTF-8"` is all it takes. Test results (identical on both versions):

| How the file was written | Chinese after import | Korean after import |
|---|---|---|
| `Print #`, no Charset | Garbled | Garbled |
| `Print #` with `Charset = "UTF-8"` | Correct | Correct |
| `NotesStream.Open(path, "UTF-8")` + `WriteText` | Correct | Correct |

The cause: when the LotusScript [Open statement](https://help.hcl-software.com/dom_designer/14.5.1/basic/LSAZ_OPEN_STATEMENT.html) has no Charset, "file I/O is done in the platform code page". On Traditional Chinese Windows that's Big5 (CP950), but the DXL gets read as UTF-8, so the two don't match. With all-English data the bytes are the same in both encodings, which is why an English environment never shows the problem.

The Korean column shows something else: Big5 has no Korean characters, so they're already lost when the file is written, and no way of reading the file brings them back.

## Problem 2: why did the UNID change?

First, four terms:

| Term | In plain words |
|---|---|
| UNID | A document's identifier, 32 hex characters |
| Replica ID | A database's identifier; all replicas of a database share it |
| `DocumentImportOption` | Whether the import creates, replaces or updates documents |
| `ReplicaRequiredForReplaceOrUpdate` | Whether replace and update require both sides to have the same replica ID |

The last two are easy to mix up. The IT Precinct example sets `ReplicaRequiredForReplaceOrUpdate = False` but never sets `DocumentImportOption`, so the import mode is still the default, create. [DocumentImportOption](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENTIMPORTOPTION_PROPERTY_IMPORTER.html) defaults to `DXLIMPORTOPTION_CREATE`, and created documents get new UNIDs. That's the first reason the UNID changes.

The original article also says that to replace existing documents you switch to `DXLIMPORTOPTION_REPLACE_ELSE_CREATE`. So I tested that next: in replace mode, with the document not yet in the target, does the UNID survive?

| Target | Setting | Result |
|---|---|---|
| Freshly created empty database (not a replica) | `REPLACE_ELSE_CREATE` + default `True` | A new copy, with a new UNID |
| Freshly created empty database (not a replica) | `REPLACE_ELSE_CREATE` + `False` | A new copy, still a new UNID |
| A replica of database A (same replica ID) | `REPLACE_ELSE_CREATE` + default `True` | A new copy, still a new UNID |

Even the replica got a new UNID. Whenever the importer takes the "create" path, the document gets a new UNID.

This is the point worth remembering from the whole piece:

> Setting `ReplicaRequiredForReplaceOrUpdate` to `False` does not make the import keep the source document's UNID.

In practice, importing the same DXL into the same database twice leaves two copies in B. When I imported four times in a row, the document count went 1, 2, 3, 4. The original warns that duplication happens when `DocumentImportOption` isn't configured carefully, implying replace mode avoids it; that only holds when the target already has a document with the same UNID.

## Problem 3: when does it replace in place, and where does 4522 come from?

If a document the target doesn't hold always gets a new UNID, then replacing in place needs a target that **already has** a document with the same UNID. UNIDs are generated by the system and you normally don't pick them, so a target holding a same-UNID document comes down to two cases: the target is a replica of the source, or it was made with New Copy including documents.

If it's a replica, the documents got there by replication and carry the source's UNIDs. In that case `REPLACE_ELSE_CREATE` replaces in place, with `ReplicaRequiredForReplaceOrUpdate` left at its default `True`. I tested this with a new replica made through File → Replication → New Replica: after the import the document kept its UNID and NoteID, the content was the new version, and the count stayed at 1.

New Copy is different. A database made with File → Application → New Copy and "Application design and documents" kept the documents' original UNIDs in testing, but got a new replica ID: a non-replica that holds same-UNID documents. Note that `CopyToDatabase` behaves differently: copying a document to a non-replica database with it gives the document a new UNID. (I first built this case by creating a document in the target and setting its [UniversalID](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html) to match the source, since the property is writable; the New Copy test later gave the same result.)

Take a leave request with a UNID abbreviated as `ABC123`. The import mode is `REPLACE_ELSE_CREATE` throughout:

| B already has `ABC123` | Replica ID | `ReplicaRequiredForReplaceOrUpdate` | Result |
|---|---|---|---|
| No | Different | `True` (default) | Creates a document with a new UNID |
| No | Different | `False` | Creates a document with a new UNID |
| No | Same | `True` (default) | Creates a document with a new UNID |
| Yes | Different | `True` (default) | Error 4522; B's document is unchanged |
| Yes | Different | `False` | Replaced in place |
| Yes | Same | `True` (default) | Replaced in place |

The 4522 in the fourth row is documented on the [ReplicaRequiredForReplaceOrUpdate](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER.html) page: it defaults to `True`, and when the replica IDs differ the import raises 4522 (`lsERR_NOTES_DXLIMPORTER_PROCESS`). That sentence only mentions differing replica IDs, but the log message documented on the same page says "a matching … note", which fits the tests: it only happened when the target already had a same-UNID document, and the first three rows of the table raise no error.

The documented log message is:

> Could not replace/update a matching NoteType note because the ReplicaRequiredForReplaceUpdate property is true and the DXL and database are not replicas.

NoteType is a placeholder; in practice it reads `'document'` or a similar note type. In plain terms: the importer found a document with the same UNID in the target, but `ReplicaRequiredForReplaceOrUpdate` is `True` and the DXL and the target aren't replicas, so it refuses to replace or update that document, and `Import` raises error 4522 (without an error handler, the code stops on that line). In testing the target's document stayed as it was; I didn't test what happens to the other documents when the DXL holds several.

On a Chinese-language Notes client the message in `importer.Log` is in Chinese, so searching for the English text finds nothing there. Search for error 4522 or for `id='7016'` in the log instead.

So `ReplicaRequiredForReplaceOrUpdate = False` has one use: the target is a non-replica holding same-UNID documents, such as a New Copy, and you mean to overwrite them. The original sets it, but it neither keeps the UNID nor prevents duplicates.

## Aside: the replace worked, so why does it read the old value?

The first time I tested the last row of the table (same replica, replaced in place), I read back the old content, and it looked as if the replace had failed.

The test code had been holding the document in a variable, `src`, since before the import. After the import, fetching it again in the same code with `GetDocumentByUNID` returned that same in-memory `src` object, still holding the pre-import content; `GetDocumentByID` read the old value too. With `Delete src` before the import and a fresh fetch afterwards, I read the correct new content.

The [NotesDocument class page](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESDOCUMENT_CLASS.html) mentions this cache:

> NotesDocument objects are cached in RAM for better performance. When you're done with them you should use the Delete statement to remove them from cache to recover the memory.

It has nothing to do with DXL itself, but it's easy to be misled by it while checking an import. The [DXL round-trip pitfalls](/domino-news/en/posts/dxl-round-trip-pitfalls/) piece covers the same situation.

## Before you migrate

Check these first:

- **Name UTF-8 when writing and when reading.** Whether or not the data has Chinese today, it costs nothing.
- **Decide whether you need to keep UNIDs.** When the target doesn't already hold a document, the import gives it a new UNID. If code or doclinks find documents by UNID, plan how to map old to new.
- **When the target didn't already hold the document, don't import the same DXL into it twice.** The first import already changed the UNID, so a second one just adds another copy.
- **To replace in place, the target should be a replica of the source.** `REPLACE_ELSE_CREATE` then replaces, and `ReplicaRequiredForReplaceOrUpdate` can stay as it is.
- **If the target was made with New Copy, the import raises 4522.** Set `ReplicaRequiredForReplaceOrUpdate = False` only if you mean to overwrite its documents.
- **Before checking results, `Delete` any document objects you held from before the import.**

## The corrected code

This follows the original's two procedures, reworked so they don't depend on the UI and can be called from an agent:

```lotusscript
Sub ExportDocToDxl(session As NotesSession, doc As NotesDocument, path As String)
	Dim exporter As NotesDXLExporter, st As NotesStream
	Set exporter = session.CreateDXLExporter
	exporter.OutputDOCTYPE = False
	Set st = session.CreateStream
	If Not st.Open(path, "UTF-8") Then    ' UTF-8; the file is created if it doesn't exist
		Error 1000, "Cannot open " & path
	End If
	Call st.Truncate                ' empty the file if it already exists
	Call st.WriteText(exporter.Export(doc))
	Call st.Close
End Sub

Sub ImportDxlToDb(session As NotesSession, db As NotesDatabase, path As String)
	Dim importer As NotesDXLImporter, st As NotesStream
	Set st = session.CreateStream
	If Not st.Open(path, "UTF-8") Then
		Error 1000, "Cannot open " & path
	End If
	Set importer = session.CreateDXLImporter
	importer.ReplaceDbProperties = False
	importer.DocumentImportOption = DXLIMPORTOPTION_REPLACE_ELSE_CREATE
	' Uncomment only when the target is a non-replica such as a New Copy
	' and you mean to overwrite its same-UNID documents
	' importer.ReplicaRequiredForReplaceOrUpdate = False
	Call importer.Import(st, db)
	Call st.Close
End Sub
```

Writing with `NotesStream` has the same effect as the original's `Print #` with `Charset = "UTF-8"`; I tested both.

---

## Appendix: test environment and details

**Environment**: Notes 12.0.2 FP5 on Traditional Chinese Windows 64-bit, and Notes 14.5.1 FP2 on a second Windows 64-bit machine. The first three test rounds gave identical results on both; the fourth to sixth rounds (replica target, `CopyToDatabase`, New Copy, New Replica) ran on 12.0.2 only. The test strings were "繁體中文測試 許功蓋" and the Korean "한글 테스트".

**File sizes**: the same DXL came out at 660 bytes with `Print #` and no Charset, 677 bytes with `NotesStream` UTF-8, and 679 bytes with `Print #` plus UTF-8. The gaps add up: 9 Chinese characters take 2 bytes each in Big5 and 3 in UTF-8, a difference of 9; 5 Korean characters take 3 bytes each in UTF-8 but only 1 each in the file with no Charset, a difference of 10; `Print #` adds a line break at the end, plus 2. 9 + 10 − 2 = 17. The 1 byte per Korean character is inferred from the sizes. None of the three files starts with a BOM.

**Why DXL wants UTF-8**: the exported DXL starts with `<?xml version='1.0'?>` and declares no encoding. Per section 4.3.3 of the [XML specification](https://www.w3.org/TR/xml/), any encoding other than UTF-8 or UTF-16 must be declared, so an undeclared file should be read as UTF-8. Reading a UTF-8 file with [NotesStream.Open](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_OPEN_METHOD_STREAM.html) without a charset (the default is "System") also imported correctly in testing, but the docs don't explain why, so naming `"UTF-8"` is still the safer choice.

**Variable names**: I first named the importer variable `imp`, and Designer reported "Unexpected: Imp; Expected: Identifier". `Imp` is a LotusScript logical operator and can't be used as a variable name.

## What about Java and SSJS?

| Language | Classes | Replica requirement |
|---|---|---|
| Java | `DxlImporter`, `Stream` | `setReplicaRequiredForReplaceOrUpdate(boolean)`, default `true` ([Java docs](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER_JAVA.html)) |
| SSJS | `NotesDxlImporter`, `NotesStream` | `setReplicaRequiredForReplaceOrUpdate(flag)`, default `true` ([SSJS docs](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DxlImporter_ReplicaRequiredForReplaceOrUpdate.html)) |

The UNID and replica rules are the importer's own behaviour, so they apply in every language. In Java, name UTF-8 explicitly when writing the file with `java.io` too. For an overview of both classes, see [DXL on the Java side: DxlExporter / DxlImporter](/domino-news/en/posts/java-dxl-exporter-importer/) and [NotesDXLImporter](/domino-news/en/posts/notes-dxl-importer/).
