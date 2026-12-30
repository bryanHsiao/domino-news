---
title: "DXL 存成檔案再匯入別的庫：檔案要用 UTF-8 寫，取代要看 replica ID（Notes 12.0.2／14.5.1 實測）"
description: "把文件匯出成 DXL 檔、搬到另一個資料庫匯入，是常見的資料搬移做法。這篇在 Windows 上的 Notes 12.0.2 FP5（繁中）和 14.5.1 FP2 實測兩個前提：用 Print # 寫檔又沒指定 Charset，中文、韓文匯回來都會壞，改用 NotesStream 指定 UTF-8 或 Open 加 Charset 就正常；REPLACE_ELSE_CREATE 要原地取代，目標庫得跟 DXL 同一個 replica ID，否則遇到同 UNID 的文件會丟 4522，目標沒有同 UNID 時則不報錯、直接新建一份新 UNID 的文件。最後附上驗證時會讀到舊值的陷阱與測試程式。"
pubDate: 2027-01-05T07:30:00+08:00
lang: zh-TW
slug: dxl-file-encoding-replica-test
tags:
  - "LotusScript"
  - "Migration"
  - "Tutorial"
sources:
  - title: "Open statement（Charset：沒指定時用平台 code page）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/LSAZ_OPEN_STATEMENT.html"
  - title: "Open method (NotesStream)（charset$ 預設 System）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_OPEN_METHOD_STREAM.html"
  - title: "WriteText method (NotesStream)（只有 Unicode／UTF-16 會寫 BOM）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_WRITETEXT_METHOD_STREAM.html"
  - title: "Import method (NotesDXLImporter)（stream 要關掉重開才能當輸入）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_IMPORT_METHOD_IMPORTER.html"
  - title: "ReplicaRequiredForReplaceOrUpdate (NotesDXLImporter)（預設 True、4522）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER.html"
  - title: "DocumentImportOption (NotesDXLImporter)（相符＝replica ID＋UNID）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENTIMPORTOPTION_PROPERTY_IMPORTER.html"
  - title: "UniversalID (NotesDocument)（Read-write）— HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html"
  - title: "Extensible Markup Language (XML) 1.0 — 4.3.3 Character Encoding in Entities（W3C）"
    url: "https://www.w3.org/TR/xml/"
  - title: "Automating Document Migration in HCL Notes with DXL Export and Import（IT Precinct，本篇的起點）"
    url: "https://www.itprecinct.com/blog/automating-document-migration-in-hcl-notes-with-dxl-export-and-import"
relatedJava: ["DxlImporter", "Stream"]
relatedSsjs: ["NotesDxlImporter", "NotesStream"]
---

