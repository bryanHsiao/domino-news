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
- When B is a brand-new database, a DXL import can't keep the UNID: imported documents always get new UNIDs, even with `ReplicaRequiredForReplaceOrUpdate = False`. Import the same DXL twice and you get two copies.
- To replace in place, B must already hold a document with the same UNID, for example because B is a replica of A. Then importing with `REPLACE_ELSE_CREATE` does it.
- If B was made with New Copy including documents (same UNIDs, different replica ID), the import raises error 4522. Set `ReplicaRequiredForReplaceOrUpdate = False` only if you mean to overwrite.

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

`ReplaceDbProperties = False` keeps the DXL's database properties (title and so on) from overwriting the target's, which is also the default. It's demo code: a hard-coded path and a single document, which is fine for explaining the idea. The trouble is in two things it doesn't explain: which encoding the file is written in, and what the `ReplicaRequiredForReplaceOrUpdate = False` line actually does.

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

The original article also says that to replace existing documents you switch to `DXLIMPORTOPTION_REPLACE_ELSE_CREATE`. So I tested that next: in replace mode, with the document not yet in the target, does the UNID survive? The replica in the third row was created before the document was added to the source, and nothing replicated afterwards, so the document hadn't reached it yet.

| Target | Setting | Result |
|---|---|---|
| Freshly created empty database (not a replica) | `REPLACE_ELSE_CREATE` + default `True` | A new copy, with a new UNID |
| Freshly created empty database (not a replica) | `REPLACE_ELSE_CREATE` + `False` | A new copy, still a new UNID |
| A replica of database A, without this document yet | `REPLACE_ELSE_CREATE` + default `True` | A new copy, still a new UNID |

Even the replica got a new UNID. Whenever the importer takes the "create" path, the document gets a new UNID.

This is the point worth remembering from the whole piece:

> Setting `ReplicaRequiredForReplaceOrUpdate` to `False` does not make the import keep the source document's UNID.

In practice, importing the same DXL into the same database twice leaves two copies in B. When I imported four times in a row, the document count went 1, 2, 3, 4. The original warns that duplication happens when `DocumentImportOption` isn't configured carefully, implying replace mode avoids it; that only holds when the target already has a document with the same UNID.

## Problem 3: when does it replace in place, and where does 4522 come from?

It all comes down to whether B already holds a document with the same UNID. If it doesn't, you're in problem 2: the importer creates a new document with a new UNID. If it does, the result depends on the replica IDs and `ReplicaRequiredForReplaceOrUpdate`. Take a leave request with a UNID abbreviated as `ABC123`, with `ABC123` already in B and the import mode `REPLACE_ELSE_CREATE` throughout:

| What B is | Replica ID | `ReplicaRequiredForReplaceOrUpdate` | Result |
|---|---|---|---|
| A replica of A (e.g. New Replica) | Same | `True` (default) | Replaced in place |
| Not a replica, but holds same-UNID documents (e.g. New Copy) | Different | `True` (default) | Error 4522; B's document is unchanged |
| Not a replica, but holds same-UNID documents | Different | `False` | Replaced in place |

UNIDs are generated by the system and you normally don't pick them, so B holding a same-UNID document comes down to the two cases in the table:

- **New Replica**: I made a new replica through File → Replication → New Replica and tested it. After the import the document kept its UNID and NoteID, the content was the new version, and the count stayed at 1.
- **New Copy**: a database made with File → Application → New Copy and "Application design and documents" kept the documents' original UNIDs in testing but got a new replica ID, and the import raised 4522. Note that `CopyToDatabase` behaves differently: copying a document to a non-replica database with it gives the document a new UNID.

4522 is `lsERR_NOTES_DXLIMPORTER_PROCESS`. The log message documented on the [ReplicaRequiredForReplaceOrUpdate](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER.html) page is:

> Could not replace/update a matching NoteType note because the ReplicaRequiredForReplaceUpdate property is true and the DXL and database are not replicas.

In plain terms: the importer found a document with the same UNID in B, but the setting requires the two sides to be replicas and the DXL and B aren't, so it refuses to replace that document and `Import` raises error 4522 (without an error handler, the code stops on that line).

On a Chinese-language Notes client the message in `importer.Log` is in Chinese, so searching for the English text finds nothing there. The error is tagged `id='7016'` in the log, so search for 4522 or 7016 instead.

So `ReplicaRequiredForReplaceOrUpdate = False` has one use: B is a non-replica holding same-UNID documents, such as a New Copy, and you mean to overwrite them. The original sets it, but it neither keeps the UNID nor prevents duplicates.

