---
title: "GetDocumentByUNID 沒報錯，文件就在嗎？寫一支能重跑的 Notes 搬移程式"
description: "保留 UNID 的批次搬移程式，重跑前要先查目標庫有沒有這份文件。實測發現 GetDocumentByUNID 在兩種情況不報 4091 而是回傳物件：刪除後留下的 deletion stub，以及回覆文件先存進來時父文件 UNID 上的空物件。這篇給出改過的判斷、整支批次程式，以及搬完後把 doclink 改指目標庫的做法。重跑判斷在 Notes 12.0.2 和 14.5.1 上實測，doclink 改指只測了 12.0.2。"
pubDate: 2027-01-07T07:30:00+08:00
lang: zh-TW
slug: rerunnable-unid-migration
tags:
  - "LotusScript"
  - "Migration"
  - "Tutorial"
sources:
  - title: "GetDocumentByUNID (NotesDatabase)（找不到報 4091）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETDOCUMENTBYUNID_METHOD.html"
  - title: "IsValid (NotesDocument)（False＝deletion stub）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISVALID_PROPERTY_DOC.html"
  - title: "IsDeleted (NotesDocument) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISDELETED_PROPERTY_8893_ABOUT.html"
  - title: "Size (NotesDocument) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SIZE_PROPERTY_DOC.html"
  - title: "Remove (NotesDocument)（soft deletion）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REMOVE_METHOD_DOC.html"
  - title: "DbReplicaID (NotesRichTextDocLink) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DBREPLICAID_PROPERTY_RTDOCLINK.html"
  - title: "ServerHint (NotesRichTextDocLink) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SERVERHINT_PROPERTY_RTDOCLINK.html"
relatedJava: ["Database", "Document", "RichTextDoclink"]
relatedSsjs: ["NotesDatabase", "NotesDocument", "NotesRichTextDoclink"]
---

〈[把 Notes 文件搬到另一個資料庫，怎麼保留原本的 UNID？](/domino-news/posts/preserve-unid-across-databases/)〉比較了三種搬法，一般情況用 `CopyAllItems` 加上存檔前設 `UniversalID`。真的要整批搬，還有兩件事要處理：搬到一半中斷、或之後要補搬時，程式要能重跑；搬完要停用來源庫的話，文件裡的 doclink 要改指新庫。

重跑的關鍵是存檔前先查目標庫有沒有這份文件，因為同一個庫裡 UNID 不能重複，存第二份會報錯 4000。官方說 `GetDocumentByUNID` 找不到會報 4091，所以我一開始的判斷就是「報 4091 才算沒有」。實際跑整支批次程式，這個判斷漏掉了文件：目標庫明明是空的，卻有一份被當成已經搬過而跳過。

這篇從那裡講起：`GetDocumentByUNID` 會回哪幾種結果、判斷要怎麼改、整支批次程式長什麼樣，最後是 doclink 改指。重跑判斷的測試在 Notes 12.0.2 和 14.5.1 上都跑過，doclink 改指只在 12.0.2 上跑過。

---

## 重點摘要

- **`GetDocumentByUNID` 沒報錯，不代表文件在。** 刪除後留下的 deletion stub、回覆文件比父文件先存進來時父文件 UNID 上的空物件，兩種情況都會回傳物件，不報 4091。
- **只看 4091 的判斷會漏搬。** 回覆先搬時，父文件會被當成已經存在而跳過；目標庫刪過的文件，重跑時也補不回來。
- **拿到物件後再看三件事**：`IsValid` 是 True、`IsDeleted` 是 False、`Size` 大於 0，才算真的有這份文件。改過之後，子文件先搬、重跑、刪除後補搬都正確。
- **doclink 改指**：把指向來源庫的 doclink 的 `DbReplicaID` 改成目標庫，存檔後就指向目標庫裡的同一份文件（12.0.2 實測）。`ServerHint` 不會跟著改。

---

## GetDocumentByUNID 會回什麼

[`GetDocumentByUNID`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETDOCUMENTBYUNID_METHOD.html) 的官方說明寫的是「Not matching the UNID to a document in the database raises lsERR_NOTES_BAD_UNID (4091).」我在目標庫裡造出四種狀態，逐一查同一個 UNID：

| 目標庫裡的狀態 | `GetDocumentByUNID` 的結果 | 只看 4091 的判斷 |
|---|---|---|
| 從來沒有這個 UNID | 報錯 4091 | 沒有（對） |
| 回覆文件先存進來，查它的父文件 UNID | 物件：`IsValid` True、`IsDeleted` False、**`Size` 0**、沒有 `Subject` | **有（錯）** |
| 真的文件 | 物件：`IsValid` True、`Size` 93、有 `Subject` | 有（對） |
| 文件刪除之後 | 物件：**`IsValid` False**、`IsDeleted` False、NoteID 空白 | **有（錯）** |