要把一批文件從 A 庫搬到 B 庫，很多人會這樣做：`NotesDXLExporter` 匯出成 DXL、寫成檔案、再用 `NotesDXLImporter` 匯入 B 庫。IT Precinct 有一篇 [Automating Document Migration in HCL Notes with DXL Export and Import](https://www.itprecinct.com/blog/automating-document-migration-in-hcl-notes-with-dxl-export-and-import) 就是這個流程，寫檔用的是 `Open ... For Output` 加 `Print #`，沒指定 Charset；匯入的範例則把 `ReplicaRequiredForReplaceOrUpdate` 設成 `False`，沒說明為什麼。

這個流程有兩個地方，在官方文件裡都寫了，但不容易注意到：檔案用什麼編碼寫，還有 B 庫跟 A 庫是不是同一個 replica。前者在資料只有英文時測不出問題，後者要目標庫裡剛好有同 UNID 的文件才會出現。所以我寫了三支測試 agent，在繁中 Windows 的 Notes 12.0.2 FP5，以及另一台 Windows 的 Notes 14.5.1 FP2 上各跑一遍。兩個版本的結果一模一樣，連檔案大小都相同，下面的數字兩邊通用。

這篇整理測試結果。舊文〈[DXL round-trip 陷阱](/domino-news/posts/dxl-round-trip-pitfalls/)〉講過 `DocumentImportOption` 預設是新建、要原地更新得改成 `REPLACE_ELSE_CREATE`，但那篇沒寫到 replica 這個前提，這裡一併補上。

---

## 重點摘要

- **測試環境**：Notes 12.0.2 FP5 跑在繁中 Windows 64 位元；14.5.1 FP2 跑在另一台 Windows 64 位元 client。兩邊結果逐項相同，包括 A 檔的 660 bytes。測試字串用中文「繁體中文測試 許功蓋」加韓文「한글 테스트」，後者不在 CP950 字集裡。
- **`Print #` 沒指定 Charset 會壞**：中文、韓文匯回來都是亂碼，stream 用預設或 `"UTF-8"` 開檔都一樣；韓文在寫檔時就已經丟了。官方寫明沒指定時用平台的 code page，在繁中 Windows 上就是 CP950。
- **兩種寫法正確**：`NotesStream.Open(path, "UTF-8")` 加 `WriteText`，或 `Open path For Output As fn Charset = "UTF-8"` 加 `Print #`，兩種都完整保留中文和韓文。
- **取代要看 replica ID**：`ReplicaRequiredForReplaceOrUpdate` 預設 `True`。目標庫不是同一個 replica、又已經有同 UNID 的文件時，`Import` 丟錯誤 4522，文件不動；設成 `False` 才會原地取代。
- **目標沒有同 UNID 時不報錯**：不管設成 `True` 或 `False`，都直接新建一份新 UNID 的文件。所以第一次搬到新庫時看不到 4522，也帶不過原本的 UNID。
- **驗證時別用匯入前的變數**：匯入前還抓著的 `NotesDocument` 物件，匯入後讀到的仍是舊值，連 `GetDocumentByUNID` 都會回傳同一個物件。

---

## 第一個前提：檔案的編碼

### 官方怎麼說

LotusScript 的 [Open 陳述式](https://help.hcl-software.com/dom_designer/14.5.1/basic/LSAZ_OPEN_STATEMENT.html)有一個 `Charset` 參數，說明是：

> If no character set is provided, file I/O is done in the platform code page with the following exceptions: If a UTF-16 or UTF-8 byte order mark (BOM) is detected at the beginning of the file, the file I/O is done in the code page specified by the BOM.

也就是說，沒寫 `Charset` 時，用的是作業系統的 code page。資料全是 ASCII 時不會出事。英文 Windows 遇到 é、ü 這類字，繁中 Windows 遇到中文，就會照平台的 code page 寫出去，繁中 Windows 的 code page 是 CP950。

匯出的 DXL 開頭是這樣（這次實測讀到的）：

```xml
<?xml version='1.0'?>
<document xmlns='http://www.lotus.com/dxl' ...
```

沒有 `encoding` 宣告。照 [XML 規格](https://www.w3.org/TR/xml/)第 4.3.3 節，不是 UTF-8 或 UTF-16 的檔案，就必須在開頭宣告 encoding：

> In the absence of external character encoding information (such as MIME headers), parsed entities which are stored in an encoding other than UTF-8 or UTF-16 MUST begin with a text declaration (see 4.3.1 The Text Declaration) containing an encoding declaration

這份 DXL 沒有宣告，照規格就該當 UTF-8 讀，但 `Print #` 寫進去的是 CP950，兩邊對不上。

### 實測

同一份 DXL 字串，用三種方式寫成檔案，再各用兩種方式開 `NotesStream` 匯入：

| 寫法 | 檔案大小 | 用 stream 預設讀 | 用 stream `"UTF-8"` 讀 |
|---|---|---|---|
| A：`Open ... For Output` + `Print #`，不指定 Charset | 660 | 中文錯、韓文錯 | 中文錯、韓文錯 |
| B：`NotesStream.Open(path, "UTF-8")` + `WriteText` | 677 | 正確 | 正確 |
| C：`Open ... Charset = "UTF-8"` + `Print #` | 679 | 正確 | 正確 |

三個檔案開頭三個位元組都是 `3C 3F 78`（就是 `<?x`），沒有 BOM。B 沒有 BOM 跟官方說明一致：[WriteText](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_WRITETEXT_METHOD_STREAM.html) 只在開在空檔案上、且 charset 是 Unicode、UTF-16、UTF-16BE、UTF-16LE 時才寫 BOM。

檔案大小也對得上。A 比 B 少 17 bytes，可以這樣算：

- 9 個中文字，CP950 每字 2 bytes、UTF-8 每字 3 bytes，A 少 9 bytes。
- 5 個韓文字，UTF-8 每字 3 bytes，A 每字只剩 1 byte，少 10 bytes。從大小推算，CP950 表示不了的字被換成了單一字元，這部分是推論。
- `Print #` 結尾會多寫一組換行（CR LF），A 多 2 bytes。

9 + 10 − 2 = 17。C 比 B 多 2 bytes，就是 `Print #` 的換行，內容一樣是 UTF-8。

韓文這一項說明了問題不只是「讀的時候選錯 charset」：寫出去的時候字就已經丟了，之後怎麼讀都補不回來。

### 怎麼寫比較穩

寫檔時明確指定 UTF-8，讀檔時也明確指定：

```lotusscript
' 寫檔
Dim st As NotesStream
Set st = session.CreateStream
Call st.Open(path, "UTF-8")      ' 檔案不存在會自動建立
Call st.Truncate                  ' 檔案已存在時先清空
Call st.WriteText(dxl)
Call st.Close

' 讀檔匯入（換一個新的 stream 物件）
Dim inSt As NotesStream
Set inSt = session.CreateStream
Call inSt.Open(path, "UTF-8")
Call importer.Import(inSt, targetDb)
Call inSt.Close
```

兩個細節：

- B 用 stream 預設 charset 讀也正確，但 [NotesStream.Open](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_OPEN_METHOD_STREAM.html) 的說明是 charset 預設 "System"，匯入器為什麼不受影響，文件沒寫。這是沒寫進文件的行為，明確寫 `"UTF-8"` 比較保險。
- 同一個 stream 寫完不要直接拿去匯入。[Import](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_IMPORT_METHOD_IMPORTER.html) 的說明寫明，跟檔案綁在一起的 stream 若已讀寫過，要先關掉再重開，才能當 XML 輸入。上面的範例是另開一個 stream。

## 第二個前提：目標庫的 replica ID

### 官方怎麼說

[DocumentImportOption](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENTIMPORTOPTION_PROPERTY_IMPORTER.html) 對「相符」的定義有兩個條件：

> For purposes of replacement, two documents match if: The replica ID of the output database matches the replica ID of the incoming DXL. The universal IDs of the two documents match.

[ReplicaRequiredForReplaceOrUpdate](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER.html) 預設 `True`，不符合時：

> If this property is True and the replica IDs do not match, the import operation raises lsERR_NOTES_DXLIMPORTER_PROCESS (4522) and adds the following message to the log: "Could not replace/update a matching NoteType note because the ReplicaRequiredForReplaceUpdate property is true and the DXL and database are not replicas."

這句沒提「要有同 UNID」，但 log 訊息講的是 matching note，實測也只有目標已經有同 UNID 的文件時才丟 4522。

### 實測

`DocumentImportOption` 都設 `DXLIMPORTOPTION_REPLACE_ELSE_CREATE`。目標庫是用 `NotesDatabase.Create` 新建的空庫，replica ID 跟來源不同。

第一輪沒先放文件，直接匯入：

| 情況 | 結果 |
|---|---|
| 目標空、預設 `True` | 成功，新建一份，**UNID 是新的** |
| 目標空、`False` | 成功，新建一份，**UNID 還是新的** |

連設成 `False` 都換了 UNID，所以第一輪接下來想測的「目標已有同 UNID」其實沒成立，目標庫裡一直沒有同 UNID 的文件。第二輪改成先在目標庫放一份 UNID 與來源相同的「舊版」文件，再匯入「第二版」。[NotesDocument.UniversalID](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_UNIVERSALID_PROPERTY_DOC.html) 是可寫的，用它就能放好這份文件：

```lotusscript
Set d = targetDb.CreateDocument
Call d.ReplaceItemValue("Subject", "舊版")
d.UniversalID = srcUnid
Call d.Save(True, False)
```

第二輪結果：

| 情況 | 結果 |
|---|---|
| 非 replica、已有同 UNID、預設 `True` | **錯誤 4522**，目標文件維持「舊版」 |
| 非 replica、已有同 UNID、`False` | 成功，原地取代，UNID 不變，Subject 變成「第二版」，文件數維持 1 |
| 把第一版的 DXL 匯回來源自己的庫（同 replica）、預設 `True` | 成功，原地取代，NoteID 不變 |

繁中 client 的 `importer.Log` 裡，4522 的訊息是中文：

```xml
<error source='NotesInputSource' line='2' column='2' id='7016'>無法更新/置換相符的 'document' 文件，因為 ReplicaRequiredForReplaceUpdate 內容為真而且 DXL 及資料庫不是抄本。</error>
```

在 log 裡搜英文原文會找不到，要搜 `id='7016'` 或錯誤碼 4522。

### 照情況選設定

- **目標是 replica**（同一個庫，或用 replica 複製出去的庫）：預設值就能原地取代。
- **目標不是 replica，要蓋掉裡面已有的同 UNID 文件**：設 `importer.ReplicaRequiredForReplaceOrUpdate = False`。這等於告訴匯入器「我知道這兩個庫不是 replica，照 UNID 蓋就好」，要確定這真的是你要的。
- **目標不是 replica、裡面沒有這些文件**（第一次搬到新庫）：不會出錯，但每份文件都會拿到新 UNID。程式或 doclink 有靠 UNID 對應的話，要先確認搬過去之後怎麼處理。

舊文〈DXL round-trip 陷阱〉的範例 `importer.Import(dxlText, targetDb)` 能原地更新，前提是 `targetDb` 跟 DXL 是同一個 replica；搬到不同 replica 的庫，就要回到上面這三種情況判斷。

## 驗證時會讀到舊值

第二輪的「同 replica」那一列，我一開始讀回的 Subject 是「第二版」，可是匯回去的明明是第一版。NoteID 沒變，表示確實是原地取代，問題出在讀回的方式。

第三輪把同一個流程跑兩次：

| 情況 | `GetDocumentByUNID` 讀回 | `GetDocumentByID` 讀回 |
|---|---|---|
| 匯入時還抓著來源文件的變數 `src` | 第二版（舊值），而且拿到的就是 `src` 那個物件 | 第二版（舊值） |
| 匯入前先 `Delete src` | 第一版（正確） | 第一版（正確） |

只要匯入前的 `NotesDocument` 物件還在，同一個 session 裡用 UNID 重抓，拿到的就是記憶體裡那個舊物件；用 NoteID 重抓，讀到的也是舊值，都沒有重新讀資料庫。〈[DXL round-trip 陷阱](/domino-news/posts/dxl-round-trip-pitfalls/)〉提過這個問題：匯入前抓著的物件會讀到過期的值（stale handle），這次是實際重現。驗證匯入結果前，先 `Delete` 掉匯入前的物件再重抓。

## 自己跑一次

上面三輪是三支 agent（Action menu、Target 選 None），核心邏輯如下，可以直接貼進測試庫跑。要測編碼就把 `ZH`、`KO` 換成你環境會遇到的字：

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

	' 換成 B 寫法比較：Set st = session.CreateStream: Call st.Open(path, "UTF-8"): Call st.WriteText(dxl): Call st.Close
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
	Messagebox "讀回：" & d.GetItemValue("Subject")(0) & " | " & d.GetItemValue("Korean")(0)

	Call d.Remove(True)
	Call src.Remove(True)
	Kill path
End Sub
```

replica 的部分照「第二個前提」那段的做法：先 `NotesDatabase.Create` 一個新庫，用 `UniversalID` 放一份同 UNID 的文件，再用 `REPLACE_ELSE_CREATE` 匯入，分別試 `True` 和 `False`。這個變數不要取名 `imp`，`Imp` 是 LotusScript 的邏輯運算子，Designer 會報 "Unexpected: Imp; Expected: Identifier"。

結果只代表這兩台 Windows client 上的 Notes 12.0.2 FP5、14.5.1 FP2。英文 Windows 上 code page 不同，`Print #` 寫中文的結果也會不同；伺服器上跑的 agent 用的是伺服器作業系統的 code page。

## 同類別在其他語言

| 語言 | 類別 | replica 條件怎麼設 |
|---|---|---|
| Java | `DxlImporter`、`Stream` | `setReplicaRequiredForReplaceOrUpdate(boolean)`，預設 `true`（[Java 說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER_JAVA.html)） |
| SSJS | `NotesDxlImporter`、`NotesStream` | `setReplicaRequiredForReplaceOrUpdate(flag)`，預設 `true`（[SSJS 說明](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DxlImporter_ReplicaRequiredForReplaceOrUpdate.html)） |

replica 條件是匯入器本身的行為，換語言一樣適用。檔案編碼則看你用什麼寫檔：Java 用 `java.io` 寫檔時，同樣要明確指定 UTF-8，不要依賴系統預設。兩個類別的整體介紹見〈[Java 端的 DXL：DxlExporter／DxlImporter 怎麼把 Domino 資料進出 XML](/domino-news/posts/java-dxl-exporter-importer/)〉和〈[NotesDXLImporter](/domino-news/posts/notes-dxl-importer/)〉。
