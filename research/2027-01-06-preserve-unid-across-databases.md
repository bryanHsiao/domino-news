---
slug: preserve-unid-across-databases
title: "把 Notes 文件搬到另一個資料庫，怎麼保留原本的 UNID？"
lang: zh-TW · en
pubDate: 2027-01-06T07:30:00+08:00
tags: ["LotusScript", "Migration", "Tutorial"]
status: staged
requester: 使用者（1/5 DXL 文之後「我持續深挖 UNID 其實可以寫入，是不是可以開另一篇來寫？」→「好~go」）
author_model: Opus 5.5
review_model: Opus 5.5（general-purpose 獨立 fact-check subagent，未參與寫作）
review_result: 獨立 fact-check VERDICT：ISSUES（7 minor／3 nit，無錯誤事實、程式碼可編譯，已全部處理）；humanizer 自審
created: 2026-12-30
updated: 2026-12-30
---

# Research trail — preserve-unid-across-databases (2026-12-30)

**Topic**: 只搬部分文件到另一個（非 replica）資料庫時，怎麼保留 UNID。實測比較 CopyToDatabase／CopyAllItems＋設 UniversalID／同 UNID 空殼＋DXL 取代，看 UNID、$REF 父子關係、附件、Created、doclink；加上兩個限制（同庫重複 UNID、改既有文件 UNID）。續 1/5 dxl-file-encoding-replica-test；與 9/14 notes-document-ids（「UNID 可寫但別碰」）互補。

## 研究來源

- **NotebookLM**：LS notebook https://notebooklm.google.com/notebook/bb543ae4-7f16-4048-aee2-93d31543543e ｜ 問 UniversalID 可寫、跨庫保留 UNID、CopyToDatabase 對 UNID 的影響 ｜ ⚠️ 答非所問（回了陣列內容，chat 污染）。使用者指示「NotebookLM 先不清」→ 未清除，改走官方頁。
- **官方頁（curl 驗證非 404，逐字取引述）**：
  - H_UNIVERSALID_PROPERTY_DOC.html — Read-write；"If two documents in replica databases share the same universal ID, the documents are replicas. If you modify the UNID of an existing document, it becomes a new document. Saving a document with the same UNID as an existing document raises lsERR_NOTES_ERROR (4000)."
  - H_EXAMPLES_UNIVERSALID_PROPERTY_DOC.html — 官方範例：`Set doc = New NotesDocument(db)` … `doc.UniversalId = "AAAABBBBCCCCDDDDEEEEFFFF" + topicID` → Save；`On Error lsERR_NOTES_ERROR Goto processError` 處理重複
  - H_COPYALLITEMS_METHOD.html — "copies all of the items in the current document into the destination document. The item names are unchanged."；replace True 取代、False（預設）附加
  - H_COPYTODATABASE_METHOD.html — "Copies a document into the specified database." "Note: CopyToDatabase also saves the new document." 沒提 UNID
  - H_GETDOCUMENTBYUNID_METHOD.html — "Not matching the UNID to a document in the database raises lsERR_NOTES_BAD_UNID (4091)."
  - H_DBREPLICAID_PROPERTY_RTDOCLINK.html — "Read-write. Replica ID of the target database."
  - H_CREATED_PROPERTY_DOC.html — Read-only, "The date/time a document was created."；沒提 UNID（所以「Created 跟著 UNID 後半走」只能寫成推論）
  - 12.0.0/basic/H_DOCUMENTUNIQUEID.html — "Once created, a document's UNID never changes. If a document is copied and pasted, the pasted document gets a new UNID. Every response document has a special field called $Ref that contains the UNID of the parent document."
  - H_UNIVERSALID_PROPERTY_DOC_JAVA.html — get/setUniversalID；"throws NotesError.NOTES_MIN_ERROR_CODE (4000)"
  - reference/r_domino_Document_UniversalID.html（SSJS）— getUniversalID()/setUniversalID(unid)；"results in an exception"
  - 404 的候選：basic/H_UNIVERSALID_PROPERTY_JAVA.html、reference/r_domino_Document_setUniversalID.html、reference/r_domino_NotesDocument_UniversalID.html（沒用）

## 實測（使用者 client，Notes 12.0.2 FP5，繁中 Windows 64 位元）

測試程式在 `C:\Users\siaob\Downloads\unid-copy-test-7.lss`、`unid-copy-test-8.lss`（使用者執行、截圖回傳）。目標庫皆為 `db.CreateCopy("", …)` 建的空白庫（只有設計、Replica ID 不同）。

### 第七輪（unid-copy-test-7.lss）原始輸出