`GetDocumentByUNID` 的說明沒提刪除的情況，不過 [`IsValid`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISVALID_PROPERTY_DOC.html) 的說明寫「False indicates that the document is a deletion stub.」，實測刪除後拿到的物件 `IsValid` 正是 False。

回覆先存進來那種，官方文件我沒找到說明，以下是實測看到的現象。只把「回覆的回覆」存進空的目標庫，再查它的父文件（「回覆」）的 UNID，會拿到一個 Size 0、沒有 `Subject` 的物件，`AllDocuments` 也不算它。接著把真正的「回覆」存進去，不會報 4000，存完的 NoteID 跟那個空物件一樣。看起來 Notes 會先用 `$REF` 裡的父文件 UNID 佔一個位置，等真正的父文件存進來再接手。

這個佔位只在判斷時會造成問題。子文件先搬本身沒有問題：三份文件照「回覆的回覆 → 回覆 → 父」的順序存完，`$REF` 全部對得上，`Responses` 也數得到。

---

## 改過的判斷

拿到物件之後，再看三個屬性：

```lotusscript
Function HasUnid(db As NotesDatabase, unid As String) As Boolean
	Dim d As NotesDocument
	On Error 4091 GoTo notFound          ' 完全沒有這個 UNID
	Set d = db.GetDocumentByUNID(unid)
	If d Is Nothing Then Exit Function
	If Not d.IsValid Then Exit Function  ' deletion stub
	If d.IsDeleted Then Exit Function
	HasUnid = (d.Size > 0)               ' 回覆先存進來時，父文件 UNID 上的空物件 Size 是 0
	Exit Function
notFound:
	HasUnid = False
	Exit Function
End Function
```

- `IsValid` 反映的是取得物件那一刻的狀態。[`IsDeleted`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISDELETED_PROPERTY_8893_ABOUT.html) 則是當下的狀態，官方說明寫「IsDeleted indicates the current state. IsValid indicates the initial state.」，也寫 True 代表 deletion stub。不過實測刪除後剛取到的 stub，`IsDeleted` 讀到的是 False，真正擋下它的是 `IsValid`。`IsDeleted` 留著是防「取得之後才被刪」的情況，不能拿它取代 `IsValid`。
- [`Size`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SIZE_PROPERTY_DOC.html) 是文件的位元組數，含附件。實測真的文件 Size 在 74 到 110 之間，那個空物件是 0；用它排除空物件。

四種狀態套用這個判斷，結果是「沒有、沒有、有、沒有」，都對。

還有一點要知道：[`Remove`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REMOVE_METHOD_DOC.html) 的說明寫著，資料庫開了「Allow soft deletions」時，刪除只是軟刪除。軟刪除的文件查起來是什麼狀態，我沒有測。

---

## 整支批次程式

`CopyKeepUnid` 跟保留 UNID 那篇一樣，`HasUnid` 換成上面的版本：

```lotusscript
Function CopyKeepUnid(src As NotesDocument, target As NotesDatabase) As NotesDocument
	Dim nd As NotesDocument
	Set nd = target.CreateDocument
	Call src.CopyAllItems(nd, True)
	nd.UniversalID = src.UniversalID   ' 一定要在第一次存檔之前設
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
		Print "開不了目標庫"
		Exit Sub
	End If

	Set col = srcDb.UnprocessedDocuments    ' 選取的文件；整庫搬可改 srcDb.AllDocuments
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
	Print "複製 " & copied & " 份，略過 " & skipped & " 份（目標庫已有這份文件）"
End Sub
```

實測時文件故意照「子文件先、父文件後」的順序跑：

| | 只看 4091 的舊判斷（4 份文件） | 改過的判斷（3 份文件） |
|---|---|---|
| 第一次跑 | 複製 3、略過 1：「回覆」被當成已存在，沒搬到 | 複製 3、略過 0，父子關係都接上 |
| 原封不動再跑 | 複製 0、略過 4 | 複製 0、略過 3 |
| 刪掉目標庫的「回覆」之後 | 判斷成「有」，重跑會略過它 | 判斷成「沒有」；重存成功，父子關係接上 |

舊判斷多的那一份，是內文有 doclink 的文件，跟父子關係無關。最後一列取自上一節四種狀態的單項測試：先判斷，再直接重存，沒有重跑整支批次。刪除後重存的「回覆」，NoteID 跟刪除前一樣。

測試時文件來源是固定順序的陣列，迴圈和判斷是上面這幾行；`UnprocessedDocuments` 取文件、`New NotesDatabase` 開目標庫這兩處沒在測試裡跑，第一次用請先拿測試庫試。這支程式只複製、不刪來源，確認目標庫沒問題之後，要不要刪來源文件再另外決定。

---

## 搬完之後：把 doclink 改指目標庫