## Aside: the replace worked, so why does it read the old value?

The first time I tested an in-place replace, I read back the old content, and it looked as if the replace had failed.

Before the import, the code was already holding the document in a `NotesDocument` variable. After the import, fetching it again in the same code with `GetDocumentByUNID` returned that same in-memory object, still holding the pre-import content; `GetDocumentByID` read the old value too. Releasing the variable with `Delete` before the import and fetching afterwards gave the correct new content.

The [NotesDocument class page](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESDOCUMENT_CLASS.html) mentions this cache:

> NotesDocument objects are cached in RAM for better performance. When you're done with them you should use the Delete statement to remove them from cache to recover the memory.

It has nothing to do with DXL itself, but it's easy to be misled by it while checking an import. The [DXL round-trip pitfalls](/domino-news/en/posts/dxl-round-trip-pitfalls/) piece covers the same situation.

## The corrected code

This follows the original's two procedures, reworked so they don't depend on the UI and can be called from an agent. The import one is now a function that returns the new document's NoteID, which you'll want later for mapping:

```lotusscript
Sub ExportDocToDxl(session As NotesSession, doc As NotesDocument, path As String)
	Dim exporter As NotesDXLExporter, st As NotesStream
	Set exporter = session.CreateDXLExporter
	exporter.OutputDOCTYPE = False    ' no <!DOCTYPE> statement
	Set st = session.CreateStream
	If Not st.Open(path, "UTF-8") Then    ' UTF-8; the file is created if it doesn't exist
		Error 1000, "Cannot open " & path
	End If
	Call st.Truncate                ' empty the file if it already exists
	Call st.WriteText(exporter.Export(doc))
	Call st.Close
End Sub

Function ImportDxlToDb(session As NotesSession, db As NotesDatabase, path As String) As String
	Dim importer As NotesDXLImporter, st As NotesStream
	Set st = session.CreateStream
	If Not st.Open(path, "UTF-8") Then
		Error 1000, "Cannot open " & path
	End If
	Set importer = session.CreateDXLImporter
	importer.ReplaceDbProperties = False    ' leave the target's database properties alone
	importer.DocumentImportOption = DXLIMPORTOPTION_REPLACE_ELSE_CREATE
	' Uncomment only when the target is a non-replica such as a New Copy
	' and you mean to overwrite its same-UNID documents
	' importer.ReplicaRequiredForReplaceOrUpdate = False
	Call importer.Import(st, db)
	Call st.Close
	ImportDxlToDb = importer.GetFirstImportedNoteID    ' NoteID of the imported document
End Function
```

Writing with `NotesStream` has the same effect as the original's `Print #` with `Charset = "UTF-8"`; I tested both.

Don't name a variable `imp`. I first named the importer that, and Designer reported "Unexpected: Imp; Expected: Identifier": `Imp` is a LotusScript logical operator and can't be used as a variable name.

## Back to the opening: what if you need to keep the UNID?

The opening scenario was that B can't find the original UNID. The bottom line: **when B is a brand-new database, a DXL import can't keep the UNID, and that includes the corrected code above.** `REPLACE_ELSE_CREATE` only replaces when B already holds a same-UNID document; with an empty B it creates.

So it depends on whether you need the original UNIDs:

- **You need to keep them**: don't import into an empty database. Make B a New Replica or New Copy of A first, so the documents arrive with their UNIDs. For later DXL updates, a New Replica replaces in place with the default settings; a New Copy raises 4522 and needs `ReplicaRequiredForReplaceOrUpdate = False`.
- **You don't need to keep them, but need to map old to new**: import one document at a time, use the NoteID returned by `ImportDxlToDb` to find the new document, and write the source UNID into a field you can map on later.
- **Setting `UniversalID` by hand**: [the property](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html) is documented as writable, so you can give a new document its original UNID before saving it, and that's how I first built the same-UNID case in testing. The limit is that UNIDs can't repeat within one database; the docs say saving a duplicate raises error 4000. Using it for a full migration is covered in the follow-up [Moving Notes documents to another database: how do you keep their original UNIDs?](/domino-news/en/posts/preserve-unid-across-databases/).

The opening talked about moving a batch of request forms. The corrected code handles one document at a time; for a batch, call it for each document in a view or collection, writing the mapping field as you go:

