---
slug: ssjs-viewentrycollection
title: "XPages 批次改欄位:stampAll 直接寫進 storage、不用 save(),但記憶體裡的文件看不到"
lang: zh-TW · en
pubDate: 2026-12-05T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（排 12/1-12/7 Java/SSJS 續寫）
author_model: Opus 4.8
review_model: general-purpose (獨立 fact-check subagent)
review_result: "ISSUES→已修;全頁 200,stampAll 三眉角 / FTSearch 相關性 / 官方範例確有 recycle 皆確認。修 1 minor:updateAll「no-op/什麼都不做」收斂為官方「not useful」。(sidecar Count 筆記更正:Count 是唯讀屬性、無 getCount。)"
created: 2026-12-01
updated: 2026-12-01
---

# Research trail — ssjs-viewentrycollection (2026-12-05)

**Topic**: SSJS `NotesViewEntryCollection`（XPages,批次操作）。招牌坑:`stampAll`
立即寫進 storage、不用 save(),但**不改既有 NotesDocument 物件**(要重抓)、且呼叫前
自己的改動要先存。插旗 `coversClass: ViewEntryCollection` ＋ `apiLang: ssjs`。
排程 #5（12/5,配對 11/21 java-viewentrycollection）。

## 為什麼是這題

- map 缺口:ViewEntryCollection 有 Java 文（11/21）缺 SSJS 旗。
- SSJS 側實用:XPages 批次改欄位 / 刪 / 歸資料夾的正解;stampAll 的 storage vs 記憶體語意是頭號困惑。

## 研究來源

- **NotebookLM**：未用,走官方 SSJS reference（web-fetch agent,16 頁全 200）。
- **WebFetch（web-fetch agent)**:
  - `r_domino_ViewEntryCollection.html` →「collection of view entries of type document sorted in
    view order」;「does not include entries of type category and total」;「FTSearch method...
    changes the content of the collection」;「Avoid automatically updating the parent view by
    explicitly setting IsAutoUpdate to false」。
  - `r_domino_ViewEntryCollection_stampAll.html` →「Replaces the value of a specified item...」;
    「item values are immediately written to the documents in storage」;「You do not have to use
    the save method...」;「does not modify existing NotesDocument objects. Documents must be
    retrieved again...」;「any documents modified by your program must be saved before calling
    this method」;「If the item does not exist, it is created」。
  - `r_domino_ViewEntryCollection_FTSearch.html` → void;「sorted by relevance with highest
    relevance first」(**非 view 順序**);maxdocs 0 全部;無索引較慢;current pointer reset。
  - intersect/merge/subtract → 吃 noteid(str/int)或 NotesBase;「must be in the same database」;
    「View entries must point to documents」;void 原地改。
  - removeAll(force)「Permanently removes...」;putAllInFolder(createOnFail 預設 true);
    markAllRead(db 不追 unread 則無效);**updateAll「As of Release 8.5.3, this method is not
    useful because JavaScript does not run in the context of an agent.」**。
  - getFirstEntry(空回 null)/getNextEntry(無下一個回 null,**官方範例有 entry.recycle()**)/
    getNthEntry(1-based、「strongly discouraged for performance」)/ Count 是唯讀屬性(無 getCount 方法)。
- **矛盾/假設修正**:(1) stampAll 官方**沒說**繞過 computeWithForm/agent 或更快 → 只寫「立即寫
    storage、不用 save、記憶體文件不變」;(2) `stampAllMulti` SSJS 清單**無** → 不寫;(3) IsAutoUpdate
    在 **View** 上非本類別;(4) 官方 SSJS 迭代範例**有 recycle** → 不寫「SSJS 不用 recycle」;
    (5) FTSearch 依相關性排序;(6) updateAll SSJS 無用;(7) getNthEntry 不宜迴圈;(8) Count 是唯讀屬性(非方法、無 getCount)。

## 獨立審查 (review)

2026-12-01 補跑管線第 6 步:獨立 fact-check subagent(general-purpose,重抓官方頁逐條核對)。

VERDICT：ISSUES(已修)

sourced 三頁 + updateAll + 支援方法頁全 HTTP 200,引用逐字。stampAll 三眉角(立即寫 storage 不用 save、不改記憶體物件要重抓、呼叫前先存自己的改動)、FTSearch 依相關性排序、官方範例確實有 recycle —— 皆確認。抓到 1 minor(已修):`updateAll` 的「no-op / 什麼都不做」措辭過強,官方只說「not useful because JavaScript does not run in the context of an agent」→ 標題與描述收斂為「沒有用途 / not useful」,不斷言「什麼都不做」。另更正 sidecar 一筆內部筆記(Count 是唯讀屬性、非 getCount 方法;正文未用、無發布瑕疵)。

## 查證 checklist

- [x] map 缺口（ViewEntryCollection 缺 SSJS 旗）、不與 java-viewentrycollection 重疊
- [x] 官方逐字（web-fetch agent 16 URL 全 200）
- [x] stampAll 三眉角(storage/記憶體/先存)、FTSearch 相關性排序、intersect/merge/subtract、updateAll 無用
- [x] 矛盾檢查:stampAll 不誇大、stampAllMulti 不寫、recycle 不斷言、IsAutoUpdate 歸屬
- [x] coversClass: ViewEntryCollection + apiLang ssjs（map-lang-report）
- [x] inline-link diversity
- [x] astro sync schema

## 標題候選

- [汰除] 純功能：`XPages 的 ViewEntryCollection:批次操作` — 目錄。
- [汰除] 好處先行：`XPages 批次改欄位:stampAll 一行搞定五千份` — 爽但漏了會踩的記憶體坑。
- [選定] 招牌坑：`XPages 批次改欄位:stampAll 直接寫進 storage、不用 save(),但記憶體裡的文件看不到`
  — 點出好處 + 最會困惑的「設了卻看不到」坑,好搜(stampAll),不過度承諾。
  en 鏡像：`Bulk Field Edits in XPages: stampAll Writes to Storage Without save() — and Your In-Memory Docs Won't See It`

## 異動日誌

- 2026-12-01 建檔 / web-fetch agent 研究官方 SSJS reference（修正 stampAll 語意等 8 處假設）/ 寫雙語草稿 / 進 _pending
- 2026-12-01 補跑獨立 fact-check(general-purpose subagent,重抓官方頁)→ ISSUES,1 minor(updateAll no-op→not useful)已修 + 更正 Count 內部筆記
