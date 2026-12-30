---
slug: rerunnable-unid-migration
title: "GetDocumentByUNID 沒報錯，文件就在嗎？寫一支能重跑的 Notes 搬移程式"
lang: zh-TW · en
pubDate: 2027-01-07T07:30:00+08:00
tags: ["LotusScript", "Migration", "Tutorial"]
status: staged
requester: 使用者（1/6 文太長，「批次和 doclink 適合獨立開另一篇寫嗎？」→ 拆出本篇 →「好~go，先寫 test9」）
author_model: Opus 5.5
review_model: Opus 5.5（general-purpose 獨立 fact-check subagent，未參與寫作）
review_result: 獨立 fact-check VERDICT：ISSUES（4 minor／5 nit，無錯誤事實、程式語法與 Java／SSJS 對照正確，已全部處理）；humanizer 自審另修 3 處
created: 2026-12-30
updated: 2026-12-30
---

# Research trail — rerunnable-unid-migration (2026-12-30)

**Topic**: 1/6 preserve-unid-across-databases 的續篇。(1) 批次搬移重跑時的「目標庫有沒有這份」判斷：GetDocumentByUNID 會對 deletion stub 和「回覆先存進來時父 UNID 上的空物件」回傳物件、不報 4091 → 1/6 原本只看 4091 的 HasUnid 會漏搬；改成再看 IsValid／IsDeleted／Size。(2) 搬完後用 DbReplicaID 把 doclink 改指目標庫。1/6 同步拿掉批次程式、改成一段提醒。

## 研究來源

- **NotebookLM**：LS notebook 同 1/6 狀態（chat 污染、答非所問），使用者指示「NotebookLM 先不清」→ 本篇未再問，直接走官方頁。
- **官方頁（curl 驗證非 404，逐字取引述）**：
  - basic/H_GETDOCUMENTBYUNID_METHOD.html — "Not matching the UNID to a document in the database raises lsERR_NOTES_BAD_UNID (4091)."
  - basic/H_ISVALID_PROPERTY_DOC.html — "True indicates that the document exists. False indicates that the document is a deletion stub." "IsValid is set once and reflects the state of the document when the Document object is created. Use IsDeleted to see if a valid document is deleted while you are working on it."
  - basic/H_ISDELETED_PROPERTY_8893_ABOUT.html — "True indicates that the document is a deletion stub. False indicates that the document exists." "IsDeleted indicates the current state. IsValid indicates the initial state."（H_ISDELETED_PROPERTY.html、H_ISDELETED_PROPERTY_DOC.html 都 404）
  - basic/H_SIZE_PROPERTY_DOC.html — "Read-only. The size of a document in bytes, which includes the size of any file attachments on the document."
  - basic/H_REMOVE_METHOD_DOC.html — "Permanently deletes a document from a database, but does a soft deletion if soft deletions are enabled." "This method does a soft deletion if "Allow soft deletions" is enabled. See RemovePermanently to do a hard deletion."
  - basic/H_DBREPLICAID_PROPERTY_RTDOCLINK.html — "Read-write. Replica ID of the target database."
  - basic/H_SERVERHINT_PROPERTY_RTDOCLINK.html — "Read-write. Name of the server containing the target database." "This property is an empty string if the database is local."
  - basic/H_OPENBYREPLICAID_METHOD.html — server$ "" ＝本機；回傳 True/False（測試程式解析 doclink 用，文中只提名稱）
  - basic/H_UPDATE_METHOD_RTITEM.html — "Operations on a rich text item are queued for efficiency. The order and time of completion are not predictable. Use this method to ensure that processing is complete at a certain point."
  - basic/H_ALLDOCUMENTS_PROPERTY.html — "All the documents in a database."（沒提佔位物件）
  - Java：basic/H_GETDOCUMENTBYUNID_METHOD_JAVA.html（"throws NotesError.NOTES_ERR_BAD_UNID (4091)"）、basic/H_ISVALID_PROPERTY_JAVA.html、basic/H_ISDELETED_PROPERTY_JAVA.html、basic/H_SIZE_PROPERTY_DOC_JAVA.html（getSize）、basic/H_DBREPLICAID_PROPERTY_RTDOCLINK_JAVA.html（setDBReplicaID）
  - SSJS：reference/r_domino_Database_getDocumentByUNID.html（"An exception occurs if the UNID is invalid."）、reference/r_domino_Document_IsValid.html、reference/r_domino_Document_IsDeleted.html、reference/r_domino_Document_Size.html（getSize()）、reference/r_domino_RichTextDoclink_DBReplicaID.html（setDBReplicaID）
  - 404 的候選：H_ISVALID_PROPERTY_DOC_JAVA.html、H_ISDELETED_PROPERTY_DOC_JAVA.html、reference/r_domino_RichTextDoclink_DbReplicaID.html（大小寫要 DBReplicaID）
