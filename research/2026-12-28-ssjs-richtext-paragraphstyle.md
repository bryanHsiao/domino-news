---
slug: ssjs-richtext-paragraphstyle
title: "SSJS 給 rich text 設段落和 tab：文件上的 (int) 是 Java 寫法，getTabs 回的是 Java Vector"
lang: zh-TW · en
pubDate: 2026-12-28T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（12/25–1/4 排程，第 4 篇）
author_model: Opus 5.5
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 19 個官方頁）
review_result: ISSUES → 已修（0 BLOCKER / 3 minor / 3 nit，全部採納）
created: 2026-12-24
updated: 2026-12-24
---

# Research trail — ssjs-richtext-paragraphstyle (2026-12-28)

**Topic**: RichTextParagraphStyle + RichTextTab 的 SSJS 版。點亮 `/map/` 兩個節點的 SSJS 旗。Java 版（12/27）主軸是
「LS 寫法在 Java 編譯不過」；SSJS 這篇正好相反：SSJS setTab 頁 Usage 段的「(int)(RULER_ONE_INCH * 0.75)」是 Java 轉型語法，
JavaScript 沒有。另一個 SSJS 專屬點：getTabs 語法標 any、回傳值說明是 java.util.Vector。

## 研究來源

- **NotebookLM**：SSJS notebook `https://notebooklm.google.com/notebook/0c88f101-7fb7-4ce2-b35e-37a87d3547ec` ｜
  有無回答：⚠️ **未使用**——同日（2026-12-24）已確認 chat 汙染，清除需使用者同意。改走官方頁。
- **官方頁**（curl 抓取，全部確認 title 非「HCL Software 404 Page」）：
  - r_domino_RichTextParagraphStyle.html — 「Represents rich text paragraph attributes.」；屬性 Alignment / FirstLineLeftMargin / InterLineSpacing /
    LeftMargin / Pagination / RightMargin / SpacingAbove / SpacingBelow（Read-Write）、Tabs（Read-only）；方法 clearAllTabs / setTab / setTabs
  - r_domino_RichTextParagraphStyle_LeftMargin.html / _FirstLineLeftMargin.html — getXxx() : int / setXxx(value:int)；
    「For example, RULER_ONE_CENTIMETER * 2 for two centimeters or RULER_ONE_INCH * 0.75 for three-quarters of an inch.」（無 (int)）
  - r_domino_RichTextParagraphStyle_setTab.html — setTab(position:int, type:int)；參數說明「… RULER_ONE_INCH * 0.75 …」（無 (int)）；
    Usage 段「… or (int)(RULER_ONE_INCH * 0.75) for three-quarters of an inch. The actual int value is in "twips," …」（有 (int)，Java 語法）
  - r_domino_RichTextParagraphStyle_setTabs.html — setTabs(count:int, startpos:int, interval:int[, type:int])
  - r_domino_RichTextParagraphStyle_Tabs.html — 「Read-only. Tabs in a rich text paragraph style.」；Syntax「getTabs() : any」；
    Return value「java.util.Vector | A vector of RichTextTab elements representing the tabs in the rich text paragraph style.」
  - r_domino_RichTextParagraphStyle_clearAllTabs.html — clearAllTabs() : void
  - r_domino_RichTextParagraphStyle_Alignment / InterLineSpacing / SpacingAbove / Pagination.html — 常數名稱同 Java，前綴 RichTextParagraphStyle.
  - r_domino_RichTextTab.html — 「Represents a tab in a rich text paragraph style.」；Position（Read-only）、Type（Read-only）、clear
  - r_domino_RichTextTab_Position.html / _Type.html / _clear.html — getPosition() : int、getType() : int、clear() : void
  - r_domino_RichTextItem_addTab.html — addTab() / addTab(count:int)
  - r_domino_RichTextItem_appendParagraphStyle.html — 「Text following the paragraph style is rendered using the attributes of that paragraph style.」
  - r_domino_RichTextItem_addNewLine.html — newparagraph「If true (default), forces the new line to be a paragraph separator.」
  - r_domino_Session_createRichTextParagraphStyle.html — createRichTextParagraphStyle() : NotesRichTextParagraphStyle（12/27 審查者猜的 URL 404，但此路徑存在）
- **矛盾檢查**：
  - setTab 頁同頁兩種寫法（參數說明無 (int)、Usage 有 (int)）→ 照實並列；「(int) 是從 Java 版搬來」以「看起來是」表述（Java setTab 頁 Usage 同句）。
  - 非整數傳進 int 參數的行為官方未寫 → 文中明說不知道，建議自己 Math.round；不宣稱截斷／四捨五入／報錯任一種。
  - Vector 是否能用 .length / [i]：官方未寫 → 只說「照型別用 size()/elementAt() 不用猜」，不宣稱一定失敗。
  - LotusScript「Tabs 是陣列」：依站上 07/01 LS 文（已審）。

## 獨立審查 (review)

VERDICT：ISSUES（0 BLOCKER）→ 全部修正後 ship

- minor 1：TL;DR「屬性全部是 int」把唯讀的 Tabs（Vector）也算進去 → 改為「可寫的屬性都是 int；Tabs 唯讀」。
- minor 2：開場把「SSJS 文件不少內容從 Java 搬來」寫成通則、且「結果不是你要的整數」暗示了未查證的執行結果 → 改為只講 setTab 那一句、「才發現 JavaScript 沒有這種寫法」。
- minor 3：setTabs 頁 Usage 段也有 (int) → 補上。
- nit 4：「整段縮排」依賴新樣式預設邊界（官方未寫）→ 改「讓整段左邊界一致」。
- nit 5：SSJS addTab 頁語法欄誤植為 `addTax(count:int)` → 採納，文中順帶提醒。
- nit 6：「沒有建立方法」非 SSJS 頁原話 → 改「SSJS 沒有建立它的方法」。
- 審查者確認：招牌坑兩段引述逐字且位置描述正確；兩處「官方沒寫」措辭恰當；SSJS 型別註記、數值（850.5→851）、常數前綴正確；zh/en 一致；站內連結皆存在。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 汙染，改官方頁）
- [x] 交叉驗證無矛盾（官方自身不一致已照實寫）
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 4 條、4 個不重複 URL、各 25%）
- [x] build 通過（暫放 posts/ 建置 exit 0）
- [x] humanizer-zh-tw（作者依規則自審）
- [x] 獨立審查（pipeline 第 6 步；VERDICT 見上）

## 標題候選

- [汰除] 並列：`SSJS 的 NotesRichTextParagraphStyle 與 NotesRichTextTab` — 只是類別名
- [汰除] 問題先行：`SSJS 照抄官方的 (int)(RULER_ONE_INCH * 0.75) 會怎樣？` — 只講一半
- [汰除] 對照：`Java 文件有 LotusScript 寫法、SSJS 文件有 Java 寫法` — 有趣但看不出內容
- [選定] 做法先行：`SSJS 給 rich text 設段落和 tab：文件上的 (int) 是 Java 寫法，getTabs 回的是 Java Vector`
  en 鏡像：`Paragraph styles and tabs in SSJS rich text: the (int) in the docs is Java, and getTabs returns a Java Vector`

## 異動日誌

- 2026-12-24 建檔 / 研究（NotebookLM 汙染 → 官方 SSJS 頁 19 頁）/ 雙語稿 / 自審 / 標題 —— 本 session
- 2026-12-24 獨立審查 ISSUES（0 BLOCKER）→ 6 項全修；status staged —— 本 session
