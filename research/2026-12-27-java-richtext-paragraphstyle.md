---
slug: java-richtext-paragraphstyle
title: "Java 給 rich text 設段落和 tab 停點：0.75 英吋要先轉 int，addTab 插的是字元不是停點"
lang: zh-TW · en
pubDate: 2026-12-27T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（12/25–1/4 排程，第 3 篇）
author_model: Opus 5.5
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 25 個官方頁，含 LS LeftMargin 頁）
review_result: ISSUES → 已修（0 BLOCKER / 3 minor / 2 nit，全部採納）
created: 2026-12-24
updated: 2026-12-24
---

# Research trail — java-richtext-paragraphstyle (2026-12-27)

**Topic**: RichTextParagraphStyle + RichTextTab 的 Java 版。點亮 `/map/` 兩個節點的 Java 旗。LS 版（07/01）已講概念
（先套 style、twips、tab 由 style 唯讀生出、ColorObject）；Java 這篇的主軸是兩個 Java 才有的坑：
(1) 邊界屬性頁照抄 LS 的「RULER_ONE_INCH * 0.75」在 Java 編譯不過（double→int），同套文件的 setTab 頁與 Java 範例有 (int)；
(2) 停點（style 上）vs tab 字元（RichTextItem.addTab）。

## 研究來源

- **NotebookLM**：Java notebook `https://notebooklm.google.com/notebook/99039350-51ae-4d0c-b79b-8d922e29697b` ｜
  有無回答：⚠️ **未使用**——同日（2026-12-24）已確認此 notebook chat 汙染（問 RichTextTable 答 RichTextItem），清除需使用者同意。改走官方頁。
- **官方頁**（curl 抓取，全部確認 title 非「HCL Software 404 Page」）：
  - H_NOTESRICHTEXTPARAGRAPHSTYLE_CLASS_JAVA.html — 「Represents rich text paragraph attributes.」；屬性 Alignment / FirstLineLeftMargin /
    InterLineSpacing / LeftMargin / Pagination / RightMargin / SpacingAbove / SpacingBelow（皆 get/set）、Tabs（getTabs）；方法 clearAllTabs / recycle / setTab / setTabs；
    「To create a new RichTextParagraphStyle object, use createRichTextParagraphStyle in Session. Use a RichTextParagraphStyle object with appendParagraphStyle of RichTextItem.
    Text that follows a rich text paragraph style assumes the attributes of the rich text paragraph style.」
  - H_NOTESRICHTEXTTAB_CLASS_JAVA.html — 「Represents a tab in a rich text paragraph style.」；Position（getPosition）、Type（getType）；方法 clear / recycle；
    「To create a RichTextTab object, use getTabs in RichTextParagraphStyle. To set tabs, use setTab and setTabs in RichTextParagraphStyle. To clear tabs, use clear in
    RichTextTab and clearAllTabs in RichTextParagraphStyle. … To insert tabs in rich text, use addTab in RichTextItem.」
  - H_LEFTMARGIN_PROPERTY_JAVA.html（及 FIRSTLINELEFTMARGIN、RIGHTMARGIN 同文）— Read-Write、int；「Left margin of each line except the first in each paragraph.」；
    「For example, RULER_ONE_CENTIMETER * 2 for two centimeters or RULER_ONE_INCH * 0.75 for three-quarters of an inch.」（無 (int)）
  - H_SETTAB_METHOD_JAVA.html — setTab(int position, int type)；「… or (int)(RULER_ONE_INCH * 0.75) for three-quarters of an inch.」（有 (int)）；
    type：RichTextParagraphStyle.TAB_CENTER / TAB_DECIMAL / TAB_LEFT / TAB_RIGHT
  - H_SETTABS_METHOD_JAVA.html — setTabs(count, startpos, interval[, type])；「Sets tabs at even intervals」
  - H_TABS_PROPERTY_JAVA.html — Read-only；java.util.Vector, elements RichTextTab
  - H_POSITION_PROPERTY_TAB_JAVA.html / H_TYPE_PROPERTY_TAB_JAVA.html — 皆 Read-only；Type 合法值為 RichTextParagraphStyle.TAB_*
  - H_CLEAR_METHOD_TAB_JAVA.html — 「Clears a tab.」；H_CLEARALLTABS_METHOD_JAVA.html — 「Clears all tabs in a rich text paragraph style.」
  - H_ALIGNMENT_PROPERTY_RTPS_JAVA.html — ALIGN_CENTER / FULL / LEFT / NOWRAP / RIGHT
  - H_SPACINGABOVE / SPACINGBELOW / INTERLINESPACING_PROPERTY_JAVA.html — SPACING_DOUBLE / ONE_POINT_50 / SINGLE
  - H_PAGINATION_PROPERTY_JAVA.html — PAGINATE_BEFORE / DEFAULT / KEEP_TOGETHER / KEEP_WITH_NEXT
  - H_APPENDPARAGRAPHSTYLE_METHOD_JAVA.html — 「Text following the paragraph style is rendered using the attributes of that paragraph style.」
  - H_ADDTAB_METHOD_JAVA.html — 「Appends one or more tabs to a rich text item.」addTab() / addTab(int count)
  - H_ADDNEWLINE_METHOD_JAVA.html — newparagraph「If true (default), forces the new line to be a paragraph separator.」
  - H_CREATERICHTEXTPARAGRAPHSTYLE_METHOD_JAVA.html — Session.createRichTextParagraphStyle()
  - H_EXAMPLES_NOTESRICHTEXTPARAGRAPHSTYLE_CLASS_JAVA.html — `r.setFirstLineLeftMargin((int)(RichTextParagraphStyle.RULER_ONE_INCH * 1.5))`；兩個 style 交替使用
  - H_EXAMPLES_NOTESRICHTEXTTAB_CLASS_JAVA.html — clearAllTabs 後 setTabs；用 Enumeration 走 getTabs() 複製到 b2；`(RichTextTab)b2.getTabs().lastElement()` 再 clear()
  - SSJS r_domino_RichTextParagraphStyle_LeftMargin.html — getLeftMargin() : int / setLeftMargin(value:int)（佐證「SSJS getter/setter 命名同 Java」）