- **「回覆先存時父 UNID 出現 Size 0 物件」**：官方文件找不到說明 → 文中寫成「實測看到的現象」＋「看起來像…」。

## 實測

使用者 client 執行、截圖回傳。測試程式在 `C:\Users\siaob\Downloads\unid-copy-test-9.lss`、`-10.lss`、`-11.lss`。目標庫皆為 `db.CreateCopy("", …)` 建的空白庫（只有設計）。截圖中的伺服器名稱、資料庫路徑不抄錄。

### 第九輪（test-9，Notes 12.0.2 FP5）

A 段用的是 1/6 原本的 HasUnid（只看 4091）：
```
【A1 第一次跑（子文件先搬）】複製 3 份，略過 1 份，目標文件數 3
  回覆的 $REF → 不對；回覆的回覆的 $REF → 目標庫的回覆
  父文件 Responses 0 份；回覆 Responses 1 份
【A2 再跑一次】複製 0 份，略過 4 份，目標文件數 3
【A3 刪掉目標庫的「回覆」再跑】錯誤（刪除）91 未設定物件變數
```
→ A1 的「略過 1」是「回覆」：只存了「回覆的回覆」，「回覆」的 UNID 就查得到物件（第十輪證實）。A3 的 91 是測試程式 bug（Remove 後又 Delete 物件），不是 Notes 行為。

B 段（doclink）：
```
【B1 目標庫裡把 doclink 改指目標庫】
改之前：
  1.「父文件」→ 來源庫，ServerHint ＝來源庫的伺服器；在伺服器開到（來源庫），文件找得到（父文件），view 找得到
  2.「外部庫文件」→ 外部庫，ServerHint 空白；在本機開到（外部庫），文件找得到（外部庫文件），view 找得到
改了 1 個（只改指向來源庫的），存檔完成
重新讀回：
  1.「父文件」→ 目標庫，ServerHint ＝來源庫的伺服器；在本機開到（目標庫），文件找得到（父文件），view 找得到
  2.「外部庫文件」→ 外部庫，ServerHint 空白；在本機開到（外部庫），文件找得到（外部庫文件），view 找得到
【B2 DXL 匯入時，指向外部庫的 doclink】
目標庫B 文件數 1，UNID 保留
  1.「父文件」→ 目標庫B，ServerHint ＝來源庫的伺服器；在本機開到（目標庫B），文件找不到，view 找得到
  2.「外部庫文件」→ 外部庫，ServerHint 空白；在本機開到（外部庫），文件找得到（外部庫文件），view 找得到
```
→ B2「父文件」找不到是因為目標庫B 只匯入了這一份文件，父文件不在。

### 第九輪 14.5.1 重跑（同一支 test-9，Notes 14.5.1 FP2）

```
A1 複製 3 份，略過 1 份，目標文件數 3；回覆的 $REF → 不對；父文件 Responses 0、回覆 Responses 1
A2 複製 0 份，略過 4 份；A3 錯誤（刪除）91（同 12.0.2，測試程式 bug）
B1 改之前：1.「父文件」→ 來源庫，ServerHint ＝來源庫的伺服器，找得到，view 找得到；2.「外部庫文件」→ 外部庫，ServerHint 空白，找得到
   改了 1 個；重新讀回：1.「父文件」→ 目標庫，ServerHint ＝來源庫的伺服器；在本機開到（目標庫），文件找得到（父文件），view 找得到；2. 不變
B2 目標庫B 文件數 1，UNID 保留；1.「父文件」→ 目標庫B，ServerHint ＝來源庫的伺服器，文件找不到，view 找得到；2.「外部庫文件」→ 外部庫，ServerHint 空白，找得到
```
→ A、B 兩段都跟 12.0.2 逐項一致。doclink 改指、DXL 對第三庫連結的影響，兩個版本都測過。

