---
title: "用 DXL 搬 Notes 文件，為什麼中文變亂碼、UNID 也換了？"
description: "用 NotesDXLExporter 匯出成檔案、再用 NotesDXLImporter 匯入另一個資料庫，程式跑完沒報錯，打開卻發現中文變亂碼、原本的 UNID 也查不到。這篇從常見的 DXL 搬移寫法出發，實測三個問題：寫檔沒指定 UTF-8 造成亂碼、目標庫沒有這份文件時一律換新 UNID（設了 ReplicaRequiredForReplaceOrUpdate = False 也一樣）、什麼情況才會出現錯誤 4522，最後附上修正後的程式。"
pubDate: 2027-01-05T07:30:00+08:00
lang: zh-TW
slug: dxl-file-encoding-replica-test
tags:
  - "LotusScript"
  - "Migration"
  - "Tutorial"
sources:
  - title: "Automating Document Migration in HCL Notes with DXL Export and Import（IT Precinct，本篇的起點）"
    url: "https://www.itprecinct.com/blog/automating-document-migration-in-hcl-notes-with-dxl-export-and-import"
  - title: "Open statement（Charset：沒指定時用平台 code page）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/LSAZ_OPEN_STATEMENT.html"
  - title: "Open method (NotesStream)（charset$ 預設 System）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_OPEN_METHOD_STREAM.html"
  - title: "DocumentImportOption (NotesDXLImporter)（預設 CREATE；相符＝replica ID＋UNID）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENTIMPORTOPTION_PROPERTY_IMPORTER.html"
  - title: "ReplicaRequiredForReplaceOrUpdate (NotesDXLImporter)（預設 True、4522）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER.html"
  - title: "UniversalID (NotesDocument)（Read-write）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html"
  - title: "NotesDocument class（NotesDocument objects are cached in RAM）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESDOCUMENT_CLASS.html"
  - title: "Extensible Markup Language (XML) 1.0 — 4.3.3 Character Encoding in Entities（W3C）"
    url: "https://www.w3.org/TR/xml/"
relatedJava: ["DxlImporter", "Stream"]
relatedSsjs: ["NotesDxlImporter", "NotesStream"]
---

假設你要把 A 資料庫的一批申請單搬到 B 資料庫。做法很直接：用 `NotesDXLExporter` 匯出成 DXL 檔，再用 `NotesDXLImporter` 匯入 B 庫。程式跑完沒有報錯，文件數量也對。

打開文件，中文變成了亂碼。拿原本的 UNID 去 B 庫查，也找不到剛匯入的文件。