```lotusscript
Set doc = col.GetFirstDocument
Do Until doc Is Nothing
	Call ExportDocToDxl(session, doc, path)
	nid = ImportDxlToDb(session, targetDb, path)
	If nid <> "" Then
		Set newDoc = targetDb.GetDocumentByID(nid)
		Call newDoc.ReplaceItemValue("OrigUNID", doc.UniversalID)
		Call newDoc.Save(True, False)
	End If
	Set doc = col.GetNextDocument(doc)
Loop
```

This batch loop just puts the earlier code together; I didn't test it separately. `OrigUNID` is a field name of your choosing.

## Before you migrate

Check these first:

- **Name UTF-8 when writing and when reading.** Whether or not the data has Chinese today, it costs nothing.
- **Decide whether you need to keep UNIDs.** If code or doclinks find documents by UNID, B can't be a brand-new database; make it a New Replica or New Copy first.
- **When B didn't already hold the document, don't import the same DXL into it twice.** The first import already changed the UNID, so a second one just adds another copy.
- **If B was made with New Copy, the import raises 4522.** Set `ReplicaRequiredForReplaceOrUpdate = False` only if you mean to overwrite its documents.
- **Before checking results, `Delete` any document objects you held from before the import.**

---

## Appendix: test environment and details

**Environment**: Notes 12.0.2 FP5 on Traditional Chinese Windows 64-bit, and Notes 14.5.1 FP2 on a second Windows 64-bit machine. The encoding tests, the empty-database imports, the replace tests with a hand-set `UniversalID`, and the stale-read case gave identical results on both. The replica target, `CopyToDatabase`, New Copy and New Replica cases were tested on 12.0.2 only. The New Copy and New Replica were created on the same Domino server. The test strings were "繁體中文測試 許功蓋" and the Korean "한글 테스트".

**How each row in the problem 3 table was tested**: the first row with a New Replica; the second row with a New Copy and also with a document created in an empty database whose `UniversalID` was set by hand to match the source, both raising 4522; the third row (`False`) only with the hand-set `UniversalID`. Importing back into the same database (same replica ID, naturally) also replaced in place.

**What the docs say about 4522**: the ReplicaRequiredForReplaceOrUpdate page only says that with the default `True`, differing replica IDs raise 4522, without mentioning a same-UNID document; but the log message on the same page says "a matching … note", which fits the tests: importing into an empty database raises no error. NoteType in the log message is a placeholder; in practice it reads `'document'` or a similar note type. I didn't test what happens to the other documents when a DXL holding several hits 4522 on one.

**File sizes**: the same DXL came out at 660 bytes with `Print #` and no Charset, 677 bytes with `NotesStream` UTF-8, and 679 bytes with `Print #` plus UTF-8. The gaps add up: 9 Chinese characters take 2 bytes each in Big5 and 3 in UTF-8, a difference of 9; 5 Korean characters take 3 bytes each in UTF-8 but only 1 each in the file with no Charset, a difference of 10; `Print #` adds a line break at the end, plus 2. 9 + 10 − 2 = 17. The 1 byte per Korean character is inferred from the sizes. None of the three files starts with a BOM.

**Why DXL wants UTF-8**: the exported DXL starts with `<?xml version='1.0'?>` and declares no encoding. Per section 4.3.3 of the [XML specification](https://www.w3.org/TR/xml/), any encoding other than UTF-8 or UTF-16 must be declared, so an undeclared file should be read as UTF-8. Reading a UTF-8 file with [NotesStream.Open](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_OPEN_METHOD_STREAM.html) without a charset (the default is "System") also imported correctly in testing, but the docs don't explain why, so naming `"UTF-8"` is still the safer choice.

## What about Java and SSJS?

| Language | Classes | Replica requirement |
|---|---|---|
| Java | `DxlImporter`, `Stream` | `setReplicaRequiredForReplaceOrUpdate(boolean)`, default `true` ([Java docs](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER_JAVA.html)) |
| SSJS | `NotesDxlImporter`, `NotesStream` | `setReplicaRequiredForReplaceOrUpdate(flag)`, default `true` ([SSJS docs](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DxlImporter_ReplicaRequiredForReplaceOrUpdate.html)) |

The UNID and replica rules are the importer's own behaviour, so they apply in every language. In Java, name UTF-8 explicitly when writing the file with `java.io` too. For an overview of both classes, see [DXL on the Java side: DxlExporter / DxlImporter](/domino-news/en/posts/java-dxl-exporter-importer/) and [NotesDXLImporter](/domino-news/en/posts/notes-dxl-importer/).
