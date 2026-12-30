---
title: "把 Notes 文件搬到另一個資料庫，怎麼保留原本的 UNID？"
description: "外部系統、網頁網址、別的資料庫都記著文件的 UNID，可是用 CopyToDatabase 搬過去，UNID 就全換了。這篇在 Notes 12.0.2 上實測三種搬法：CopyToDatabase、CopyAllItems 加上存檔前設 UniversalID、先放同 UNID 空殼再用 DXL 取代，比較 UNID、父子關係、附件、建立時間和 doclink 的結果，也補上重跑搬移時會撞到的限制。"
pubDate: 2027-01-06T07:30:00+08:00
lang: zh-TW
slug: preserve-unid-across-databases
tags:
  - "LotusScript"
  - "Migration"
  - "Tutorial"
sources:
  - title: "UniversalID (NotesDocument)（Read-write、改既有文件會變新文件、重複報 4000）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html"
  - title: "Examples: UniversalID property (NotesDocument)（官方範例：新文件指定 UNID）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_UNIVERSALID_PROPERTY_DOC.html"
  - title: "CopyAllItems (NotesDocument) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COPYALLITEMS_METHOD.html"
  - title: "CopyToDatabase (NotesDocument) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COPYTODATABASE_METHOD.html"
  - title: "GetDocumentByUNID (NotesDatabase)（找不到報 4091）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETDOCUMENTBYUNID_METHOD.html"
  - title: "DbReplicaID (NotesRichTextDocLink) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DBREPLICAID_PROPERTY_RTDOCLINK.html"
  - title: "@DocumentUniqueID (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/12.0.0/basic/H_DOCUMENTUNIQUEID.html"
relatedJava: ["Document"]
relatedSsjs: ["NotesDocument"]
---

你要把一批結案的申請單從 A 資料庫搬到封存庫。麻煩在於，這些文件的 UNID 早就被別的地方記下來了：外部系統的資料表存著它、網頁網址裡有 `/0/<UNID>`、其他資料庫用它當查找的鍵值。

用 `CopyToDatabase` 搬過去，程式很短，跑完也沒報錯。可是封存庫裡每份文件的 UNID 都換了，那些記著舊 UNID 的地方全部對不上。

UNID 是什麼、跟 NoteID 差在哪，〈[NoteID、UNID、@DocumentUniqueID：Domino 文件的三個 ID 到底差在哪](/domino-news/posts/notes-document-ids/)〉講過了；用 DXL 搬為什麼也會換 UNID，見〈[用 DXL 搬 Notes 文件，為什麼中文變亂碼、UNID 也換了？](/domino-news/posts/dxl-file-encoding-replica-test/)〉。這篇回答下一個問題：**只搬一部分文件，又要保留 UNID，該怎麼做？** 我在 Notes 12.0.2 上把三種做法各跑了一遍，結果整理在下面。

---

## 重點摘要

- **要保留 UNID，最直接的做法**：在目標庫建新文件，用 `CopyAllItems` 複製所有欄位，**存檔前**把 `UniversalID` 設成原本的值。UNID、父子關係、附件和建立時間都會保留下來。
- **`CopyToDatabase` 複製到非 replica 的庫會換 UNID**，但第一次複製時換法有規律：前半換掉、後半保留。回覆文件記父文件的欄位也照同樣規則改寫，所以父子一起搬過去，關係還接得上。
- **用 DXL 也能保留 UNID**，前提是目標庫先有同 UNID 的文件可以取代。實測發現 DXL 匯入會把指向來源庫的 doclink 改成指向目標庫，前兩種做法不會。
- **重跑之前要先查**：同一個庫裡 UNID 不能重複，存第二份會報錯 4000。改既有文件的 UNID 也不是改名，原文件會留著，另外多出一份。

---

## 先看結論：三種做法比一比

同一份父文件（內文、附件）加一份回覆文件（內文有一個連回父文件的 doclink），用三種方式搬到三個不同的空白資料庫：

