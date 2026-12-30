---
slug: dxl-file-encoding-replica-test
title: "用 DXL 搬 Notes 文件，為什麼中文變亂碼、UNID 也換了？"
lang: zh-TW · en
pubDate: 2027-01-05T07:30:00+08:00
tags: ["LotusScript", "Migration", "Tutorial"]
status: staged
requester: 使用者（讀 IT Precinct 文後要求「獨立寫一篇帶有驗證的」）
author_model: Opus 5.5
review_model: Opus 5.5（general-purpose 獨立 fact-check subagent，未參與寫作）
review_result: 獨立 fact-check VERDICT：ISSUES（11 項 minor/nit，已處理）；humanizer 自審
created: 2026-12-30
updated: 2026-12-30
---

# Research trail — dxl-file-encoding-replica-test (2026-12-30)

**Topic**: DXL 匯出成檔案、匯入別的庫的兩個前提，以使用者 client 實測佐證：(1) 寫檔編碼（Print # 不指定 Charset → 平台 code page）；(2) REPLACE 需同 replica（ReplicaRequiredForReplaceOrUpdate / 4522）。附 stale handle 實測。起點是 IT Precinct 文；也補上舊文 dxl-round-trip-pitfalls 沒寫的 replica 前提。

## 研究來源

- **NotebookLM**：LS notebook https://notebooklm.google.com/notebook/bb543ae4-7f16-4048-aee2-93d31543543e ｜ 問句存於 session scratchpad（nblm-dxl-enc.txt：DXL 匯出寫檔編碼、Open Charset、NotesStream charset、匯入器如何判斷輸入編碼、ReplicaRequiredForReplaceOrUpdate 行為）｜ ⚠️ 答非所問（回了陣列刪除的內容，疑似腳本抓到前一題答案或 chat 污染，未清除，依規定清除前須先問使用者）→ 改走官方頁。
- **官方頁（curl 驗證非 404，逐字取引述）**：
  - LSAZ_OPEN_STATEMENT.html — Charset 未指定用 platform code page、BOM 例外（逐字引用）
  - H_OPEN_METHOD_STREAM.html — charset$ 預設 "System"、檔案不存在會建立
  - H_WRITETEXT_METHOD_STREAM.html — 只有 Unicode/UTF-16/UTF-16BE/UTF-16LE 寫 BOM
  - H_CHARSET_PROPERTY_STREAM.html — 新 stream 的 Charset 是 Unicode（未入文）
  - H_IMPORT_METHOD_IMPORTER.html — 已讀寫過的檔案 stream 要關掉重開才能當輸入
  - H_EXPORT_METHOD_EXPORTER.html — Export 回傳 String
  - H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER.html — 預設 True、4522 與 log 訊息（逐字）
  - H_DOCUMENTIMPORTOPTION_PROPERTY_IMPORTER.html — 相符＝replica ID＋UNID（逐字）
  - H_UNIVERSALID_PROPERTY_DOC.html — Read-write（測試用來預放同 UNID 文件）
  - H_TRUNCATE_METHOD_STREAM.html — 範例用 Truncate，確認存在
  - H_REPLICAREQUIREDFORREPLACEORUPDATE_PROPERTY_IMPORTER_JAVA.html — Java get/set，預設 true
  - reference/r_domino_DxlImporter_ReplicaRequiredForReplaceOrUpdate.html — SSJS 屬性
  - https://www.w3.org/TR/xml/ 4.3.3 — 非 UTF-8/16 須有 encoding 宣告（逐字）
  - H_OUTPUTXMLDECL_PROPERTY_EXPORTER.html → 404，未使用