```
來源 ReplicaID 48258ED7004CD944
父文件 Created 2026-12-30 13:30:17，附件 unidtest_133017.txt
回覆 doclink：DbReplicaID ＝來源庫，DocUnID D325EB5FE62CBD7548258EDD001E3D3F
【M1 CopyToDatabase】目標文件數 2；父 UNID 不同；回覆 UNID 不同
  父 Subject=父文件，Created 2026-12-30 13:30:17（來源 13:30:17），附件 unidtest_133017.txt
  回覆的 $REF 指向的父文件：找得到，Subject=父文件
  回覆 doclink：DbReplicaID ＝來源庫，DocUnID D325EB5FE62CBD7548258EDD001E3D3F
【M2 CopyAllItems ＋ 設 UniversalID】目標文件數 2；父 UNID 相同；回覆 UNID 相同
  父 Created 13:30:17（來源 13:30:17），附件 unidtest_133017.txt；$REF 找得到
  回覆 doclink：DbReplicaID ＝來源庫，DocUnID D325…3D3F
【M3 同 UNID 空殼 ＋ DXL 取代】匯入前空殼文件數 2；目標文件數 2；父、回覆 UNID 相同
  Created 13:30:17、附件在、$REF 找得到
  回覆 doclink：DbReplicaID 48258EDD001E3EDE，DocUnID D325…3D3F
【L1 同一個庫存第二份同 UNID 文件】錯誤 4000 Notes 錯誤: 資料庫已含有此 ID (UNID) 的文件，文件數 2 → 2
【L2 改既有文件的 UNID】錯誤 4000 Notes 錯誤: (NSFNoteUpdate: 0 OID field!)（第 13 行）
```
- M1 的 $REF 為何找得到、M3 的 48258EDD001E3EDE 是誰、L2 為何報錯 → 三個疑點，第八輪補驗。
- L2 用的新 UNID 是 `"0000000000000000" & Right(unid,16)`，懷疑是全 0 前半造成。

### 第八輪（unid-copy-test-8.lss）原始輸出

```
來源庫 ReplicaID 48258ED7004CD944
來源 父 UNID D41437A03D1B091948258EDD001ECDBB
來源 回覆 UNID 21FE025BBD3BC79048258EDD001ECDBC
來源 回覆 $REF D41437A03D1B091948258EDD001ECDBB
【A1 父＋回覆 CopyToDatabase 到同一庫】
  複本 父 UNID 48258EDD001ECED548258EDD001ECDBB（前半不同、後半相同）
  複本 回覆 UNID 48258EDD001ECED548258EDD001ECDBC（前半不同、後半相同）
  複本 回覆 $REF 48258EDD001ECED548258EDD001ECDBB → $REF ＝複本父文件的新 UNID
  複本 父 Created 2026-12-30 13:36:27（來源 13:36:27）
【A2 只複製回覆到另一庫】
  複本 回覆 UNID 48258EDD001ECEFA48258EDD001ECDBC（前半不同、後半相同）
  複本 回覆 $REF 48258EDD001ECEFA48258EDD001ECDBB → $REF 變了（前半不同、後半相同）；目標庫文件數 1
【A3 同一份父文件第二次複製到同一庫】
  第二份 UNID C33599085820E38548258EDD001ECF4D → 跟第一份複本不同，文件數 2 → 3
【B DXL 匯入後的 doclink】
  目標庫 ReplicaID 48258EDD001ECF15
  匯出的 DXL：<doclink document='D41437A03D1B091948258EDD001ECDBB' view='D2F69F4C33FEF28D48258ED7004CD946' database='48258ED7004CD944' description='父文件' server='CN=…（略）
  匯入後 doclink DbReplicaID 48258EDD001ECF15 → ＝目標庫
【C1 改既有文件 UNID：前綴 AAAABBBBCCCCDDDD】存檔成功，文件數 1 → 2；原 UNID 還在；新 UNID 找得到
【C2 改既有文件 UNID：前綴全 0】錯誤（存檔）4000 Notes 錯誤: (NSFNoteUpdate: 0 OID field!)，文件數 3 → 3
```

### 第八輪 14.5.1 重跑（同一支 unid-copy-test-8.lss，Notes 14.5.1 FP2，November 18, 2026）

