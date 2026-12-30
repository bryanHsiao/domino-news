---
title: "Moving Notes documents to another database: how do you keep their original UNIDs?"
description: "External systems, web URLs and other databases all hold on to a document's UNID, yet CopyToDatabase gives every copy a new one. I tested three ways to move documents on Notes 12.0.2: CopyToDatabase, CopyAllItems with UniversalID set before the first save, and a same-UNID placeholder replaced via DXL. The comparison covers UNIDs, parent-response links, attachments, creation dates and doclinks, plus the limits you hit when a migration is re-run."
pubDate: 2027-01-06T07:30:00+08:00
lang: en
slug: preserve-unid-across-databases
tags:
  - "LotusScript"
  - "Migration"
  - "Tutorial"
sources:
  - title: "UniversalID (NotesDocument) (Read-write; modifying makes a new document; duplicates raise 4000) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html"
  - title: "Examples: UniversalID property (NotesDocument) (official example sets a new document's UNID) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_UNIVERSALID_PROPERTY_DOC.html"
  - title: "CopyAllItems (NotesDocument) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COPYALLITEMS_METHOD.html"
  - title: "CopyToDatabase (NotesDocument) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COPYTODATABASE_METHOD.html"
  - title: "GetDocumentByUNID (NotesDatabase) (raises 4091 when not found) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETDOCUMENTBYUNID_METHOD.html"
  - title: "DbReplicaID (NotesRichTextDocLink) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DBREPLICAID_PROPERTY_RTDOCLINK.html"
  - title: "@DocumentUniqueID (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/12.0.0/basic/H_DOCUMENTUNIQUEID.html"
relatedJava: ["Document"]
relatedSsjs: ["NotesDocument"]
---

You need to move a batch of closed requests from database A into an archive. The catch is that other places already hold these documents' UNIDs: a table in an external system, web URLs ending in `/0/<UNID>`, lookup keys in other databases.

`CopyToDatabase` does the move in a few lines and finishes without an error. But every document in the archive now has a new UNID, and everything that stored the old ones stops matching.