| | `CopyToDatabase` | `CopyAllItems`＋設 `UniversalID` | 同 UNID 空殼＋DXL 取代 |
|---|---|---|---|
| UNID | **換新**（第一次複製：前半換、後半留） | 保留 | 保留 |
| 父子關係 | 還在 | 還在 | 還在 |
| 附件 | 還在 | 還在 | 還在 |
| 建立時間（`Created`） | 跟來源相同（第一次複製） | 跟來源相同 | 跟來源相同 |
| 內文的 doclink 指向 | 來源庫、舊 UNID | 來源庫、原 UNID | **目標庫**、原 UNID |
| 同一份再搬一次 | 不報錯，多一份新文件 | 報錯 4000 | 重建空殼會報 4000；跳過空殼直接匯入則原地取代（依 DXL 那篇的實測） |

怎麼選：

- **一般情況用 `CopyAllItems`＋設 `UniversalID`。** 程式最短，結果最好預期。
- **搬完要停用來源庫，又希望文件裡的 doclink 改指新庫**，用 DXL 那一種。
- **整個資料庫都要搬**，直接做 New Copy 或 New Replica 就好，UNID 會整批保留，不用寫程式（[DXL 那篇](/domino-news/posts/dxl-file-encoding-replica-test/)測過）。

另外，NoteID 不用管。它只在單一資料庫檔案裡有意義，而且是唯讀的，搬到別的庫不保證相同，也不能指定。

---

## 做法一：CopyAllItems＋存檔前設 UniversalID

`UniversalID` 這個屬性，官方標的是 Read-write（[UniversalID 說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html)）。官方的[範例程式](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_UNIVERSALID_PROPERTY_DOC.html)就是建一份新文件，把 UNID 設成 `"AAAABBBBCCCCDDDDEEEEFFFF" + topicID`，再存檔。所以在新文件存檔前指定 UNID，是官方示範過的用法。

搬移時把這個做法跟 [`CopyAllItems`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COPYALLITEMS_METHOD.html) 合在一起：

```lotusscript
Function CopyKeepUnid(src As NotesDocument, target As NotesDatabase) As NotesDocument
	Dim nd As NotesDocument
	Set nd = target.CreateDocument
	Call src.CopyAllItems(nd, True)    ' 所有欄位照原名複製過去
	nd.UniversalID = src.UniversalID   ' 一定要在第一次存檔之前設
	Call nd.Save(True, False)
	Set CopyKeepUnid = nd
End Function
```

實測結果：

- **UNID** 跟來源一樣。
- **父子關係**還在。回覆文件記父文件的地方是 `$REF` 欄位，存的就是父文件的 UNID。`CopyAllItems` 把 `$REF` 原樣複製過去，父文件的 UNID 也沒變，所以對得上。前提是父文件也要搬過去。
- **附件**還在。
- **建立時間（`Created`）** 跟來源一樣。新文件明明是幾秒後才建的，讀出來的卻是來源的建立時間。官方的 Created 說明沒提這件事；從 `CopyToDatabase` 的結果看（見下一節），`Created` 應該是跟著 UNID 的後半走。
- **內文裡的 doclink** 還是指向來源庫。如果之後要停用來源庫，這些連結會斷。`NotesRichTextDocLink` 的 [`DbReplicaID`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DBREPLICAID_PROPERTY_RTDOCLINK.html) 官方標為 Read-write，理論上可以逐一改成目標庫，這個我沒有實測。

### 批次搬移，重跑也不會出錯

同一個庫裡不能有兩份同 UNID 的文件，存第二份會報錯 4000（下面「兩個限制」有實測）。所以搬移程式如果要能重跑，存檔前要先查目標庫有沒有這份。[`GetDocumentByUNID`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETDOCUMENTBYUNID_METHOD.html) 找不到文件時，官方寫明會報 `lsERR_NOTES_BAD_UNID`（4091），可以拿來判斷：

```lotusscript
Function HasUnid(db As NotesDatabase, unid As String) As Boolean
	Dim d As NotesDocument
	On Error 4091 GoTo notFound    ' lsERR_NOTES_BAD_UNID：找不到這個 UNID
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
	Print "複製 " & copied & " 份，略過 " & skipped & " 份（目標庫已有同 UNID）"
End Sub
```