IT Precinct 有一篇 DXL 搬文件的教學 [Automating Document Migration in HCL Notes with DXL Export and Import](https://www.itprecinct.com/blog/automating-document-migration-in-hcl-notes-with-dxl-export-and-import)，示範的就是這個流程。我照它的寫法，在 Notes 12.0.2 和 14.5.1 上實際跑了一遍，把會遇到的問題和改法整理在這裡。

---

## 重點摘要

- 寫 DXL 檔時沒指定編碼，中文會變亂碼。加上 `Charset = "UTF-8"` 就好。
- B 是全新的庫時，DXL 匯入保不住 UNID：匯入的文件一律拿到新的 UNID，把 `ReplicaRequiredForReplaceOrUpdate` 設成 `False` 也一樣。同一份 DXL 匯兩次，就會變成兩份。
- 要原地取代，B 庫裡得已經有同 UNID 的文件，例如 B 是 A 的 replica。這時用 `REPLACE_ELSE_CREATE` 匯入就行。
- B 如果是用 New Copy 連文件一起複製出來的（UNID 相同、Replica ID 不同），匯入會報錯 4522。確定要蓋掉，才設 `ReplicaRequiredForReplaceOrUpdate = False`。

---

## DXL 搬移的基本流程

整個流程只有三步：

1. 用 `NotesDXLExporter.Export` 把文件轉成 DXL 字串。
2. 把字串寫成檔案。
3. 用 `NotesStream` 開檔，交給 `NotesDXLImporter.Import` 匯入目標資料庫。

IT Precinct 的範例大致是這樣（節錄）：

```lotusscript
' 匯出
dxl = exporter.Export(doc)
fileNum = Freefile
Open "D:\Temp\SelectedDoc.dxl" For Output As fileNum
Print #fileNum, dxl
Close fileNum

' 匯入
If Not stream.Open("D:\Temp\SelectedDoc.dxl") Then ...
importer.ReplaceDbProperties = False
importer.ReplicaRequiredForReplaceOrUpdate = False
Call importer.Import(stream, db)
```

`ReplaceDbProperties = False` 是不拿 DXL 裡的資料庫屬性（標題等）去改目標庫，這也是預設值。這是示範用的程式，路徑寫死、只處理一份文件，用來說明概念沒問題。問題出在兩個它沒講的地方：檔案用什麼編碼寫，以及 `ReplicaRequiredForReplaceOrUpdate = False` 這行到底做了什麼。

## 問題一：中文為什麼變成亂碼？

原本的寫法：

```lotusscript
Open path For Output As fn
Print #fn, dxl
Close fn
```

改成：

```lotusscript
Open path For Output As fn Charset = "UTF-8"
Print #fn, dxl
Close fn
```

讀檔那一側也一起指定：

```lotusscript
If Not stream.Open(path, "UTF-8") Then ...
```

只多了 `Charset = "UTF-8"`，中文就正確了。實測結果（兩個版本相同）：

| 寫檔方式 | 匯入後的中文 | 匯入後的韓文 |
|---|---|---|
| `Print #`，沒指定 Charset | 亂碼 | 亂碼 |
| `Print #`，加 `Charset = "UTF-8"` | 正確 | 正確 |
| `NotesStream.Open(path, "UTF-8")` + `WriteText` | 正確 | 正確 |

原因是 LotusScript 的 [Open 陳述式](https://help.hcl-software.com/dom_designer/14.5.1/basic/LSAZ_OPEN_STATEMENT.html)沒指定 Charset 時，用的是作業系統的預設編碼，原文是 "file I/O is done in the platform code page"。繁中 Windows 的預設編碼是 Big5（CP950），DXL 卻是當成 UTF-8 來讀，兩邊對不上就變成亂碼。資料全是英文時，兩種編碼的位元組一樣，所以在英文環境測不出來。

韓文那一欄說明了另一件事：Big5 裡沒有韓文字，寫檔的時候字就已經丟了，之後怎麼讀都救不回來。

## 問題二：為什麼 UNID 換了？

先把四個名詞講清楚：

| 名稱 | 白話說明 |
|---|---|
| UNID | 每份文件的識別碼，32 碼十六進位 |
| Replica ID | 資料庫的識別碼，同一組 replica 的資料庫共用同一個 |
| `DocumentImportOption` | 匯入時要新增、取代還是更新 |
| `ReplicaRequiredForReplaceOrUpdate` | 取代或更新時，是否要求兩邊的 Replica ID 相同 |

後兩個設定容易混在一起。IT Precinct 的範例設了 `ReplicaRequiredForReplaceOrUpdate = False`，但沒有設 `DocumentImportOption`，所以匯入模式還是預設的「新增」。[DocumentImportOption](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENTIMPORTOPTION_PROPERTY_IMPORTER.html) 的預設是 `DXLIMPORTOPTION_CREATE`，新增的文件會拿到新的 UNID。這是第一個 UNID 換掉的原因。

原篇也提到，想取代既有文件要改成 `DXLIMPORTOPTION_REPLACE_ELSE_CREATE`。所以我接著測：改成取代模式，目標庫裡還沒有這份文件時，UNID 會不會保留？第三列的 replica 是在來源新增這份文件之前就建好的，之後也沒有抄寫，所以文件還沒到 replica 裡。

| 目標庫 | 設定 | 結果 |
|---|---|---|
| 剛建好的空庫（不是 replica） | `REPLACE_ELSE_CREATE` ＋ 預設 `True` | 新增一份，UNID 是新的 |
| 剛建好的空庫（不是 replica） | `REPLACE_ELSE_CREATE` ＋ `False` | 新增一份，UNID 還是新的 |
| A 庫的 replica，但還沒有這份文件 | `REPLACE_ELSE_CREATE` ＋ 預設 `True` | 新增一份，UNID 還是新的 |

連 replica 都換了新 UNID。只要匯入器走的是「新增」這條路，文件就會拿到新的 UNID。

這是整篇最值得記住的一點：

> 把 `ReplicaRequiredForReplaceOrUpdate` 設成 `False`，並不代表匯入時會保留來源文件的 UNID。

實際影響是：同一份 DXL 對同一個庫匯入兩次，B 庫裡就有兩份。我測的時候連續匯入四次，文件數是 1、2、3、4。原篇提醒沒設好 `DocumentImportOption` 會造成重複，言下之意是改成取代模式就不會；這只在目標庫裡已經有同 UNID 文件的時候成立。

## 問題三：什麼時候才會原地取代？4522 又是怎麼來的？

關鍵在 B 庫裡有沒有同 UNID 的文件。沒有的話，就是問題二的情況，一律新增、換新 UNID。有的話，結果看兩邊的 Replica ID 和 `ReplicaRequiredForReplaceOrUpdate`。用一張請假單舉例，假設它的 UNID 簡寫為 `ABC123`，B 庫裡已經有 `ABC123`，匯入模式都是 `REPLACE_ELSE_CREATE`：

| B 庫是什麼 | Replica ID | `ReplicaRequiredForReplaceOrUpdate` | 實測結果 |
|---|---|---|---|
| A 的 replica（例如 New Replica） | 相同 | `True`（預設） | 原地取代 |
| 不是 replica、但有同 UNID 文件（例如 New Copy） | 不同 | `True`（預設） | 錯誤 4522，B 庫的文件不動 |
| 不是 replica、但有同 UNID 文件 | 不同 | `False` | 原地取代 |

UNID 是系統產生的，平常沒辦法自己決定，所以 B 庫會有同 UNID 的文件，主要就是表格裡這兩種：

- **New Replica**：我用 File → Replication → New Replica 建了一個新抄本實測。匯入後文件的 UNID 和 NoteID 都沒變，內容換成新版，文件數還是 1。
- **New Copy**：用 File → Application → New Copy、選「Application design and documents」複製出來的庫，實測文件保留了原本的 UNID，Replica ID 卻是新的，匯入就報 4522。注意這跟 `CopyToDatabase` 不同：用它把文件複製到非 replica 的庫，文件會拿到新 UNID。

4522 是 `lsERR_NOTES_DXLIMPORTER_PROCESS`。[ReplicaRequiredForReplaceOrUpdate](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER.html) 頁面記載的 log 訊息是：

> Could not replace/update a matching NoteType note because the ReplicaRequiredForReplaceUpdate property is true and the DXL and database are not replicas.

白話說：匯入器在 B 庫找到同 UNID 的文件，但設定要求兩邊是 replica，DXL 和 B 庫又不是，所以不讓你取代那份文件，`Import` 丟出錯誤 4522（沒寫錯誤處理的話，程式就停在這一行）。

中文版 Notes 的 `importer.Log` 裡，這段訊息會是中文：「無法更新/置換相符的 'document' 文件，因為 ReplicaRequiredForReplaceUpdate 內容為真而且 DXL 及資料庫不是抄本。」所以拿英文原文去搜會找不到。這條錯誤在 log 裡標的編號是 `id='7016'`，搜 4522 或 7016 比較快。

所以 `ReplicaRequiredForReplaceOrUpdate = False` 只在一種情況用得到：B 庫是 New Copy 這類不是 replica、卻有同 UNID 文件的庫，而你確定要蓋掉裡面的文件。原篇設了它，但它沒有讓 UNID 保留下來，也沒有防止重複。

## 補充：明明取代成功，為什麼讀到舊值？

我第一次測原地取代時，讀回來的還是舊內容，看起來像沒取代成功。

原因是匯入前，程式已經用一個 `NotesDocument` 變數拿著這份文件。匯入後在同一個程式裡用 `GetDocumentByUNID` 重抓，拿回來的就是記憶體裡那個舊物件，內容還是匯入前的；用 `GetDocumentByID` 讀到的也是舊值。匯入前先用 `Delete` 釋放那個變數，再重抓，就讀到正確的新內容。

[NotesDocument 類別說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESDOCUMENT_CLASS.html)有寫到這個快取：

> NotesDocument objects are cached in RAM for better performance. When you're done with them you should use the Delete statement to remove them from cache to recover the memory.

這跟 DXL 本身無關，但驗證匯入結果時很容易被誤導。〈[DXL round-trip 陷阱](/domino-news/posts/dxl-round-trip-pitfalls/)〉也提過同樣的情況。

## 修正後的程式

照原篇的兩支程式改寫，改成不依賴畫面、可以在 agent 裡呼叫。匯入那支改成 function，回傳新文件的 NoteID，方便後面對照：

```lotusscript
Sub ExportDocToDxl(session As NotesSession, doc As NotesDocument, path As String)
	Dim exporter As NotesDXLExporter, st As NotesStream
	Set exporter = session.CreateDXLExporter
	exporter.OutputDOCTYPE = False    ' 不輸出 <!DOCTYPE> 宣告
	Set st = session.CreateStream
	If Not st.Open(path, "UTF-8") Then    ' 指定 UTF-8；檔案不存在會自動建立
		Error 1000, "無法開啟 " & path
	End If
	Call st.Truncate                ' 檔案已存在時先清空
	Call st.WriteText(exporter.Export(doc))
	Call st.Close
End Sub

Function ImportDxlToDb(session As NotesSession, db As NotesDatabase, path As String) As String
	Dim importer As NotesDXLImporter, st As NotesStream
	Set st = session.CreateStream
	If Not st.Open(path, "UTF-8") Then
		Error 1000, "無法開啟 " & path
	End If
	Set importer = session.CreateDXLImporter
	importer.ReplaceDbProperties = False    ' 不改目標庫的資料庫屬性
	importer.DocumentImportOption = DXLIMPORTOPTION_REPLACE_ELSE_CREATE
	' 目標庫是 New Copy 這類非 replica、又要蓋掉同 UNID 的文件時，才打開下一行
	' importer.ReplicaRequiredForReplaceOrUpdate = False
	Call importer.Import(st, db)
	Call st.Close
	ImportDxlToDb = importer.GetFirstImportedNoteID    ' 匯入的文件的 NoteID
End Function
```

寫檔改用 `NotesStream`，跟原篇的 `Print #` 加 `Charset = "UTF-8"` 效果一樣，兩種都實測過。

變數名稱別取 `imp`。我測試時把匯入器取名 `imp`，Designer 報 "Unexpected: Imp; Expected: Identifier"：`Imp` 是 LotusScript 的邏輯運算子，不能當變數名稱。

## 回到開頭：UNID 要保留怎麼辦？

開頭的情境是 B 庫查不到原本的 UNID。先講結論：**B 是全新的庫時，用 DXL 匯入保不住 UNID，上面修正後的程式也一樣。** `REPLACE_ELSE_CREATE` 只在 B 庫已經有同 UNID 文件時才會取代，B 是空的就是新增。

所以要看你需不需要原本的 UNID：

- **需要保留 UNID**：不要先建空庫再匯入。先把 B 建成 A 的 New Replica 或 New Copy，文件連同 UNID 一起過去。之後要用 DXL 更新內容時，New Replica 照預設設定就會原地取代；New Copy 會報 4522，要設 `ReplicaRequiredForReplaceOrUpdate = False`。
- **不需要保留，但要能對照**：一次匯入一份，用 `ImportDxlToDb` 回傳的 NoteID 找到新文件，把來源的 UNID 寫進一個欄位，之後靠這個欄位對照。
- **手動設 `UniversalID`**：[這個屬性](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html)官方明定可寫，可以在新文件存檔前指定成原本的 UNID，我測試時也是這樣做出「有同 UNID 文件」的情境。限制是同一個庫裡 UNID 不能重複，官方寫明存檔會報錯 4000。拿它搬移時的完整做法和要注意的地方，寫在續篇〈[把 Notes 文件搬到另一個資料庫，怎麼保留原本的 UNID？](/domino-news/posts/preserve-unid-across-databases/)〉。

開頭說要搬「一批」申請單。修正後的程式一次處理一份，批次時對 view 或 collection 逐份呼叫即可，順便寫入對照欄位：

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

這段批次迴圈是把前面的程式組起來，我沒有另外實測；`OrigUNID` 是自己取的欄位名稱。

## 實務建議

搬移之前，先確認這幾件事：

- **寫檔和讀檔都指定 UTF-8。** 不管資料現在有沒有中文，寫上去不會有副作用。
- **決定要不要保留 UNID。** 有程式或 doclink 靠 UNID 找文件的話，B 不能是全新的庫，要先建成 New Replica 或 New Copy。
- **B 庫原本沒有這份文件時，不要重複匯入同一份 DXL。** 第一次匯入後 UNID 已經換了，再匯一次只會多一份。
- **B 是 New Copy 複製出來的，匯入會報 4522。** 確定要蓋掉裡面的文件，才設 `ReplicaRequiredForReplaceOrUpdate = False`。
- **驗證結果前，先 `Delete` 匯入前拿著的文件物件。**

---

## 附錄：測試環境與細節

**測試環境**：Notes 12.0.2 FP5，繁中 Windows 64 位元；Notes 14.5.1 FP2，另一台 Windows 64 位元。編碼測試、空庫匯入、手動設 UniversalID 的取代測試，以及讀到舊值的情況，兩台結果逐項相同；replica 目標、`CopyToDatabase`、New Copy、New Replica 這幾項只在 12.0.2 上測。New Copy 和 New Replica 都建在同一台 Domino 伺服器上。測試字串是「繁體中文測試 許功蓋」和韓文「한글 테스트」。

**問題三表格各列怎麼測的**：第一列用 New Replica；第二列用 New Copy，也用「在空庫建文件、手動把 `UniversalID` 設成跟來源一樣」各測一次，結果都是 4522；第三列（`False`）只用手動設 `UniversalID` 的方式測過。另外，匯回同一個資料庫（Replica ID 當然相同）也是原地取代。

**官方說明怎麼寫 4522**：ReplicaRequiredForReplaceOrUpdate 頁面那句只說預設 `True` 時 Replica ID 不同就會丟出 4522，沒提要有同 UNID；但同頁記載的 log 訊息寫的是 "a matching … note"，跟實測一致，空庫匯入不會報錯。log 訊息裡的 NoteType 是佔位字，實際會換成 `'document'` 這類文件類型。DXL 裡有多份文件、其中一份報 4522 時其他文件怎麼處理，我沒有測。

**檔案大小**：同一份 DXL，`Print #` 沒指定 Charset 寫出 660 bytes，`NotesStream` UTF-8 寫出 677 bytes，`Print #` 加 UTF-8 寫出 679 bytes。差距算得出來：9 個中文字在 Big5 每字 2 bytes、UTF-8 每字 3 bytes，差 9；5 個韓文字在 UTF-8 每字 3 bytes、沒指定 Charset 的檔案裡每字只剩 1 byte，差 10；`Print #` 結尾多寫一組換行，加 2。9 + 10 − 2 = 17。韓文每字剩 1 byte 是從大小推算的。三個檔案開頭都沒有 BOM。

**為什麼 DXL 要用 UTF-8**：匯出的 DXL 開頭是 `<?xml version='1.0'?>`，沒有宣告 encoding。照 [XML 規格](https://www.w3.org/TR/xml/)第 4.3.3 節，UTF-8 和 UTF-16 以外的編碼必須在開頭宣告，所以沒宣告的檔案應該當 UTF-8 讀。另外，用 [NotesStream.Open](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_OPEN_METHOD_STREAM.html) 讀 UTF-8 檔時，不指定 charset（預設 "System"）實測也能正確匯入，但文件沒說明原因，所以建議還是明確寫 `"UTF-8"`。

## 同類別在其他語言

| 語言 | 類別 | 設定 replica 條件 |
|---|---|---|
| Java | `DxlImporter`、`Stream` | `setReplicaRequiredForReplaceOrUpdate(boolean)`，預設 `true`（[Java 說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER_JAVA.html)） |
| SSJS | `NotesDxlImporter`、`NotesStream` | `setReplicaRequiredForReplaceOrUpdate(flag)`，預設 `true`（[SSJS 說明](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DxlImporter_ReplicaRequiredForReplaceOrUpdate.html)） |

UNID 和 replica 的規則是匯入器本身的行為，換語言一樣適用。Java 用 `java.io` 寫檔時，也要明確指定 UTF-8。兩個類別的整體介紹見〈[Java 端的 DXL：DxlExporter／DxlImporter 怎麼把 Domino 資料進出 XML](/domino-news/posts/java-dxl-exporter-importer/)〉和〈[NotesDXLImporter](/domino-news/posts/notes-dxl-importer/)〉。