`CopyAllItems` 會把 rich text 原樣複製，內文裡的 doclink 還是指向來源庫。如果之後要停用來源庫，可以把這些連結改指目標庫。[`DbReplicaID`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DBREPLICAID_PROPERTY_RTDOCLINK.html) 是 Read-write，UNID 又已經保留，所以只要改 Replica ID：

```lotusscript
' 把 doc 的某個 rich text 欄位裡、指向 fromId 的 doclink 改成指向 toId，回傳改了幾個
' itemName 要是 rich text 欄位，同名的一般欄位會在 Set rti 這行出錯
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

用法是在目標庫逐份文件呼叫 `RepointLinks(doc, "Body", srcDb.ReplicaID, dstDb.ReplicaID)`。只改指向來源庫的連結，指向其他資料庫的不動。

測試用的文件內文有兩個 doclink，一個連到來源庫的父文件，一個連到第三個資料庫的文件。在目標庫裡改完、存檔、重新讀回，再只拿連結記的 Replica ID 和 UNID 去開庫找文件：

| | 改之前 | 改之後 |
|---|---|---|
| 連到父文件的 doclink | 指向來源庫 | **指向目標庫**，找得到目標庫裡的父文件，view 也找得到 |
| 連到第三個庫的 doclink | 指向第三個庫 | 沒變 |
| 父文件 doclink 的 `ServerHint` | 來源庫的伺服器 | **沒變**，還是來源庫的伺服器 |

改連結那幾行實測過；`itemName` 參數、找不到欄位就跳出、有改才存檔，是整理成函式時加的。我沒有在 Notes 用戶端實際點開改過的連結，「找得到」是用 `OpenByReplicaID` 加 `GetDocumentByUNID` 確認的。這部分只在 12.0.2 上測過。

[`ServerHint`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SERVERHINT_PROPERTY_RTDOCLINK.html) 是連結記的伺服器名稱，也是 Read-write，官方說明寫本機資料庫時是空字串。目標庫跟來源庫在不同伺服器上的話，可能要一併改成目標庫的伺服器；這一步我沒有測。

另外，這只處理搬過去的文件裡的連結。其他沒搬的資料庫裡，如果有文件連到來源庫，那些連結不會被改到。

對照一下：用保留 UNID 那篇的 DXL 做法（同 UNID 空殼加 DXL 取代）搬，匯入時指向來源庫的 doclink 會自動改成目標庫；這次多測了一個指向第三個庫的 doclink，DXL 匯入後沒有變（這條也只在 12.0.2 測過）。

---

## 附錄：測試怎麼做

**環境**：Notes 12.0.2 FP5，繁中 Windows 64 位元；Notes 14.5.1 FP2，另一台 Windows 64 位元。`GetDocumentByUNID` 的四種狀態、新舊判斷、整支批次程式，兩個版本都跑過，結果一致。doclink 改指、DXL 匯入對第三個庫連結的影響，只在 12.0.2 上跑過。

**測試資料**：在測試庫建「父文件」、用 `MakeResponse` 建它的「回覆」、再建「回覆」的「回覆的回覆」。doclink 測試另外建一份文件，內文用 `AppendDocLink` 放兩個連結，一個連到父文件，一個連到第三個資料庫裡的文件。

**目標庫**：用 `CreateCopy` 從測試庫建的空白資料庫，只有設計、沒有文件。每組測試各用一個。

**各項怎麼判斷**：

- 四種狀態：用 `GetDocumentByUNID` 查，記下是報錯、回傳 Nothing 還是物件；是物件就讀 `NoteID`、`IsValid`、`IsDeleted`、`Size`、有沒有 `Subject`。
- 父子關係：只認 `IsValid`、沒刪除、`Size` 大於 0 的文件，讀 `ParentDocumentUNID` 和 `Responses.Count`。
- doclink：用 `NotesRichTextNavigator` 逐一讀內文的 doclink，用 `OpenByReplicaID` 開它記的 Replica ID，再用它記的 UNID 找文件、用 view UNID 找 view。

測試程式跑完會刪掉測試文件和暫存資料庫。

---

## 同類別在其他語言

| 語言 | 查文件 | 判斷用的屬性 | 改 doclink |
|---|---|---|---|
| Java | `Database.getDocumentByUNID`，找不到丟 `NotesError.NOTES_ERR_BAD_UNID`（4091）（[Java 說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETDOCUMENTBYUNID_METHOD_JAVA.html)） | `Document.isValid()`、`isDeleted()`、`getSize()` | `RichTextDoclink.setDBReplicaID` |
| SSJS | `NotesDatabase.getDocumentByUNID`，UNID 無效時丟例外 | `NotesDocument.isValid()`、`isDeleted()`、`getSize()`（[SSJS 說明](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_IsValid.html)） | `NotesRichTextDoclink.setDBReplicaID` |

方法都對得上，判斷可以照搬。不過我只在 LotusScript 上實測過，Java 和 SSJS 碰到那個 Size 0 的空物件時是不是一樣，沒有驗證。