- **矛盾檢查**：
  - 邊界屬性頁（無 (int)）vs setTab 頁與 Java 範例（有 (int)）→ 同套 Java 文件內不一致；文中照實並列兩段原文。javac 錯誤訊息屬 Java 語言行為，非 Domino 主張。
  - 「新 style 一開始有沒有停點」官方沒寫 → 文中只說「照官方範例先 clearAllTabs 就不用管」，不宣稱有或沒有。
  - TAB_DECIMAL 等的對齊行為官方 Java 頁只列名稱 → 文中不解釋行為。
  - LS 可直接 `RULER_ONE_INCH * 0.75`：LS 篇（07/01）已寫此用法；文中僅作對照。

## 獨立審查 (review)

VERDICT：ISSUES（0 BLOCKER）→ 全部修正後 ship

- minor 1：「setTab 頁寫法是對的」講過頭——setTab／setTabs 頁的參數說明仍是沒轉型的版本，只有 Usage 段有 (int) → 改為「Usage 段才寫對」。
- minor 2：「官方範例交替使用兩個樣式」不精確（兩個範例都是依序各套一次），且連錯頁 → 改連 ParagraphStyle 範例頁、改為「依序」；RichTextTab 範例頁改連在複製停點那段。sources 補 ParagraphStyle 範例頁（inline 6 URL 各 2 次）。
- minor 3：複製停點片段用 Enumeration 未交代 import → 片段加註、正文補一句。
- nit 4：「官方範例都先 clearAllTabs」範圍過大（只有 RichTextTab 範例）→ 改正。
- nit 5：description「照抄 LotusScript」為推論 → 改「沿用 LotusScript 頁同一句」。審查者確認 LS LeftMargin 頁（H_LEFTMARGIN_PROPERTY_4793，型別 Long）同句、LS 賦值自動轉型成立。
- 審查者確認：Java setter 參數皆 int、招牌坑成立；其餘引述逐字；完整範例可編譯；zh/en 一致；站內連結皆存在（含 _pending 的 12/25）。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 汙染，改官方頁）
- [x] 交叉驗證無矛盾（官方自身不一致已照實寫）
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 6 條、6 個不重複 URL、各約 17%）
- [x] build 通過（暫放 posts/ 建置 exit 0）
- [x] humanizer-zh-tw（作者依規則自審）
- [x] 獨立審查（pipeline 第 6 步；VERDICT 見上）

## 標題候選

- [汰除] 並列：`Java 的 RichTextParagraphStyle 與 RichTextTab` — 只是類別名
- [汰除] 問題先行：`Java 照抄官方寫法 RULER_ONE_INCH * 0.75 為什麼編譯不過？` — 只講一半
- [汰除] 概念 hook：`tab 停點和 tab 字元是兩回事` — 抽象
- [選定] 做法先行：`Java 給 rich text 設段落和 tab 停點：0.75 英吋要先轉 int，addTab 插的是字元不是停點`
  — 兩個 Java 這端最常卡的點都在標題，內文確實示範。
  en 鏡像：`Paragraph styles and tab stops in Java rich text: cast 0.75 inch to int, and addTab inserts a character, not a stop`

## 異動日誌

- 2026-12-24 建檔 / 研究（NotebookLM 汙染 → 官方 Java 頁 23 頁 + SSJS 2 頁）/ 雙語稿 / 自審 / 標題 —— 本 session
- 2026-12-24 獨立審查 ISSUES（0 BLOCKER）→ 5 項全修；status staged —— 本 session
