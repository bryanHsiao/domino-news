---
title: "GetDocumentByUNID didn't fail, so the document is there? Writing a Notes migration you can re-run"
description: "A batch move that keeps UNIDs has to check the target before each save if it's going to be re-run. Testing showed GetDocumentByUNID returning an object instead of raising 4091 in two cases: a deletion stub left by a deleted document, and an empty object on a parent's UNID when a response was saved first. This piece gives a corrected check, the full batch program, and how to repoint doclinks at the target afterwards. The re-run check was tested on Notes 12.0.2 and 14.5.1; doclink repointing on 12.0.2 only."
pubDate: 2027-01-07T07:30:00+08:00
lang: en
slug: rerunnable-unid-migration
tags:
  - "LotusScript"
  - "Migration"
  - "Tutorial"
sources:
  - title: "GetDocumentByUNID (NotesDatabase) (raises 4091 when not found) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETDOCUMENTBYUNID_METHOD.html"
  - title: "IsValid (NotesDocument) (False = deletion stub) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISVALID_PROPERTY_DOC.html"
  - title: "IsDeleted (NotesDocument) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISDELETED_PROPERTY_8893_ABOUT.html"
  - title: "Size (NotesDocument) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SIZE_PROPERTY_DOC.html"
  - title: "Remove (NotesDocument) (soft deletion) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REMOVE_METHOD_DOC.html"
  - title: "DbReplicaID (NotesRichTextDocLink) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DBREPLICAID_PROPERTY_RTDOCLINK.html"
  - title: "ServerHint (NotesRichTextDocLink) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SERVERHINT_PROPERTY_RTDOCLINK.html"
relatedJava: ["Database", "Document", "RichTextDoclink"]
relatedSsjs: ["NotesDatabase", "NotesDocument", "NotesRichTextDoclink"]
---

[Moving Notes documents to another database: how do you keep their original UNIDs?](/domino-news/en/posts/preserve-unid-across-databases/) compared three ways to move documents; in most cases you use `CopyAllItems` and set `UniversalID` before the first save. A real batch move needs two more things. If it stops halfway, or you need to move more documents later, the program has to be safe to re-run. And if the source database will be retired, doclinks inside the documents have to point at the new one.

Re-running depends on checking the target before each save, because a UNID can't repeat within one database and saving a second copy raises error 4000. The docs say `GetDocumentByUNID` raises 4091 when nothing matches, so my first check was simply "4091 means it isn't there." When I ran the whole batch program, that check lost a document: the target was empty, yet one document was treated as already moved and skipped.

This piece starts there: what `GetDocumentByUNID` actually returns, how to fix the check, the full batch program, and finally repointing doclinks. The re-run tests ran on Notes 12.0.2 and 14.5.1; the doclink tests on 12.0.2 only.

---

## TL;DR

- **`GetDocumentByUNID` not raising an error doesn't mean the document exists.** A deletion stub left behind by a deleted document, and an empty object on a parent's UNID when its response was saved first, both come back as objects instead of error 4091.
- **A check that only looks for 4091 misses documents.** When responses move first, the parent is treated as already present and skipped; a document deleted from the target is never restored on a re-run.
- **Once you have an object, check three things**: `IsValid` is True, `IsDeleted` is False, and `Size` is greater than 0. With that, child-first order, re-runs and re-copying after a deletion all come out right.
- **Repointing doclinks**: set `DbReplicaID` on links that point at the source to the target's replica ID and save; the link then points at the same document in the target (tested on 12.0.2). `ServerHint` doesn't change with it.

---

## What GetDocumentByUNID returns

The [`GetDocumentByUNID`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETDOCUMENTBYUNID_METHOD.html) reference says "Not matching the UNID to a document in the database raises lsERR_NOTES_BAD_UNID (4091)." I set up four states in a target database and looked up the same UNID in each:

| State in the target | What `GetDocumentByUNID` returns | Check that only looks for 4091 |
|---|---|---|
| The UNID never existed | Error 4091 | Not there (correct) |
| A response was saved first; looking up its parent's UNID | An object: `IsValid` True, `IsDeleted` False, **`Size` 0**, no `Subject` | **There (wrong)** |
| A real document | An object: `IsValid` True, `Size` 93, has `Subject` | There (correct) |
| After the document is deleted | An object: **`IsValid` False**, `IsDeleted` False, empty NoteID | **There (wrong)** |

The `GetDocumentByUNID` reference doesn't mention deleted documents, but the [`IsValid`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISVALID_PROPERTY_DOC.html) reference reads "False indicates that the document is a deletion stub.", and the object returned after the deletion had `IsValid` False.

