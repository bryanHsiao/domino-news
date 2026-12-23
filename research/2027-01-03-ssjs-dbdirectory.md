---
slug: ssjs-dbdirectory
title: "SSJS 在 XPages 列出伺服器上的資料庫：標題和路徑不用 open 就讀得到，NotesDbDirectory 別存進 sessionScope"
lang: zh-TW · en
pubDate: 2027-01-03T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（12/25–1/4 排程，第 10 篇）
author_model: Opus 5.5
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 13 個官方頁＋讀 5 篇站內文）
review_result: ISSUES → 已修（0 BLOCKER / 5 minor / 3 nit，全部採納）
created: 2026-12-24
updated: 2026-12-24
---

# Research trail — ssjs-dbdirectory (2027-01-03)

**Topic**: NotesDbDirectory 的 SSJS 版，點亮 `/map/` NotesDbDirectory 節點的 SSJS 旗。
避開 LS 06/14 notes-db-directory（建立、走訪、四常數、關著的坑）與 Java 11/26 java-dbdirectory（open* 系列、createDatabase）。
SSJS 切角：**在 XPages 做資料庫選單**——關著也能讀的方法清單、session 是目前使用者、官方 SSJS 範例兩處別照抄（getNextDatabase 範例 recycle 錯、Name/getClusterName 範例把物件放 sessionScope）。
原排程的「session vs sessionAsSigner」角度改為一小段帶過並連 09/28、11/06——因為 getFirstDatabase 是否依權限過濾官方沒寫，不能當主軸。

## 研究來源

- **NotebookLM**：SSJS notebook `https://notebooklm.google.com/notebook/0c88f101-7fb7-4ce2-b35e-37a87d3547ec` ｜ 有無回答：⚠️ **未使用**——chat 汙染，清除需使用者同意。改走官方頁。
- **官方 SSJS 頁**（curl 抓取，全部 title 非 404）：
  - r_domino_DbDirectory.html — 類別說明＋「If you create a database directory for a server that does not exist or cannot be accessed, the object is created ... an exception occurs if you try to use the object in a useful way」
  - r_domino_Session_getDbDirectory.html — 「Use the empty string to indicate the current session's environment.」；範例 list box value formula
  - r_domino_DbDirectory_getFirstDatabase.html — 常數 DATABASE 1247 等；「The returned database is closed...」；「Each time you call this method, the database directory is reset」；範例 tmpdb 寫法正確
  - r_domino_DbDirectory_getNextDatabase.html — 範例 `db = dir.getNextDatabase(); db.recycle(); db = tmpdb;`（錯：recycle 下一個、tmpdb 未宣告）
  - r_domino_DbDirectory_Name.html／getClusterName.html — 範例從 `sessionScope.dbdir` 取 NotesDbDirectory
  - r_domino_DbDirectory_IsHonorShowInOpenDatabaseDialog.html — 說明句；頁面寫「Defined in NotesACL」（文件筆誤，文中未提）
  - r_domino_DbDirectory_openDatabase.html — 「An exception occurs if the database cannot be opened.」；failover
  - r_domino_DbDirectory_createDatabase.html／openDatabaseByReplicaID／openDatabaseIfModified／openMailDatabase — 範例用 getDbDirectory(null)「in the local directory」
  - r_domino_Database_IsOpen.html — 不用 open 的方法清單；「Database has not been opened yet」成因含「the user does not have permission」
  - r_domino_Database_open.html — 「An error is returned if the user does not have access rights to the database or server.」
  - （r_domino_Database_isOpen.html 小寫是 404，正確為 IsOpen）
- **Java／LS 對照**：H_NOTESDBDIRECTORY_CLASS_JAVA.html、H_NOTESDBDIRECTORY_CLASS.html 皆未列 HonorShowInOpenDatabaseDialog；javap（Notes 12.0.2）有 `isHonorShowInOpenDatabaseDialog()`／`setHonorShowInOpenDatabaseDialog(boolean)`。
- **站內**：xpages-scope-variables（09/27，Notes 後端物件不可序列化、別放 scope，來源 HCL ddwiki）、ssjs-database（11/06，session 是誰）、xpages-sessionassigner（09/28）。
- **矛盾／推論**：
  - 空字串在 XPages 指的是跑 XPage 的伺服器 → 標「我的理解」。
  - getFirstDatabase 是否略過無權限的庫 → 官方沒寫，文中照實寫，不依賴。
  - HonorShowInOpenDatabaseDialog 影響哪些方法 → 官方沒寫，文中照實寫、建議自測；Java/LS 類別頁未列（jar 有）。
  - xp:selectItems 綁字串陣列 → 依官方 getDbDirectory 範例「value formula for a list box」回傳陣列；未用 label|value 格式（沒找到官方出處）。

## 獨立審查 (review)

VERDICT：ISSUES（0 BLOCKER）→ 全部修正後 ship

- minor 1：Name/getClusterName 範例只是「從 sessionScope 取出」，不是「放進」→ description、TL;DR、小標改「假設存在／取出」。
- minor 2：「SSJS 才有說明的屬性」超出查證範圍 → 改「可讀寫的屬性」，保留「Java/LS 類別頁沒列」。
- minor 3：getDbDirectory(null) 配「in the local directory」易被讀成 null 的定義 → 改寫為範例說明，註明 getDbDirectory 頁沒提 null、是否等同空字串官方沒寫；範例一律用空字串。
- minor 4：applicationScope 快取與「不知是否依權限過濾」矛盾 → 補前提，建議 sessionScope 或 sessionAsSigner。
- minor 5：「各用一個目錄物件」未標推論 → 刪，改「先走完一種再走另一種」。
- nit 6：comboBox 加空白選項，開庫前判空。
- nit 7：補 LS 類別頁「Use an empty string ("") to indicate the current computer.」當旁證。
- nit 8：listDatabasePaths 失敗時寫 requestScope.status。
- 審查者確認：所有引述逐字、兩個「官方範例別照抄」屬實（getNextDatabase 頁整頁未宣告 tmpdb；Name/getClusterName 都 `sessionScope.dbdir`）、IsOpen 方法清單順序正確、scope 說法忠於 09/27 那篇、程式碼無誤、站內連結與描述相符、zh/en 一致。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 汙染，改官方頁）
- [x] 交叉驗證（見上）
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 5 條、5 個不重複 URL、各 20%）
- [x] build 通過（暫放 posts/ 建置 exit 0）
- [x] humanizer-zh-tw（作者依規則自審）
- [x] 獨立審查（VERDICT 見上）

## 標題候選

- [汰除] 並列：`SSJS 的 NotesDbDirectory` — 只是類別名
- [汰除] 問題先行：`XPages 怎麼列出伺服器上的資料庫？` — 沒點出坑
- [汰除] 概念 hook：`session 還是 sessionAsSigner？` — 官方沒寫列舉是否依權限過濾，撐不起主軸
- [選定] 做法先行：`SSJS 在 XPages 列出伺服器上的資料庫：標題和路徑不用 open 就讀得到，NotesDbDirectory 別存進 sessionScope`
  en 鏡像：`Listing a server's databases in XPages with SSJS: title and path work without open, and keep NotesDbDirectory out of sessionScope`

## 異動日誌

- 2026-12-24 建檔 / 研究（NotebookLM 汙染 → SSJS 官方頁 16 頁＋Java/LS 類別頁＋javap）/ 雙語稿 / 自審 / 標題 —— 本 session
- 2026-12-24 獨立審查 ISSUES（0 BLOCKER）→ 8 項全修；status staged —— 本 session
