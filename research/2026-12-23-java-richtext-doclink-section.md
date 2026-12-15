---
slug: java-richtext-doclink-section
title: "Java 做 rich text 的 doclink 與 section:appendDocLink 單一多型參數、beginSection/endSection 包夾"
lang: zh-TW · en
pubDate: 2026-12-23T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（12/15–22 技術文排程，第 8 篇／收尾）
author_model: Opus 4.8
review_model: general-purpose 獨立 fact-check subagent（Opus 4.8，WebFetch-only，重抓官方 Java reference）
review_result: "VERDICT PASS：appendDocLink linkTo 三型 / 預設 view 前提 / remove vs removeLinkage / getter 大小寫 / 「cannot create a section containing existing rich text」/ BarColor 唯讀卻有 setBarColor 的文件不一致（兩半都在 Java 頁）/ new with 6.5 全 verbatim;三種 doclink「kind」未過度宣稱已確認"
created: 2026-12-22
updated: 2026-12-22
---

# Research trail — java-richtext-doclink-section (2026-12-23)

**Topic**: RichTextDoclink + RichTextSection 的 **Java 版**(12/15–22 系列收尾)。點亮 `/map/`
的 NotesRichTextDocLink + NotesRichTextSection(Java 旗)。脊椎:兩種結構區塊建立方式不對稱——
doclink 用 `appendDocLink`(第一參數 linkTo 同吃 Database/View/Document)、section 用
`beginSection`/`endSection` 包夾(不能包既有內容);讀取都走 navigator + cast。

## 研究來源

- **WebFetch**（Java /basic/ _JAVA 頁 + LS 方法頁,全驗非 404）:
  H_NOTESRICHTEXTDOCLINK_CLASS_JAVA.html、H_NOTESRICHTEXTSECTION_CLASS_JAVA.html、
  H_NOTESRICHTEXTITEM_CLASS_JAVA.html、H_APPENDDOCLINK_METHOD.html(LS,linkTo/預設 view 語意)、
  H_BEGINSECTION_METHOD_RTITEM.html(LS,beginSection 參數 +「cannot create…existing rich text」)。
  關鍵 verbatim:「The database, view, or document to which you want to link.」、「For this method
  to work you must set a default view in the database.」、removeLinkage「...while keeping hotspot
  text and formatting.」、getter 大小寫 getDocUnID/getViewUnID/getDBReplicaID(Java 頁)、
  「You cannot create a section containing existing rich text.」、beginSection 參數
  title/titleStyle/barColor/expand(預設 False=收合)、RichTextSection 頁 BarColor/TitleStyle
  標 Read-only **且** 方法清單有 setBarColor/setTitleStyle(文件自身不一致,兩半皆在 Java 頁)、
  「This class is new with Release 6.5.」(doclink 與 section 兩頁皆有)。
- **矛盾/歸屬檢查**:三種 doclink「kind」(doc/view/db)——官方頁**沒有**整理成「三種」的說法,
  文章明標為「從屬性(哪個 UNID/replica id 有值)推出」。reviewer 對抗性確認未虛構官方三分法。

## 獨立審查 (review)

- reviewer 模型:general-purpose 獨立 fact-check subagent（Opus 4.8；WebFetch-only；重抓 5 頁,
  對抗性查核三種 kind 是否過度歸屬、cannot-wrap-existing、BarColor 唯讀卻可 set 的矛盾兩半都在頁上）
- VERDICT：PASS
- 抓到的問題:無 BLOCKER / minor。全 verbatim 確認(見上),含三個對抗性目標:
  (#2 三種 kind)文章 hedge 準確、未虛構;(#5 cannot-wrap-existing)LS BeginSection 頁 verbatim;
  (#6 BarColor 唯讀卻有 setBarColor)兩半都在 RichTextSection Java 頁、矛盾屬實。
- [nit×3,不需改] remove()「連文字一起移除」為推論(非引句、文章未加引號);beginSection 參數型別名
  Java 化(RichTextStyle/ColorObject,LS 頁原文是 NotesRichTextStyle/NotesColorObject,Java 文
  合宜);RTELEM_TYPE_DOCLINK 本次未在所連頁逐字驗(RTELEM_TYPE_SECTION 已 verbatim、平行模式一致)。

## 查證 checklist

- [x] WebFetch 官方 Java + LS 頁（全非 404）
- [x] 交叉驗證(三種 kind 未過度歸屬;BarColor 矛盾兩半都在頁上)
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 3 條、3 不重複 URL、各 33%；收尾補 RichTextSection class 連結達標）
- [x] build 通過（temp 複製進 posts/ 驗 coversClass 陣列 + apiLang,再移回）
- [x] humanizer-zh-tw（破折號正常；無 AI 詞彙群聚）
- [x] 獨立審查（pipeline 第 6 步；VERDICT PASS）

## 標題候選

- [汰除] 並列:`Java 的 RichTextDoclink 與 RichTextSection` — 沒點建立方式的不對稱
- [選定] 建立方式對比:`Java 做 rich text 的 doclink 與 section:一個用 appendDocLink 單一參數建、一個用 beginSection/endSection 包夾`
  — 把兩種結構區塊建立方式的不對稱(單一多型參數 vs 包夾)寫進標題。
  en:`Doclinks and sections in rich text from Java: one is built with appendDocLink's single parameter, the other wrapped by beginSection/endSection`

## 異動日誌

- 2026-12-22 建檔 / 研究(3 個 Java 頁 + 2 個 LS 方法頁)/ 雙語稿 / humanizer / 標題 /
  獨立審查(Opus 4.8 WebFetch-only,PASS)/ 進 _pending —— 本 session（12/15–22 系列收尾）
- 2026-12-15 發布日順延一天(使用者要求,12/16 改發遊戲文與 HashPassword 文)