```
來源庫 ReplicaID 48258ED7004CD944
來源 父 UNID 5A70480904E1771A48258EDD002DF5A4
來源 回覆 UNID E373CC91EE89E0EB48258EDD002DF5A6
來源 回覆 $REF 5A70480904E1771A48258EDD002DF5A4
【A1 父＋回覆 CopyToDatabase 到同一庫】
  複本 父 UNID 48258EDD002DF68D48258EDD002DF5A4（前半不同、後半相同）
  複本 回覆 UNID 48258EDD002DF68D48258EDD002DF5A6（前半不同、後半相同）
  複本 回覆 $REF 48258EDD002DF68D48258EDD002DF5A4 → $REF ＝複本父文件的新 UNID
  複本 父 Created 2026-12-30 16:22:00（來源 16:22:00）
【A2 只複製回覆到另一庫】
  複本 回覆 UNID 48258EDD002DF76F48258EDD002DF5A6（前半不同、後半相同）
  複本 回覆 $REF 48258EDD002DF76F48258EDD002DF5A4 → $REF 變了（前半不同、後半相同）；目標庫文件數 1
【A3 同一份父文件第二次複製到同一庫】
  第二份 UNID F4291BB2621E19A048258EDD002DFA51 → 跟第一份複本不同，文件數 2 → 3
【B DXL 匯入後的 doclink】
  目標庫 ReplicaID 48258EDD002DF8A1
  匯出的 DXL：<doclink document='5A70480904E1771A48258EDD002DF5A4' view='D2F69F4C33FEF28D48258ED7004CD946' database='48258ED7004CD944' description='父文件' server='CN=…（略）
  匯入後 doclink DbReplicaID 48258EDD002DF8A1 → ＝目標庫
【C1 改既有文件 UNID：前綴 AAAABBBBCCCCDDDD】存檔成功，文件數 1 → 2；原 UNID 還在；新 UNID 找得到
【C2 改既有文件 UNID：前綴全 0】錯誤（存檔）4000 Notes 錯誤: (NSFNoteUpdate: 0 OID field!)，文件數 3 → 3
```

→ A1–A3、B、C1、C2 六項跟 12.0.2 FP5 的結果逐項一致。

### 第七輪 14.5.1 重跑（同一支 unid-copy-test-7.lss，Notes 14.5.1 FP2）

```
來源 ReplicaID 48258ED7004CD944
父文件 Created 2026-12-30 16:24:18，附件 unidtest_162419.txt
回覆 doclink：DbReplicaID ＝來源庫，DocUnID A2526E804A0C966348258EDD002E2BE6
【M1 CopyToDatabase】目標文件數 2；父文件 UNID 不同；回覆 UNID 不同
  父文件 Subject=父文件，Created 2026-12-30 16:24:18（來源 16:24:18），附件 unidtest_162419.txt
  回覆的 $REF 指向的父文件：找得到，Subject=父文件
  回覆 doclink：DbReplicaID ＝來源庫，DocUnID A2526E804A0C966348258EDD002E2BE6
【M2 CopyAllItems + 設 UniversalID】目標文件數 2；父文件 UNID 相同；回覆 UNID 相同
  父文件 Subject=父文件，Created 2026-12-30 16:24:18（來源 16:24:18），附件 unidtest_162419.txt
  回覆的 $REF 指向的父文件：找得到，Subject=父文件
  回覆 doclink：DbReplicaID ＝來源庫，DocUnID A2526E804A0C966348258EDD002E2BE6
【M3 同 UNID 空殼 + DXL 取代】匯入前空殼文件數 2；目標文件數 2；父文件 UNID 相同；回覆 UNID 相同
  父文件 Subject=父文件，Created 2026-12-30 16:24:18（來源 16:24:18），附件 unidtest_162419.txt
  回覆的 $REF 指向的父文件：找得到，Subject=父文件
  回覆 doclink：DbReplicaID 48258EDD002E2F91，DocUnID A2526E804A0C966348258EDD002E2BE6
【L1 同一個庫存第二份同 UNID 文件】錯誤 4000 Notes 錯誤: 資料庫已含有此 ID (UNID) 的文件，文件數 2 → 2
【L2 改既有文件的 UNID】錯誤 4000 Notes 錯誤: (NSFNoteUpdate: 0 OID field!)（第 13 行）
```

→ M1–M3、L1 跟 12.0.2 FP5 一致；L2 一樣是全 0 前半測試值造成（第八輪 C1/C2 已在 14.5.1 釐清）。至此兩輪測試在 12.0.2 FP5、14.5.1 FP2 都跑過。

### 判讀