I couldn't find anything in the docs about the response-first case, so what follows is only what I observed. Save just the "response to the response" into an empty target, then look up its parent's ("response") UNID, and you get an object with Size 0 and no `Subject`, which `AllDocuments` doesn't count. Then save the real "response": there's no error 4000, and it ends up with the same NoteID as that empty object. It looks as if Notes reserves a slot in the database under the parent UNID taken from `$REF`, and the real parent takes it over when it arrives.

The slot only causes trouble for the check. Moving children first is otherwise fine: after saving "response to the response", then "response", then the parent, every `$REF` matched and `Responses` counted correctly.

---

## A corrected check

Once you have an object, look at three properties:

```lotusscript
Function HasUnid(db As NotesDatabase, unid As String) As Boolean
	Dim d As NotesDocument
	On Error 4091 GoTo notFound          ' this UNID doesn't exist at all
	Set d = db.GetDocumentByUNID(unid)
	If d Is Nothing Then Exit Function
	If Not d.IsValid Then Exit Function  ' deletion stub
	If d.IsDeleted Then Exit Function
	HasUnid = (d.Size > 0)               ' the empty object on a parent's UNID has Size 0
	Exit Function
notFound:
	HasUnid = False
	Exit Function
End Function
```

- `IsValid` reflects the state when you got the object. [`IsDeleted`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISDELETED_PROPERTY_8893_ABOUT.html) reflects the current state; its reference says "IsDeleted indicates the current state. IsValid indicates the initial state." and that True means a deletion stub. In my test, though, a freshly fetched deletion stub had `IsDeleted` False; `IsValid` is what caught it. Keep `IsDeleted` for a document deleted after you fetched it, not as a substitute for `IsValid`.
- [`Size`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SIZE_PROPERTY_DOC.html) is the document's size in bytes, attachments included. In testing, real documents were between 74 and 110 bytes and the empty object was 0; that's what rules it out.

Applied to the four states, the check returns "no, no, yes, no", all correct.

One more thing: the [`Remove`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REMOVE_METHOD_DOC.html) reference notes that if "Allow soft deletions" is enabled, a deletion is only a soft deletion. I didn't test what a soft-deleted document looks like to this check.

---

## The full batch program

`CopyKeepUnid` is the same as in the UNID-preserving piece; `HasUnid` is the version above:

```lotusscript
Function CopyKeepUnid(src As NotesDocument, target As NotesDatabase) As NotesDocument
	Dim nd As NotesDocument
	Set nd = target.CreateDocument
	Call src.CopyAllItems(nd, True)
	nd.UniversalID = src.UniversalID   ' must be set before the first save
	Call nd.Save(True, False)
	Set CopyKeepUnid = nd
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
	Print "Copied " & copied & ", skipped " & skipped & " (already in target)"
End Sub
```

In the test, documents deliberately went children first, parent last:

| | Old check, 4091 only (4 documents) | Corrected check (3 documents) |
|---|---|---|
| First run | Copied 3, skipped 1: "response" treated as present and never moved | Copied 3, skipped 0, all parent-response links intact |
| Re-run unchanged | Copied 0, skipped 4 | Copied 0, skipped 3 |
| After deleting "response" from the target | Judged present, so a re-run skips it | Judged absent; saving it again works and the links match |

The old check's extra document was the one with doclinks in its body and has nothing to do with the hierarchy. The last row comes from the single-state tests in the previous section: check, then save directly, without re-running the whole batch. The re-saved "response" got the same NoteID it had before the deletion.

In the test the documents came from a fixed-order array, and the loop and check were the lines above. Getting documents through `UnprocessedDocuments` and opening the target with `New NotesDatabase` weren't part of the test, so try it on a test database first. The program only copies and never deletes the source. Decide whether to delete the source documents once you've checked the target.

---

## Afterwards: repointing doclinks at the target

`CopyAllItems` copies rich text as is, so doclinks in the body still point at the source. If you'll retire the source, you can repoint them. [`DbReplicaID`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DBREPLICAID_PROPERTY_RTDOCLINK.html) is Read-write and the UNIDs are already preserved, so changing the replica ID is enough:

```lotusscript
' Repoint doclinks in one rich text item of doc from fromId to toId; returns how many changed
' itemName must be a rich text item; a plain item with that name fails at the Set rti line
Function RepointLinks(doc As NotesDocument, itemName As String, fromId As String, toId As String) As Integer
	Dim rti As NotesRichTextItem, nav As NotesRichTextNavigator, dl As NotesRichTextDocLink
	Dim n As Integer
	Set rti = doc.GetFirstItem(itemName)
	If rti Is Nothing Then Exit Function
	Set nav = rti.CreateNavigator
	If nav.FindFirstElement(RTELEM_TYPE_DOCLINK) Then
		Do
			Set dl = nav.GetElement
			If dl.DbReplicaID = fromId Then
				dl.DbReplicaID = toId
				n = n + 1
			End If
		Loop While nav.FindNextElement(RTELEM_TYPE_DOCLINK)
	End If
	If n > 0 Then
		Call rti.Update
		Call doc.Save(True, False)
	End If
	RepointLinks = n
End Function
```

Call `RepointLinks(doc, "Body", srcDb.ReplicaID, dstDb.ReplicaID)` for each document in the target. Only links pointing at the source change; links to other databases are left alone.

The test document's body had two doclinks, one to the parent in the source and one to a document in a third database. After changing, saving and reading the document back, I used only the replica ID and UNID stored in each link to open the database and find the document:

| | Before | After |
|---|---|---|
| Doclink to the parent | Points at the source | **Points at the target**; finds the parent in the target, and the view too |
| Doclink to the third database | Points at the third database | Unchanged |
| `ServerHint` of the parent doclink | The source's server | **Unchanged**, still the source's server |

The lines that change the link were tested; the `itemName` parameter, the early exit when the item is missing, and saving only when something changed were added when I turned it into a function. I didn't click the changed links in the Notes client; "finds" was checked with `OpenByReplicaID` and `GetDocumentByUNID`. This part was tested on 12.0.2 only.

[`ServerHint`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SERVERHINT_PROPERTY_RTDOCLINK.html) is the server name stored in the link, also Read-write; the docs say it's an empty string for a local database. If the target lives on a different server from the source, you may need to set it to the target's server as well. I didn't test that.

This also only covers links inside the documents you moved. Documents in other databases that link to the source aren't touched.

For comparison: with the UNID-preserving piece's DXL approach (a same-UNID placeholder replaced via DXL), doclinks pointing at the source are rewritten to the target during import. This time I added a doclink to a third database, and the DXL import left it unchanged (also tested on 12.0.2 only).

---

## Appendix: how the tests were run

**Environment**: Notes 12.0.2 FP5 on Traditional Chinese Windows 64-bit, and Notes 14.5.1 FP2 on a second 64-bit Windows machine. The four `GetDocumentByUNID` states, the old and new checks, and the batch program ran on both versions with the same results. Repointing doclinks, and how a DXL import treats a link to a third database, ran on 12.0.2 only.

**Test data**: a "parent" in the test database, a "response" to it created with `MakeResponse`, and a "response to the response". For the doclink test, a separate document whose body had two links added with `AppendDocLink`, one to the parent and one to a document in a third database.

**Targets**: blank databases created from the test database with `CreateCopy`, holding the design but no documents. Each test used its own.

**How each result was judged**:

- The four states: look up with `GetDocumentByUNID` and record whether it raised an error, returned Nothing, or returned an object; for an object, read `NoteID`, `IsValid`, `IsDeleted`, `Size` and whether it has `Subject`.
- Parent-response links: only documents that are valid, not deleted and with `Size` above 0 count; read `ParentDocumentUNID` and `Responses.Count`.
- Doclinks: walk the body's doclinks with `NotesRichTextNavigator`, open the stored replica ID with `OpenByReplicaID`, then look up the stored UNID and the view UNID.

The test programs delete their test documents and temporary databases when they finish.

---

## What about Java and SSJS?

| Language | Look up | Properties for the check | Repoint a doclink |
|---|---|---|---|
| Java | `Database.getDocumentByUNID`; throws `NotesError.NOTES_ERR_BAD_UNID` (4091) when not found ([Java reference](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETDOCUMENTBYUNID_METHOD_JAVA.html)) | `Document.isValid()`, `isDeleted()`, `getSize()` | `RichTextDoclink.setDBReplicaID` |
| SSJS | `NotesDatabase.getDocumentByUNID`; an exception if the UNID is invalid | `NotesDocument.isValid()`, `isDeleted()`, `getSize()` ([SSJS reference](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_IsValid.html)) | `NotesRichTextDoclink.setDBReplicaID` |

The methods line up, so the check carries over. I only tested in LotusScript, though, and didn't verify whether Java and SSJS see the same Size-0 empty object.