`CopyKeepUnid` 裡的每一行都實測過，這支批次程式則沒有另外整支跑過，用之前先拿測試庫試一次。這裡只複製、不刪來源；確認目標庫沒問題之後，要不要刪來源文件再另外決定。

---

## 做法二：CopyToDatabase 的 UNID 是怎麼換的

[`CopyToDatabase`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COPYTODATABASE_METHOD.html) 的官方說明只寫了會複製並存檔，沒提 UNID。[`@DocumentUniqueID`](https://help.hcl-software.com/dom_designer/12.0.0/basic/H_DOCUMENTUNIQUEID.html) 的說明則寫到，複製貼上的文件會拿到新的 UNID。實測 `CopyToDatabase` 也一樣會換，但換法有規律：

| | UNID |
|---|---|
| 來源 父文件 | `D41437A03D1B0919` `48258EDD001ECDBB` |
| 來源 回覆 | `21FE025BBD3BC790` `48258EDD001ECDBC` |
| 複製後 父文件 | `48258EDD001ECED5` `48258EDD001ECDBB` |
| 複製後 回覆 | `48258EDD001ECED5` `48258EDD001ECDBC` |

（為了好讀，我把 32 個字元拆成前後兩半。）

- **後半保留，前半換掉。** 這次複製到同一個目標庫的兩份文件，換上的前半相同（但同一份第二次複製時前半也變了，見下）。這個前半看起來像時間值，跟同一批建立的資料庫的 Replica ID 很接近，但它到底取自哪裡，官方沒寫，我也沒有再驗證。
- **回覆的 `$REF` 照同樣規則改寫**，變成 `48258EDD001ECED5` `48258EDD001ECDBB`，剛好是父文件複本的新 UNID。所以父子一起搬，關係接得上。我另外只複製回覆文件到另一個庫（父文件不在那裡），`$REF` 一樣被改寫成那個庫的前半。
- **建立時間不變**，後半也沒變。我推測兩者有關，這也是上一節推論 `Created` 跟著 UNID 後半走的根據。
- **內文的 doclink 沒有改寫**，還是指向來源庫和父文件的舊 UNID。
- **同一份文件再複製到同一個庫一次，會拿到完全不同的 UNID**（前後半都變），不報錯，目標庫就多一份重複的文件。所以用 `CopyToDatabase` 寫的搬移程式，重跑會產生重複文件。

這一節的測試我在 Notes 14.5.1 FP2 上也重跑了一次，規律都一樣：第一次複製時前半換、後半留，`$REF` 跟著改寫，建立時間不變，第二次複製前後半都換。

---

## 做法三：先放同 UNID 空殼，再用 DXL 取代

[DXL 那篇](/domino-news/posts/dxl-file-encoding-replica-test/)測過，`NotesDXLImporter` 用預設的 CREATE 模式匯入，一律拿到新 UNID。要保留 UNID，目標庫得先有同 UNID 的文件，再用取代模式蓋過去。

做法是先在目標庫建只有 `Form` 欄位的空殼，把 `UniversalID` 設成來源的值存檔，再這樣匯入：

```lotusscript
dxi.DocumentImportOption = DXLIMPORTOPTION_REPLACE_ELSE_CREATE
dxi.ReplicaRequiredForReplaceOrUpdate = False   ' 兩個庫不是 replica，要關掉這個檢查
Call dxi.Import(exporter.Export(doc), dstDb)
```

實測 UNID、父子關係、附件、建立時間都保留，空殼被原地取代，文件數沒有增加。

跟前兩種做法不同的是 doclink。匯出的 DXL 裡，doclink 長這樣（伺服器名稱省略）：

```xml
<doclink document='D41437A03D1B091948258EDD001ECDBB'
  view='D2F69F4C33FEF28D48258ED7004CD946'
  database='48258ED7004CD944' description='父文件' ...>
```

`database` 是來源庫的 Replica ID。匯入後再讀這個 doclink，`DbReplicaID` 變成了**目標庫**的 Replica ID，加上 UNID 也保留了，照這兩個值，連結會指向目標庫裡的那份父文件（我沒有實際點開連結確認）。官方文件沒提到這個行為。我只測了「指向來源庫本身」的 doclink，指向其他資料庫的 doclink 會不會也被改，沒有測。

這個做法步驟比較多，又會碰到 DXL 的編碼問題（寫成檔案時要指定 UTF-8，見 DXL 那篇）。除非你需要 doclink 跟著搬，不然做法一比較省事。

---

## 兩個限制

**同一個庫裡 UNID 不能重複。** 在已經有某個 UNID 的庫裡，再存一份同 UNID 的新文件，實測報錯 4000，中文用戶端顯示「資料庫已含有此 ID (UNID) 的文件」，文件數不變。官方 UniversalID 說明寫的也是 4000。

**改既有文件的 UNID 不是改名。** 官方說法是「If you modify the UNID of an existing document, it becomes a new document.」實測把一份已存檔文件的 UNID 改掉再存檔，原 UNID 的文件還在，另外多一份新 UNID 的文件，文件數加一。想「換掉」UNID，原文件要自己刪。

還有一個小地方：改既有文件的 UNID 時，新值的前半如果全是 0（例如 `"0000000000000000" & …`），存檔會報錯 4000，訊息是 `NSFNoteUpdate: 0 OID field!`（給新文件指定全 0 的值沒測）。官方範例用的是 `AAAABBBB…` 這種非零值，自己指定 UNID 時照這樣做就好。

---

## 附錄：測試怎麼做

**環境**：Notes 12.0.2 FP5，繁中 Windows 64 位元。測試分兩輪：第一輪比較三種做法，並測同一個庫存第二份同 UNID 會怎樣，只在 12.0.2 上跑；第二輪看 `CopyToDatabase` 怎麼換 UNID、DXL 匯入後的 doclink、改既有文件的 UNID，在 12.0.2 FP5 和 14.5.1 FP2 上各跑一次，結果一致。

**測試資料**：在測試庫建一份父文件（`Subject`、rich text 內文、一個附件）和一份回覆文件（用 `MakeResponse` 建立，內文用 `AppendDocLink` 放一個連回父文件的 doclink）。等幾秒再開始搬，這樣才看得出 `Created` 有沒有變。

**目標庫**：用 `CreateCopy` 從測試庫建的空白資料庫，只有設計、沒有文件，Replica ID 跟來源不同。每種做法各用一個，互不影響。

**各項怎麼判斷**：

- 父子關係：讀目標庫回覆文件的 `ParentDocumentUNID`，再用 `GetDocumentByUNID` 在目標庫找，找得到、`Subject` 也對，才算還在。
- 附件：用 `@AttachmentNames` 讀目標庫的文件。
- doclink：用 `NotesRichTextNavigator` 找到內文裡的第一個 doclink，讀 `DbReplicaID` 和 `DocUnID`，跟來源庫、目標庫的 Replica ID 比對。
- `CopyToDatabase` 重跑：同一份父文件對同一個目標庫呼叫第二次，比對兩次的 UNID 和文件數。
- 改既有文件的 UNID：在目標庫建一份文件存檔，重新取回後改 `UniversalID` 再存檔，查原 UNID 和新 UNID 各自找不找得到。前半用非零值和全 0 各測一次。

測試程式跑完會刪掉測試文件和暫存資料庫。

---

## 同類別在其他語言

| 語言 | 類別 | 指定 UNID |
|---|---|---|
| Java | `Document` | `setUniversalID(String)`，重複時丟 `NotesError.NOTES_MIN_ERROR_CODE`（4000）（[Java 說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC_JAVA.html)） |
| SSJS | `NotesDocument` | `setUniversalID(unid)`，重複時丟例外（[SSJS 說明](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_UniversalID.html)） |

兩頁都寫著跟 LotusScript 一樣的規則：改既有文件的 UNID 會變成新文件，同 UNID 存第二份會出錯。`copyAllItems`、`copyToDatabase` 在 Java 和 SSJS 也都有，這篇的搬移做法換語言應該一樣能用，不過我只在 LotusScript 上實測過。