### 第十輪（test-10，Notes 12.0.2 FP5）— 拆開看 A1

```
【基準：目標庫還是空的】文件數 0
  父／回覆／回覆的回覆／從沒存在過的 UNID：都報錯（GetDocumentByUNID）4091 Invalid universal id
【C1 存「回覆的回覆」】存檔：成功，文件數 1
  父：報錯 4091
  回覆：物件 NoteID 8F6，IsValid True，IsDeleted False，Size 0，Subject 無，$REF 空白
  回覆的回覆：物件 NoteID 8FA，IsValid True，IsDeleted False，Size 110，Subject 有，$REF →回覆
【C2 不檢查、直接存「回覆」】存檔：成功，文件數 2
  父：物件 NoteID 8FE，IsValid True，IsDeleted False，Size 0，Subject 無，$REF 空白
  回覆：物件 NoteID 8F6，IsValid True，IsDeleted False，Size 103，Subject 有，$REF →父
  回覆的回覆：物件 NoteID 8FA，…Size 110，Subject 有，$REF →回覆
【C3 存「父」】存檔：成功，文件數 3
  父：物件 NoteID 8FE，…Size 88，Subject 有，$REF 空白
  回覆：8F6 Size 103 $REF →父；回覆的回覆：8FA Size 110 $REF →回覆
【C 結束時的父子關係】父：$REF 空白，Responses 1；回覆：$REF →父，Responses 1；回覆的回覆：$REF →回覆，Responses 0
（第二個對話框 D 段）D0 父→回覆→回覆的回覆 依序存：成功×3，文件數 3，父子關係正確；D1 錯誤（刪除）91 — 同第九輪 A3 的測試程式 bug
```

### 第十一輪（test-11）— 12.0.2 FP5 與 14.5.1 FP2 逐項相同

```
【E1 從沒存在過的 UNID】報錯 4091；舊 HasUnid ＝ False；新 HasUnid ＝ False
【E2 佔位（只存了回覆的回覆：成功）】物件 NoteID 8F6，IsValid True，IsDeleted False，Size 0，Subject 無；舊 True；新 False
【E3 真的文件（依序存 父／回覆／回覆的回覆：成功×3）】物件 NoteID 8FA，IsValid True，IsDeleted False，Size 93，Subject 有；舊 True；新 True
【E4 刪掉「回覆」】刪除：成功，文件數 2
  查到：物件 NoteID （空白），IsValid False，IsDeleted False；舊 True；新 False
  重存「回覆」：成功，文件數 3
  重存後：物件 NoteID 8FA，IsValid True，IsDeleted False，Size 74，Subject 有
  父：$REF 空白，Responses 1；回覆：$REF →父，Responses 1；回覆的回覆：$REF →回覆，Responses 0
【F1 新版 HasUnid 批次，第一次（子文件先搬）】複製 3 份，略過 0 份，文件數 3
【F2 重跑】複製 0 份，略過 3 份，文件數 3；父子關係同上
```

### 判讀

- 佔位物件：官方沒寫 → 文中寫成現象；「Notes 先用 $REF 的父 UNID 佔位置、真父文件存進來接手」寫成「看起來」。依據：C1 存回覆的回覆後回覆 UNID 出現 8F6／Size 0；C2 存真回覆不報 4000 且 NoteID 仍 8F6；C2 後父 UNID 出現 8FE／Size 0，C3 後 8FE 變 Size 88；AllDocuments 只算真文件。
- 只有「父文件 UNID」會出現佔位（C1 時父 UNID 仍報 4091，因為還沒有子文件指向它）。
- 刪除後：IsValid False（官方：deletion stub）、IsDeleted 也是 False（物件剛取得，IsDeleted 讀到 False；文中不對 IsDeleted 的值多做解釋）。
- E4 重存後 NoteID 同刪除前（8FA）→ 文中只陳述現象。Size 74 vs 刪除前 93 → 不寫（原因不明、與主題無關）。
- 「舊判斷 4 份文件」欄位用第九輪實測值（含 d2），「刪掉之後」舊判斷用 E4 的判斷值（第九輪 A3 因 bug 沒跑完）→ 表格寫「判斷成有，重跑會略過它」而非實跑數字。
- RepointLinks：測試的是 TestRepoint 內的迴圈（DbReplicaID = 來源才改、rti.Update、doc.Save）；函式化時加的 itemName 參數、Nothing 檢查、n>0 才存 → 文中註明。
- ServerHint 改不改：沒測 → 文中寫「可能要一併改…我沒有測」。
- 解析 doclink 用 OpenByReplicaID（先本機再來源伺服器），不是 UI 點擊 → 文中註明沒在用戶端點開。

