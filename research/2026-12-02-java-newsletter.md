---
slug: java-newsletter
title: "Java 的 Newsletter:formatDocument 給你一份、formatMsgWithDoclinks 給你一串 doclink"
lang: zh-TW · en
pubDate: 2026-12-02T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（排 12/1-12/7 Java/SSJS 續寫）
author_model: Opus 4.8
review_model: general-purpose (獨立 fact-check subagent)
review_result: "PASS;7 官方頁全 200,引用逐字、簽章正確、code 有效,save/send 需求為官方明載非推論。修 1 nit:DoScore 條件貼回官方「sorted collection」措辭。"
created: 2026-12-01
updated: 2026-12-01
---

# Research trail — java-newsletter (2026-12-02)

**Topic**: `lotus.domino.Newsletter`（Java）—— 程式化產生摘要信/電子報。招牌二分:
`formatDocument(db,n)` 渲染第 n 份單一文件 vs `formatMsgWithDoclinks(db)` 整個 collection
→ 一份 doclink 彙整;兩者回的 Document 只在記憶體、要自己 save/send。插旗
`coversClass: Newsletter` ＋ `apiLang: java`。排程 #2（12/2）。

## 為什麼是這題

- map 缺口:Newsletter 在 Java gap 清單、無對應文。
- Java 側實用:後端排程做每日彙整信的正解,少見但有份量。

## 研究來源

- **NotebookLM**：未用,走官方 Java reference（web-fetch agent）。
- **WebFetch（web-fetch agent,9 頁全 ✓ 200,Java 頁 = LS 檔名插 `_JAVA`）**：
  - `H_NOTESNEWSLETTER_CLASS_JAVA.html` →「Document or set of documents that contains
    information from, or links to, several other documents.」;`session.createNewsletter(dc)` 取得。
  - `H_CREATENEWSLETTER_METHOD_JAVA.html`（Session 方法)→ 吃 DocumentCollection「Can be null.」。
  - `H_FORMATDOCUMENT_METHOD_JAVA.html` → 回 Document、渲染第 n 份(**index 從 1 起**);
    「must explicitly call the save method」/「send method」;目標 db 無 default view →
    「Special database object cannot be located.」。
  - `H_FORMATMSGWITHDOCLINKS_METHOD_JAVA.html` →「a link to each document in the newsletter
    collection」;body 放檔名/連結/分數/subject/查詢。
  - `H_DOSCORE_PROPERTY_JAVA.html` → 預設 true;「applies only to newsletters with sorted
    collections」、「If...unsorted, this property has no effect」;對 formatDocument 無效。
  - `H_DOSUBJECT_PROPERTY_JAVA.html` → 預設 true;「must be used in conjunction with the
    SubjectItemName property」;「must set both...before calling FormatMsgWithDoclinks」。
  - `H_SUBJECTITEMNAME_PROPERTY_JAVA.html` → **無標示預設值**(不假設是 "Subject")。
  - 兩個 Examples 頁:FTSearch→createNewsletter→set 旋鈕→format→appendItemValue(Form/Subject)→send。
- **矛盾/假設修正**：collection 為空的行為官方**未說明**(範例用 `if (dc.getCount()>0)` 防禦,
  但非明文)→ 文章不斷言空集合會怎樣。DoScore/DoSubject 對 formatDocument 無效是明文。

## 獨立審查 (review)

2026-12-01 補跑管線第 6 步:獨立 fact-check subagent(general-purpose,重抓官方頁逐條核對)。

VERDICT：PASS

7 個官方頁(class / createNewsletter / formatMsgWithDoclinks / formatDocument / DoScore / DoSubject / SubjectItemName)全 HTTP 200,每句官方引用逐字核對無誤、簽章與 code 全正確。save/send 需求確認為官方明載(非作者推論)。1 nit 已修:DoScore「sorted collection」措辭貼回官方。

## 查證 checklist

- [x] map 缺口（Newsletter 無 Java 旗）、不重疊
- [x] 官方逐字（web-fetch agent 9 URL 全 200）
- [x] formatDocument vs formatMsgWithDoclinks 二分、index 從 1、save/send 必要、default view 坑
- [x] DoScore 需排序 collection、DoSubject 需 SubjectItemName、設定順序、對 formatDocument 無效
- [x] 矛盾檢查:空集合不斷言、SubjectItemName 無預設
- [x] coversClass: Newsletter + apiLang java（map-lang-report）
- [x] inline-link diversity（每語言 4 URL）
- [x] astro sync schema

## 標題候選

- [汰除] 純功能：`Java 的 Newsletter:產生電子報` — 目錄。
- [汰除] 問題先行：`Java 怎麼用程式產生摘要信?` — 點題但沒點出兩個方法的岔路。
- [選定] 二分 hook：`Java 的 Newsletter:formatDocument 給你一份、formatMsgWithDoclinks 給你一串 doclink`
  — 直接點出這個類別的核心二分,好搜(讀者搜 formatMsgWithDoclinks),不過度承諾。
  en 鏡像：`Newsletter in Java: formatDocument Renders One, formatMsgWithDoclinks Builds a Digest of Doclinks`

## 異動日誌

- 2026-12-01 建檔 / web-fetch agent 研究官方 Java reference / 寫雙語草稿 / 進 _pending
- 2026-12-01 補跑獨立 fact-check(general-purpose subagent,重抓 7 官方頁)→ PASS,1 nit 已修(DoScore sorted 措辭)