- **實測（使用者 client：Notes 12.0.2 FP5、Windows 64、繁中）**：
  - 第一輪 dxl-encoding-replica-test.lss：DXL 開頭 `<?xml version='1.0'?>`（無 encoding）；檔案 A=660 B=677 C=679；開頭位元組皆 3C 3F 78；A 兩種讀法中韓皆錯，B/C 兩種讀法皆正確；CREATE 同庫 UNID 換新；R1（空目標 True）、R2（空目標 False）皆成功且新 UNID；R3/R4 前提不成立（目標無同 UNID）。
  - 第二輪 dxl-replica-test-2.lss：預放同 UNID 成功；P1 非 replica True → 4522，log id 7016 中文訊息，文件維持舊版；P2 False → 原地取代、UNID 同、Subject 第二版、數量 1；P3 同庫 True → 原地取代、NoteID 不變，但讀回 Subject 為第二版（疑 stale handle）。
  - 第三輪 dxl-stale-handle-test-3.lss：S1 仍持有 src → GetDocumentByUNID 回傳同一 src 物件、讀到第二版，GetDocumentByID 也是第二版；S2 先 Delete src → 兩者皆第一版。證實 P3 讀值是 stale handle。
  - 14.5.1 FP2（Windows/64，使用者另一台 client）三支全部重跑：結果與 12.0.2 FP5 逐項相同（A=660 B=677 C=679、開頭 3C 3F 78、編碼矩陣、CREATE 換 UNID、R1–R4、P1 4522/id 7016、P2 原地取代、P3 NoteID 不變、S1/S2）。來源 ReplicaID 相同（同一測試庫）。A 檔大小相同 → 推斷寫檔同為 CP950，即繁中 Windows（使用者未明確回覆系統語言）。
  - 副產品：變數取名 `imp` 編譯失敗 "Unexpected: Imp; Expected: Identifier"（Imp 為運算子）。
- **推論（文中已標明）**：A 檔韓文每字 1 byte 為大小推算；匯入器為何不受 stream charset 影響（B 用預設也正確）未見文件。
- **矛盾檢查**：實測與官方一致（4522 只在 replica 不符且有相符 UNID 時出現，與「相符＝replica＋UNID」定義吻合）。舊文 dxl-round-trip-pitfalls 的 REPLACE 範例未提 replica 前提，本文補充並連回，舊文未改。

## 獨立審查 (review)

- reviewer 模型：Opus 5.5（general-purpose subagent，WebFetch 重抓全部 HCL 14.5.1 頁、W3C XML、IT Precinct 文、LSAZ_CALL_STATEMENT）
- VERDICT：ISSUES（已修）
- 抓到的問題：(1)「哪種 charset 都救不回來」講過頭（中文位元組仍在，只測了兩種讀法）→ 改「預設或 UTF-8 開都一樣、韓文寫檔時就丟了」；(2) 註解中 B 寫法 `st.Open(path, "UTF-8")` 無 Call 帶括號多參數會編譯失敗 → 加 Call；(3) 14.5.1 那台系統語言是推斷（GBK 也會得到 660）→ 改寫成「另一台 Windows client、結果逐項相同」；(4)「NoteID 也拿到同一物件」未證實 → 改為 UNID 是同一物件、NoteID 讀到舊值；(5)「英文環境不會出事」只在純 ASCII 成立 → 改；(6) SSJS 寫成小寫屬性 → 改 setReplicaRequiredForReplaceOrUpdate(flag)；(7) 官方 4522 句沒提同 UNID → 引述後補說明；(8) WriteText BOM 少「空檔案」條件 → 補；(9) P3 匯入哪一版 → 表格註明第一版 DXL；(10) stale handle 在地化；(11) sidecar 標題與日誌未更新 → 補。
- 另採納：IT Precinct 範例設了 ReplicaRequiredForReplaceOrUpdate = False 未說明 → 開頭補一句。
- 確認無誤：所有官方引述逐字、Open Charset 語法、EOL_NONE 使 9+10−2=17 與 C=B+2 自洽、常數名、Truncate、程式碼其餘部分、實測描述與 sidecar 一致、站內 slug。

## 查證 checklist

- [x] NotebookLM → 失敗，改官方頁（原因見上）
- [x] 交叉驗證無矛盾
- [x] 所有 URL 非 404
- [x] inline-link diversity（每語言 11 條，單一 URL 最高 9%）
- [x] build 通過
- [x] humanizer-zh-tw
- [x] 獨立審查

## 標題候選

- [汰除] 問題先行：`DXL 匯出再匯入，中文為什麼變亂碼？` — 只涵蓋一半（replica 沒進標題）
- [汰除] 驚嚇式：`DXL 搬資料的兩個坑` — 「坑」偏誇張，且不說明是什麼
- [汰除] 條件先行：`DXL 存成檔案再匯入別的庫：檔案要用 UTF-8 寫，取代要看 replica ID（Notes 12.0.2／14.5.1 實測）` — 兩個前提直接寫出、標明實測版本