## 文中標明「沒實測」的地方

- 批次程式的 UnprocessedDocuments 取文件、New NotesDatabase 開目標庫
- Soft deletion 開啟時的狀態
- ServerHint 要不要改（不同伺服器時）
- 在 Notes 用戶端實際點開改過的 doclink
- Java／SSJS（只在 LotusScript 測）

## 獨立審查 (review)

- 2026-12-30 獨立 subagent（WebFetch 重抓 22 個官方頁，全非 404；表格數字逐項對 sidecar 原始輸出）→ VERDICT: ISSUES，全部採納：
  1. minor：「IsValid／IsDeleted 兩個差不多」與實測矛盾（E4 stub 的 IsDeleted 是 False，擋下 stub 的只有 IsValid；官方說 IsDeleted True＝stub）→ 表格補 IsDeleted False；改寫成「真正擋下它的是 IsValid，IsDeleted 防取得後才被刪，不能取代 IsValid」
  2. minor：doclink 只測 12.0.2，description／開頭／摘要／doclink 小節／DXL 對照沒標 → 全部補標
  3. minor：1/6 第 63、93、144、146 行與新結果不一致（DXL 第三庫已補測；做法一也能改 doclink；改指沒標版本與確認方式）→ 改寫
  4. minor：1/6 佔位物件寫成通則 → 改「實測…（這點官方文件沒寫）」
  5. nit：「真文件 Size 不會是 0」是推論 → 改「實測 74～110，空物件 0」
  6. nit：「deletion stub 官方有寫」講太滿（GetDocumentByUNID 頁沒提）→ 改「說明沒提刪除，IsValid 頁寫…，實測 IsValid 正是 False」
  7. nit：表格「刪掉之後」列不是批次實跑 → 加註「取自單項測試，沒重跑整支批次」
  8. nit：en 佔位句語意偏（slot 像在 $REF 裡）→ 改寫
  9. nit：RepointLinks 的 itemName 要是 rich text → 註解補一句
- humanizer 自審另修：「沒有任何欄位」→「沒有 Subject」（只驗了 Subject 與 Size）；刪掉「我的測試庫沒有開 soft deletion」（沒確認過設定）；「前一篇」→「保留 UNID 那篇」（evergreen）

## 查證 checklist

- [x] 官方頁 curl 非 404、引述逐字
- [x] 實測數值與截圖一致（抄錄於上）
- [x] 推論標成推論（佔位機制）
- [x] 站內連結存在（npm run check:links 0 錯誤）
- [x] 連結多樣性（9 個外部 URL 各 2 次）
- [x] 獨立 fact-check（ISSUES 9 項已處理）
- [x] humanizer（自審，修 3 處）
- [x] build（1/6、1/7 暫時複製進 posts/ 後 npm run build exit 0）

## 標題候選

- GetDocumentByUNID 沒報錯，文件就在嗎？寫一支能重跑的 Notes 搬移程式（採用）
- 批次搬 Notes 文件要能重跑：deletion stub 和父文件佔位
- 搬完 Notes 文件之後：重跑判斷與 doclink 改指

## 異動日誌

- 2026-12-30 第九～十一輪實測後撰寫（zh + en）；同時修 1/6（拿掉批次程式與只看 4091 的 HasUnid，改成提醒段落；doclink 改指改為已實測）。1/6 暫不加連到本篇的連結（1/7 才上線），上線後再補。
- 2026-12-30 套用獨立審查 9 項（含 1/6 四處）＋humanizer 自審 3 處。
- 2026-12-30 第九輪在 14.5.1 FP2 重跑，結果一致 → 1/7 與 1/6 拿掉所有「doclink 只在 12.0.2 測過」的限定。