- CopyToDatabase：新 UNID＝新前半＋原後半；同一目標庫前半相同（A1 父、子皆 …ECED5）；$REF 用同規則改寫（A1、A2）。A3：第二次複製前後半都變（後半 ECF4D 是新的），不報錯，多一份。
- 「前半像時間值、接近目標庫建立時間」：t1/t2 前半 …ECED5、…ECEFA，t3 Replica ID …ECF15，三個庫連續建立 → **推論**，未印出 t1/t2 Replica ID，文中寫成「看起來像…官方沒寫，我也沒有再驗證」。
- Created：M2 新文件晚 ≥3 秒建立仍顯示來源時間；CopyToDatabase 後半不變、Created 不變 → **推論** Created 跟著 UNID 後半走，文中寫成推論（官方 Created 頁沒提）。
- DXL doclink 改寫成目標庫：B 實測確認；官方沒寫；只測了指向來源庫本身的 doclink。
- 改既有文件 UNID：C1 與官方「becomes a new document」一致，原文件仍在；C2 全 0 前半 → 4000 `0 OID field!`，第七輪 L2 的錯是測試值造成，不推翻官方。
- DXL 做法「重跑時已有同 UNID 文件就原地取代」：依據 1/5 文的實測（ReplicaRequiredForReplaceOrUpdate = False 時同 UNID 原地取代），這篇沒重測。

## 文中標明「沒實測」的地方

- 用 DbReplicaID 把 doclink 改指目標庫（官方 Read-write，未測）
- 批次程式整支（CopyKeepUnid 每行測過、HasUnid 的 4091 依官方頁；整支沒跑）
- 指向其他資料庫的 doclink 在 DXL 匯入時會不會被改
- Java／SSJS（只在 LotusScript 測）
- （14.5.1 已補：第七、八輪都在 14.5.1 FP2 重跑、結果一致，此項移除）

## 獨立審查 (review)

- 2026-12-30 獨立 subagent（WebFetch 重抓 18 個官方頁，全非 404；實測數值與本檔原始輸出逐項對照）→ VERDICT: ISSUES，全部採納：
  1. 比較表 DXL「同一份再搬一次」：重建空殼會 4000；「原地取代」只在跳過空殼時成立，且依據是 1/5 文 → 改寫並註明出處
  2. 「前半換、後半留」A3 是反例 → 摘要、表格加「第一次複製」
  3. 「建立時間不變，因為後半沒變」推論寫成因果 → 改「我推測兩者有關」
  4. 「一定會換 UNID」→ 限定「複製到非 replica 的庫」
  5. 「同一目標庫前半都一樣」只看兩份 → 改「這次的兩份相同」並指向 A3
  6. 全 0 前半只測了改既有文件 → 限定並註明新文件沒測
  7. zh「換語言一樣能用」vs en "should" → zh 改「應該」
  8. NoteID「一定會變」→「不保證相同」（官方 NoteID 頁 "generally have different note IDs"）
  9. doclink「指向目標庫父文件」是依屬性值推論 → 註明沒點開確認
  10. 「接近目標庫建立時間」→「接近同一批建立的資料庫的 Replica ID」
- 審查者額外確認：Java Document／SSJS NotesDocument 都有 copyAllItems、copyToDatabase；`On Error 4091 GoTo` 語法、批次程式可編譯；站內連結 slug 存在。

## 查證 checklist

- [x] 官方頁 curl 非 404、引述逐字
- [x] 實測數值與截圖一致（抄錄於上）
- [x] 推論標成推論（Created、前半來源）
- [x] 站內連結存在（npm run check:links 0 錯誤）
- [x] 連結多樣性（9 個外部 URL 各 2 次）
- [x] 獨立 fact-check（ISSUES 10 項已處理）
- [x] humanizer（自審，正文無需改動）
- [x] build（暫時複製進 posts/ 後 npm run build exit 0）

## 標題候選

- 把 Notes 文件搬到另一個資料庫，怎麼保留原本的 UNID？（採用）
- 跨資料庫搬文件保留 UNID：CopyToDatabase、CopyAllItems、DXL 實測比較
- UniversalID 可以寫：搬文件時讓 UNID 不變的三種做法

## 異動日誌

- 2026-12-30 初稿（zh + en），第七、八輪實測後撰寫。
- 2026-12-30 套用獨立審查 10 項；1/5 文的 UniversalID 段落加上本篇續篇連結。
- 2026-12-30 第八輪在 Notes 14.5.1 FP2 重跑，結果一致；正文「做法二」加一句、附錄環境改寫為兩輪各在哪個版本跑。
- 2026-12-30 第七輪也在 14.5.1 FP2 重跑，結果一致；description、開頭、做法二、附錄改為「12.0.2 和 14.5.1 都測過」。
- 2026-12-30 第九～十一輪發現原本的 HasUnid（只看 4091）會漏搬：回覆先存時父 UNID 上有 Size 0 的物件、刪除後有 deletion stub，兩者都不報 4091。→ 拿掉本篇的批次程式和 HasUnid，改成一段提醒（看 IsValid／IsDeleted／Size）；doclink 改 DbReplicaID 改為已實測（第九輪 B1，12.0.2）；重點摘要第 4 點、附錄補上。批次程式與 doclink 細節移到 1/7 rerunnable-unid-migration（研究紀錄見該篇）。1/7 上線後在本篇補連結。