- [選定] 問題導向：`用 DXL 搬 Notes 文件，為什麼中文變亂碼、UNID 也換了？` — 讀者視角：標題只講讀者會遇到的現象，版本資訊放內文

## 異動日誌

- 2026-12-30 讀 IT Precinct 文比較、使用者要求獨立實測文；官方頁研究；寫三支測試 agent，使用者在 12.0.2 FP5 跑三輪；zh/en 草稿、sidecar（Opus 5.5）
- 2026-12-30 使用者在 14.5.1 FP2 client 重跑三支，結果逐項相同，補進文章與標題
- 2026-12-30 獨立審查 ISSUES 11 項→全部處理；build 驗證；進 _pending
- 2026-12-30 使用者反映難讀；依外部讀者視角分析重寫 zh：標題改問題導向「用 DXL 搬 Notes 文件，為什麼中文變亂碼、UNID 也換了？」、情境開頭、三點摘要、問題一二三＋補充＋實務建議＋修正程式、細節移附錄；補引 H_NOTESDOCUMENT_CLASS.html「NotesDocument objects are cached in RAM…」。en 待第四輪（dxl-unid-test-4：同 replica 無同 UNID、CopyToDatabase 是否保留 UNID）結果後一併改寫
- 2026-12-30 第四輪測試（dxl-unid-test-4.lss，只在 12.0.2 FP5 跑；前三輪兩版逐項相同，使用者問要不要跑 14 版，判斷不需要）：
  - T1 目標＝來源的 replica（ReplicaID 48258ED7004CD944 相同）、目標沒有這份文件，REPLACE_ELSE_CREATE 預設 True → 成功、匯入 1 筆、新 UNID，目標無同 UNID 文件
  - T2 同上改 CREATE → 新 UNID
  - T3 CopyToDatabase 到非 replica 空白複本（CreateCopy，ReplicaID 48258EDD00127EC6）→ 複製過去的文件 UNID 不同（前綴為目標庫產生）；改來源後匯入（REPLACE_ELSE_CREATE 預設 True）→ 成功、新 UNID、無 4522
  - 結論：「新增」路徑一律換 UNID（含 replica）；CopyToDatabase 不保留 UNID，「new copy 保留 UNID」這個實務例子不成立
- 2026-12-30 依使用者意見（UNID 無法自己決定，同 UNID 實務上就是 replica）改寫問題三：同 replica 用預設即可原地取代為主軸；「非 replica 卻有同 UNID」寫成少見情況、註明是手動設 UniversalID 才做出來；ReplicaRequired=False 一般搬移用不到。zh 表格加一列（沒有/相同/True→新 UNID），修正「第三列」→「第四列」。en 依同架構重寫（標題 "Moving Notes documents with DXL: why did the Chinese text break and the UNID change?"）
- 2026-12-30 補 4522 官方英文 log 訊息引述＋白話中文說明（使用者要求）
- 2026-12-30 改寫版獨立審查（general-purpose subagent）VERDICT：ISSUES，0 blocker／6 minor／3 nit：
  1. 「預設設定就能取代」易被讀成 DocumentImportOption 也預設（預設是 CREATE）→ 改寫成「REPLACE_ELSE_CREATE＋ReplicaRequired 維持預設」✅
  2. 「整個匯入就停在這裡」過度宣稱 → 改「Import 丟 4522、沒錯誤處理就停在這行；多文件 DXL 其他文件未測」✅
  3. 「官方那句沒提要有同 UNID」與同頁 log 訊息 "a matching … note" 衝突 → 改為 log 訊息與實測一致 ✅
  4. New Copy（含文件）可能保留 UNID、replica ID 不同＝4522 實務情境（審查者推論、無官方佐證）→ 寫 dxl-newcopy-test-5.lss 待使用者實測；CopyToDatabase 敘述限定「複製到非 replica 的庫」✅
  5. 「原篇說取代模式可避免重複」比原文強（原文："mass import operations can cause document duplication if DocumentImportOption is not carefully configured"）→ 改「言下之意」✅
  6. sidecar 缺第四輪與 1→2→3→4 測試模式 → 已補第四輪；1→2→3→4 為第一輪：非 replica 空庫、REPLACE_ELSE_CREATE，同一份 DXL 重複匯入 ✅
  7. nit NoteType 佔位字 → 加註 ✅；8. nit 匯出側 st.Open 未檢查回傳 → 改 If Not … Error ✅；9. nit「不要重複匯入」缺前提 → 加「目標庫原本沒有這份文件時」✅
