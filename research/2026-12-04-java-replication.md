---
slug: java-replication
title: "Java 的 Replication:getReplicationInfo 拿到的是設定,改完不 save() 就白改"
lang: zh-TW · en
pubDate: 2026-12-04T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（排 12/1-12/7 Java/SSJS 續寫）
author_model: Opus 4.8
review_model:
review_result:
created: 2026-12-01
updated: 2026-12-01
---

# Research trail — java-replication (2026-12-04)

**Topic**: `lotus.domino.Replication` + `ReplicationEntry`（Java,複寫設定）。招牌坑:
(1) 改屬性不 `save()` 就白改（「your changes are lost」);(2) 它是設定物件、不觸發複寫
(觸發是 `db.replicate()`);(3) selective replication 的 `ReplicationEntry` 有**自己的**
save()（「You call save for ReplicationEntry not Replication」)。插旗 `coversClass: Replication`
＋ `apiLang: java`。排程 #4（12/4）。

## 為什麼是這題

- map 缺口:Replication 在 Java gap 清單、無對應文。
- Java 側實用:排程統一複寫設定 / 程式建 selective replication。

## 研究來源

- **NotebookLM**：未用,走官方 Java reference（web-fetch agent,20+ 頁）。
- **WebFetch（web-fetch agent)**:
  - getReplicationInfo 專屬頁(Java 與 SSJS)**皆 404** → 引 class 頁 Creation「Use getReplicationInfo
    in Database to get the Replication object.」。
  - `H_NOTESREPLICATION_CLASS_JAVA.html`(無數字後綴,_1289 版 404)→「Represents the replication
    settings of a database.」;Usage「After setting a read-write property, you must call Save for the
    changes to take effect.」、「If you do not call Save, your changes are lost.」。
  - `H_SAVE_METHOD_REPLICATION_JAVA.html` →「If you don't call save before closing the database,
    any changes to the replication properties are lost.」。
  - 屬性:CutoffInterval **long**「Number of days after which documents are automatically deleted...」;
    IsCutoffDelete;CutoffDate **唯讀**「Today's date minus the cutoff interval.」「null if isCutoffDelete
    is false」;IsDisabled;IsIgnoreDeletes(outgoing)/IsIgnoreDestDeletes(incoming);
    DontSendLocalSecurityUpdates **get/set 非 is**、new 6.5;Priority int 常數 CNOTES_REPLCONST_PRIORITY*。
  - `db.replicate()`(Database 頁)「Replicates a local database with its replica(s) on a server.」= 觸發。
  - selective:getEntry(source,dest[,createflag])「A hyphen (-) means any server.」、createflag
    false=null/true=create;`H_NOTESREPLICATIONENTRY_CLASS_JAVA.html`「Represents the replication
    settings for a pair of servers」、Formula 預設 "@All"「must be a valid replication formula」、
    Source/Destination 唯讀、IsInclude*、Views;**「You call save for ReplicationEntry not Replication.」**。
- **矛盾/假設修正**:(1) CutoffInterval 是 long 非 int;(2) CutoffDate 唯讀(由 interval 算);
  (3) DontSendLocalSecurityUpdates 用 get/set;(4) purge/stub 清除時機官方**未說明** → 不斷言;
  (5) Priority 常數無數值 → 用具名常數;(6) SSJS getReplicationInfo 404 → 跨語言段不斷言 SSJS 有此 API。

## 獨立審查 (review)

本篇未跑獨立審查模型;官方逐條查證 + 自我驗證清單。review 欄留空。

## 查證 checklist

- [x] map 缺口（Replication 無 Java 旗）、不重疊
- [x] 官方逐字（web-fetch agent;getReplicationInfo 專屬頁 404 已改引 class 頁）
- [x] save()-or-lost、設定≠觸發(db.replicate)、ReplicationEntry 自己的 save()
- [x] 屬性型別修正(CutoffInterval long/CutoffDate 唯讀/DontSend get-set)、Priority 常數
- [x] 矛盾檢查:purge 時機不斷言、SSJS API 不斷言
- [x] coversClass: Replication + apiLang java（map-lang-report）
- [x] inline-link diversity
- [x] astro sync schema

## 標題候選

- [汰除] 純功能：`Java 的 Replication:控制複寫設定` — 目錄。
- [汰除] 概念：`Java 的 Replication:它只是設定、不觸發複寫` — 對,但沒點出最痛的 save()。
- [選定] 招牌坑：`Java 的 Replication:getReplicationInfo 拿到的是設定,改完不 save() 就白改`
  — 點出最會燒時間的 save() 坑 + 設定物件本質,好搜(getReplicationInfo/save),不過度承諾。
  en 鏡像：`Replication in Java: getReplicationInfo Gives You Settings — Change Them and They're Lost Unless You save()`

## 異動日誌

- 2026-12-01 建檔 / web-fetch agent 研究官方 Java reference（修正 long/唯讀/get-set/常數/404 等）/ 寫雙語草稿 / 進 _pending