What a UNID is, and how it differs from a NoteID, is covered in [NoteID, UNID, @DocumentUniqueID: What Actually Separates Domino's Three Document IDs](/domino-news/en/posts/notes-document-ids/). Why a DXL move also changes the UNID is in [Moving Notes documents with DXL: why did the Chinese text break and the UNID change?](/domino-news/en/posts/dxl-file-encoding-replica-test/). This piece answers the next question: **when you move only some documents, how do you keep their UNIDs?** I ran three approaches on Notes 12.0.2; the results are below.

---

## TL;DR

- **The most direct way to keep the UNID**: create a document in the target database, copy every item with `CopyAllItems`, and set `UniversalID` to the original value **before saving**. The UNID, the parent-response link, attachments and the creation date all carry over.
- **`CopyToDatabase` into a non-replica database assigns a new UNID**, but on the first copy it follows a pattern: the first half changes and the second half stays. The field a response uses to point at its parent is rewritten by the same rule, so if parent and response move together, they stay linked.
- **DXL can keep the UNID too**, as long as the target already holds a same-UNID document to replace. In testing, the DXL import also rewrote doclinks pointing at the source database so they point at the target; the other two approaches don't.
- **Check before you re-run**: UNIDs can't repeat within one database, so saving a second copy raises error 4000. Changing an existing document's UNID isn't a rename either. The original stays and you get an extra document.

---

## The comparison first

The same parent document (body text plus an attachment) and one response (whose body has a doclink back to the parent) were moved three ways, each into its own empty database:

| | `CopyToDatabase` | `CopyAllItems` + set `UniversalID` | Same-UNID placeholder + DXL replace |
|---|---|---|---|
| UNID | **New** (on the first copy: first half changed, second half kept) | Kept | Kept |
| Parent-response link | Intact | Intact | Intact |
| Attachment | Intact | Intact | Intact |
| Creation date (`Created`) | Same as source (on the first copy) | Same as source | Same as source |
| Body doclink points to | Source database, old UNID | Source database, original UNID | **Target database**, original UNID |
| Moving the same document again | No error, an extra new document | Error 4000 | Re-creating the placeholder raises 4000; importing again without it replaces in place (per the DXL piece's test) |

How to choose:

- **In most cases, use `CopyAllItems` + `UniversalID`.** It's the shortest code and the easiest to predict.
- **If you'll retire the source database and want doclinks inside the documents to point at the new one**, use the DXL approach.
- **If the whole database is moving**, just make a New Copy or a New Replica. UNIDs are kept in bulk with no code at all (tested in [the DXL piece](/domino-news/en/posts/dxl-file-encoding-replica-test/)).

You can also ignore the NoteID. It only means something inside one database file, and it's read-only, so it isn't guaranteed to match in another database, and you can't set it.

---

## Approach 1: CopyAllItems + set UniversalID before saving

The docs mark `UniversalID` as Read-write ([UniversalID reference](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html)). The [official example](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_UNIVERSALID_PROPERTY_DOC.html) creates a new document, sets its UNID to `"AAAABBBBCCCCDDDDEEEEFFFF" + topicID`, and saves it. So giving a new document a chosen UNID before its first save is a use HCL demonstrates itself.

For a move, combine it with [`CopyAllItems`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COPYALLITEMS_METHOD.html):

```lotusscript
Function CopyKeepUnid(src As NotesDocument, target As NotesDatabase) As NotesDocument
	Dim nd As NotesDocument
	Set nd = target.CreateDocument
	Call src.CopyAllItems(nd, True)    ' copy every item under its original name
	nd.UniversalID = src.UniversalID   ' must be set before the first save
	Call nd.Save(True, False)
	Set CopyKeepUnid = nd
End Function
```

What the test showed:

- **The UNID** matches the source.
- **The parent-response link** survives. A response records its parent in the `$REF` item, which holds the parent's UNID. `CopyAllItems` copies `$REF` as is, and the parent keeps its UNID, so the two still match. This assumes the parent is moved too.
- **The attachment** survives.
- **The creation date (`Created`)** matches the source. The new document was created seconds later, yet it reports the source's creation time. The Created reference page doesn't mention this; going by the `CopyToDatabase` results in the next section, `Created` appears to follow the second half of the UNID.
- **Doclinks in the body** still point at the source database. If you retire the source later, those links break. `NotesRichTextDocLink`'s [`DbReplicaID`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DBREPLICAID_PROPERTY_RTDOCLINK.html) is documented as Read-write, so in principle you could repoint each one at the target. I haven't tested that.

### A batch move that's safe to re-run

A database can't hold two documents with the same UNID; saving the second raises error 4000 (tested under "Two limits" below). So if the migration has to be re-runnable, check the target before saving. The docs say [`GetDocumentByUNID`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETDOCUMENTBYUNID_METHOD.html) raises `lsERR_NOTES_BAD_UNID` (4091) when no document matches, which gives you the check:

```lotusscript
Function HasUnid(db As NotesDatabase, unid As String) As Boolean
	Dim d As NotesDocument
	On Error 4091 GoTo notFound    ' lsERR_NOTES_BAD_UNID: no document with this UNID
	Set d = db.GetDocumentByUNID(unid)
	HasUnid = True
	Exit Function
notFound:
	HasUnid = False
	Exit Function
End Function

Sub Initialize
	Dim session As New NotesSession
	Dim srcDb As NotesDatabase, dstDb As NotesDatabase
	Dim col As NotesDocumentCollection, doc As NotesDocument, nd As NotesDocument
	Dim copied As Long, skipped As Long

	Set srcDb = session.CurrentDatabase
	Set dstDb = New NotesDatabase(srcDb.Server, "archive\closed.nsf")
	If Not dstDb.IsOpen Then
		Print "Could not open the target database"
		Exit Sub
	End If

	Set col = srcDb.UnprocessedDocuments    ' selected documents; use srcDb.AllDocuments for everything
	Set doc = col.GetFirstDocument
	Do Until doc Is Nothing
		If HasUnid(dstDb, doc.UniversalID) Then
			skipped = skipped + 1
		Else
			Set nd = CopyKeepUnid(doc, dstDb)
			Delete nd
			copied = copied + 1
		End If
		Set doc = col.GetNextDocument(doc)
	Loop
	Print "Copied " & copied & ", skipped " & skipped & " (same UNID already in target)"
End Sub
```

Every line of `CopyKeepUnid` was tested; the batch program as a whole wasn't run separately, so try it on a test database first. It only copies and never deletes the source. Decide whether to delete the source documents once you've checked the target.

---

## Approach 2: how CopyToDatabase changes the UNID

The [`CopyToDatabase`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COPYTODATABASE_METHOD.html) reference only says it copies the document and saves it; it doesn't mention the UNID. The [`@DocumentUniqueID`](https://help.hcl-software.com/dom_designer/12.0.0/basic/H_DOCUMENTUNIQUEID.html) page says a copied-and-pasted document gets a new UNID. `CopyToDatabase` changes it too, but in a pattern:

| | UNID |
|---|---|
| Source parent | `D41437A03D1B0919` `48258EDD001ECDBB` |
| Source response | `21FE025BBD3BC790` `48258EDD001ECDBC` |
| Copied parent | `48258EDD001ECED5` `48258EDD001ECDBB` |
| Copied response | `48258EDD001ECED5` `48258EDD001ECDBC` |

(I split the 32 characters into two halves to make them easier to read.)

- **The second half is kept and the first half replaced.** The two documents copied into the same target in this run got the same first half (though copying the same document a second time changed the first half too; see below). It looks like a time value close to the replica IDs of the databases created in the same batch, but the docs don't say where it comes from and I didn't verify it further.
- **The response's `$REF` is rewritten by the same rule**, becoming `48258EDD001ECED5` `48258EDD001ECDBB`, which is exactly the copied parent's new UNID. So parent and response moved together stay linked. I also copied just the response into another database (without its parent), and its `$REF` was likewise rewritten with that database's first half.
- **The creation date doesn't change**, and neither does the second half. I suspect the two are linked, which is the basis for the earlier inference that `Created` follows the second half of the UNID.
- **Doclinks in the body are not rewritten.** They still point at the source database and the parent's old UNID.
- **Copying the same document into the same database a second time yields a completely different UNID** (both halves change). There's no error; the target simply gets a duplicate. A migration built on `CopyToDatabase` creates duplicates when re-run.

I reran this section's tests on Notes 14.5.1 FP2 and got the same pattern: on the first copy the first half changes and the second half stays, `$REF` is rewritten to match, the creation date is unchanged, and a second copy changes both halves.

---

## Approach 3: a same-UNID placeholder, then a DXL replace

[The DXL piece](/domino-news/en/posts/dxl-file-encoding-replica-test/) showed that `NotesDXLImporter` in its default CREATE mode always assigns new UNIDs. To keep the UNID, the target needs a same-UNID document first, which a replace-mode import then overwrites.

Create a placeholder in the target with only a `Form` item, set its `UniversalID` to the source value, save it, then import like this:

```lotusscript
dxi.DocumentImportOption = DXLIMPORTOPTION_REPLACE_ELSE_CREATE
dxi.ReplicaRequiredForReplaceOrUpdate = False   ' the databases aren't replicas, so turn this check off
Call dxi.Import(exporter.Export(doc), dstDb)
```

In testing, the UNID, parent-response link, attachment and creation date were all kept; the placeholder was replaced in place and the document count didn't grow.

Doclinks behave differently from the other two approaches. In the exported DXL, the doclink looks like this (server name omitted):

```xml
<doclink document='D41437A03D1B091948258EDD001ECDBB'
  view='D2F69F4C33FEF28D48258ED7004CD946'
  database='48258ED7004CD944' description='父文件' ...>
```

`database` is the source's replica ID. Reading the doclink after import, `DbReplicaID` had become the **target's** replica ID. With the UNID kept as well, those two values make the link point at the parent inside the target (I didn't open the link to confirm). The docs don't mention this behavior. I only tested a doclink pointing at the source database itself; I didn't test whether doclinks to other databases are rewritten too.

This approach takes more steps and brings DXL's encoding issue along (specify UTF-8 when writing DXL to a file; see the DXL piece). Unless you need the doclinks to move with the documents, approach 1 is less work.

---

## Two limits

**UNIDs can't repeat within one database.** Saving a new document with a UNID the database already has raised error 4000 in testing. The Traditional Chinese client showed 「資料庫已含有此 ID (UNID) 的文件」 ("the database already contains a document with this ID (UNID)"), and the document count didn't change. The UniversalID reference also says 4000.

**Changing an existing document's UNID is not a rename.** The docs put it as "If you modify the UNID of an existing document, it becomes a new document." In testing, changing a saved document's UNID and saving again left the original UNID's document in place and added a document with the new UNID, so the count went up by one. If you want to replace a UNID, delete the original yourself.

One smaller point: when changing an existing document's UNID, a new value whose first half is all zeros (say `"0000000000000000" & …`) makes the save raise error 4000 with `NSFNoteUpdate: 0 OID field!` (not tested on a new document). The official example uses a non-zero value like `AAAABBBB…`; do the same when you pick UNIDs yourself.

---

## Appendix: how the tests were run

**Environment**: Notes 12.0.2 FP5 on Traditional Chinese Windows 64-bit. The tests ran in two rounds. The first compared the three methods and tried saving a second document with the same UNID in one database; it ran on 12.0.2 only. The second looked at how `CopyToDatabase` changes UNIDs, doclinks after a DXL import, and changing an existing document's UNID; it ran once on 12.0.2 FP5 and once on 14.5.1 FP2, with the same results.

**Test data**: a parent document in the test database (`Subject`, a rich text body, one attachment) and a response (created with `MakeResponse`, its body holding a doclink back to the parent made with `AppendDocLink`). The moves started a few seconds later so any change to `Created` would show.

**Targets**: empty databases made from the test database with `CreateCopy`: design only, no documents, and a different replica ID from the source. Each approach got its own.

**How each result was judged**:

- Parent-response link: read the target response's `ParentDocumentUNID`, look it up in the target with `GetDocumentByUNID`, and count it intact only if it's found with the right `Subject`.
- Attachment: `@AttachmentNames` on the target document.
- Doclink: find the first doclink in the body with `NotesRichTextNavigator`, read `DbReplicaID` and `DocUnID`, and compare against the source and target replica IDs.
- Re-running `CopyToDatabase`: call it twice for the same parent into the same target, then compare the two UNIDs and the document count.
- Changing an existing UNID: save a document in the target, fetch it again, change `UniversalID`, save, and check whether the old and new UNIDs can each be found. Tried once with a non-zero first half and once with all zeros.

The test agent deleted its documents and temporary databases when it finished.

---

## What about Java and SSJS?

| Language | Class | Setting the UNID |
|---|---|---|
| Java | `Document` | `setUniversalID(String)`; a duplicate throws `NotesError.NOTES_MIN_ERROR_CODE` (4000) ([Java reference](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC_JAVA.html)) |
| SSJS | `NotesDocument` | `setUniversalID(unid)`; a duplicate results in an exception ([SSJS reference](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_UniversalID.html)) |

Both pages state the same rules as LotusScript: modifying an existing document's UNID makes it a new document, and saving a second document with the same UNID fails. `copyAllItems` and `copyToDatabase` exist in Java and SSJS as well, so the approaches here should carry over, but I only tested them in LotusScript.