- 2026-12-30 第五輪（dxl-newcopy-test-5.lss，12.0.2 FP5，測試庫與複本都在伺服器 LDAT05/TheNet）：File → Application → New Copy（Application design and documents）
  - 來源 ReplicaID 48258ED7004CD944、複本 48258EDD001376A3（不同）；測試文件 UNID 41D94F26FF936C5348258EDD00134D6B 在複本裡存在（Subject=第一版）→ New Copy 保留 UNID
  - 來源改「第二版」後匯出、REPLACE_ELSE_CREATE＋預設 True 匯入複本 → 錯誤 4522，log id='7016' 中文訊息；複本文件維持第一版、NewCopyTest 文件數 1
  - 審查第 4 項推論證實 → 文章問題三改以 New Copy 為 4522 實務情境，UniversalID 手設改為附帶說明；實務建議加一條 New Copy 會 4522
  - 第一版程式 New NotesDatabase("", fname) 找本機而失敗，改 db.Server
- 2026-12-30 第六輪（dxl-newreplica-test-6.lss，12.0.2 FP5，伺服器 LDAT05/TheNet）：File → Replication → New Replica（立即建立）
  - 來源與新抄本 ReplicaID 皆 48258ED7004CD944；測試文件 UNID DA4117CE4512A49348258EDD00143037 在抄本裡存在（第一版，NoteID 952）
  - 來源改第二版後匯出、REPLACE_ELSE_CREATE＋預設 True 匯入抄本 → 成功、匯入 1 筆、UNID 相同、NoteID 不變（原地取代）、Subject=第二版、文件數 1
  - 補上先前缺口：「有同 UNID、Replica ID 相同 → 原地取代」原本只在同一個庫驗證，現在以獨立抄本檔案驗證；文章問題三 replica 段加一句實測
- 2026-12-30 讀者視角審查（peer session「評估在寫作流程加入讀者視角審查」，冷讀者 subagent 只讀 zh 正文、6 題問卷）：需改，主要 3／次要 7。依使用者同意全數處理：
  - 主要：缺「該怎麼辦」→ 新增〈回到開頭：UNID 要保留怎麼辦？〉：新庫保不住 UNID；要保留就先建 New Replica／New Copy；不保留就用 ImportDxlToDb 回傳 NoteID 寫 OrigUNID 對照欄位；手動設 UniversalID 表態「技術可行、不建議當正式做法」（使用者同意此立場）
  - 主要：「replica 卻沒有這份文件」補測法說明（replica 先建好、之後才在來源新增、未抄寫）
  - 主要：問題三改「關鍵在 B 有沒有同 UNID」→ 表格（只留「有同 UNID」3 列，去掉與問題二重複的列）→ New Replica／New Copy 實測佐證；官方句推敲與手設 UniversalID 括號移附錄
  - 次要：摘要拆 4 點；ReplaceDbProperties／OutputDOCTYPE 補註（已核對官方頁：ReplaceDbProperties False 為預設＝保留目標庫屬性；OutputDOCTYPE False＝不輸出 !DOCTYPE）；id='7016' 說明；補充段去掉測試變數名 src；附錄不再用「輪」改情境名稱；Imp 坑移到修正程式旁；補批次迴圈（標明未另行實測）
  - 修正程式 ImportDxlToDb 改 Function 回傳 GetFirstImportedNoteID（測試 agent 已實際用過此方法；H_GETFIRSTIMPORTEDNOTEID_METHOD_IMPORTER.html 404，未引用）
  - 本輪未重跑獨立事實審查：新增的事實主張（ReplaceDbProperties、OutputDOCTYPE）已直接核對官方頁，其餘為重排與既有實測
- 2026-12-30 修正「手動設 UniversalID 不建議當正式做法」：此立場無出處，且官方 H_UNIVERSALID_PROPERTY_DOC.html 明定 Read-write、範例即新建文件時指定 UNID（H_EXAMPLES_UNIVERSALID_PROPERTY_DOC.html），Usage 寫明 "If you modify the UNID of an existing document, it becomes a new document. Saving a document with the same UNID as an existing document raises lsERR_NOTES_ERROR (4000)." → 改中性敘述＋限制（同庫重複報 4000）＋指向續篇（保留 UNID 搬移，預定 2027-01-06；續篇 staged 後補站內連結）
