---
slug: java-richtext-table
title: "Java 往 rich text 表格填字：儲存格先列後欄排，用 beginInsert 一格一格寫"
lang: zh-TW · en
pubDate: 2026-12-25T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（12/25–1/4 排程，第 1 篇）
author_model: Opus 5.5
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 18 個官方頁）
review_result: ISSUES → 已修（0 BLOCKER / 3 minor / 5 nit，全部採納；第 9 項屬 12/20 SSJS 文，另記）
created: 2026-12-24
updated: 2026-12-24
---

# Research trail — java-richtext-table (2026-12-25)

**Topic**: RichTextTable 的 Java 版。點亮 `/map/` 的 NotesRichTextTable（Java 旗）。SSJS 版（12/20）講建表與「欄數固定」，
並明說填儲存格不在範圍內；Java 官方範例剛好完整示範填字與讀字，所以這篇的脊椎是「表格本身不能寫字，
要靠 navigator 走 RTELEM_TYPE_TABLECELL + beginInsert/endInsert」。

## 研究來源

- **NotebookLM**：Java notebook `https://notebooklm.google.com/notebook/99039350-51ae-4d0c-b79b-8d922e29697b` ｜
  問句：RichTextTable 的用途、appendTable 參數、navigator 取表格與儲存格、全部屬性／方法、版本、坑、完整 Java 範例 ｜
  有無回答：⚠️ **chat 汙染**（問 RichTextTable，答案整篇是 RichTextItem + EmbeddedObject 範例）→ 改走官方頁。
  同日 SSJS notebook 也汙染（問 NotesOutline 答 RichTextNavigator／Range）。兩本都需使用者同意才清除。
- **官方頁**（curl 抓取，全部確認 title 非「HCL Software 404 Page」）：
  - H_NOTESRICHTEXTTABLE_CLASS_JAVA.html — 「To create a new RichTextTable object, use the appendTable method in RichTextItem.」
    「To access the cells in a table, use the RichTextNavigator methods in conjunction with the type RTELEM_TYPE_TABLECELL.」
    「The order of cells in a table is by row, then column.」「You cannot determine the contents of a cell (text paragraphs,
    text runs, doclinks, and so on) unless you know the exact structure of the rich text item.」「This class is new with Release 6.5.」
  - H_APPENDTABLE_METHOD_RTITEM_JAVA.html — 三種多載；「A default is taken if the signature does not include the parameter or
    the parameter is specified as null.」labels「The number of elements must equal the number of rows. Specifying this parameter
    appends a tabbed table.」leftmargin 常數 RULER_ONE_CENTIMETER／RULER_ONE_INCH (default)；rtpstyles 固定欄寬；
    edit mode 畫面不更新「There is no method to cause this update to occur.」
  - H_EXAMPLES_NOTESRICHTEXTTABLE_CLASS_JAVA.html — 範例 1：findFirstElement(TABLECELL) → 雙層迴圈 beginInsert(rtnav)/appendText/
    endInsert/findNextElement()；範例 2：range setBegin/setEnd(nav) 框表格 → rtrange.getNavigator() → 逐格 getTextParagraph()。
    範例也印 getColor().getNotesColor()／getAlternateColor().getNotesColor()。
  - H_BEGININSERT_METHOD_RTITEM_JAVA.html — 參數 Base element 可為 RichTextNavigator（「the element at the current position of the navigator」）。
  - H_ENDINSERT_METHOD_RTITEM_JAVA.html — 「Must be paired with beginInsert.」
  - H_GETFIRSTELEMENT_METHOD_RTNAV_JAVA.html — 「An exception occurs occurs if you try to get an element of type RTELEM_TYPE_TABLECELL,
    RTELEM_TYPE_TEXTPARAGRAPH, or RTELEM_TYPE_TEXTRUN. Access these elements through RichTextRange.」（原文 occurs 重複）；回 Base 要 cast。
  - H_FINDNTHELEMENT_METHOD_RTNAV_JAVA.html — occurrence「The position of the element within elements of the same type in the rich text item」；找不到回 false、位置不動。
  - H_FINDNEXTELEMENT_METHOD_RTNAV_JAVA.html — 無參數「Defaults to the type last specified by a find method.」
  - H_NAVIGATOR_PROPERTY_RTRANGE_JAVA.html — 「A rich text navigator confined to the range.」
  - H_COLOR_PROPERTY_RTTABLE_JAVA.html／H_ALTERNATECOLOR_PROPERTY_RTTABLE_JAVA.html — 皆「Read-only」、型別 ColorObject。
  - H_SETCOLOR_METHOD_RTTABLE_JAVA.html — 「The default alternate color for new tables is RichTextStyle.COLOR_LIGHT_GRAY.」
  - H_SETALTERNATECOLOR_METHOD_RTTABLE_JAVA.html — 「The default alternate color for new tables is RichTextStyle.COLOR_GRAY.」
  - H_SETCOLOR_METHOD_RTTABLE.html／H_SETALTERNATECOLOR_METHOD_RTTABLE.html（LS）— 同樣的不一致（COLOR_LIGHT_GRAY (15)／COLOR_GRAY (14)）。
  - H_STYLE_PROPERTY_RTTABLE_JAVA.html — 9 個 TABLESTYLE_* 常數與說明；「The default style for new tables is TABLESTYLE_NONE.」
  - H_ADDROW／H_REMOVEROW／H_ROWLABELS／H_RIGHTTOLEFT／H_COLUMNCOUNT／H_ROWCOUNT／H_REMOVE（_RTTABLE_JAVA）— 已讀，文中只簡帶。
- **矛盾檢查**：
  - 預設顏色：setColor 頁與 setAlternateColor 頁都說「default alternate color」卻給不同值，Java 與 LS 頁皆然 → 文中照實呈現，
    「setColor 那句應指主色」明標為推論，並建議讀回確認。
  - 寫入第二張表：官方只示範「range 的 navigator 用來讀」，沒示範把它傳給 beginInsert → 文中不宣稱可行，改建議主 navigator +
    findNthElement 計數（依 findNthElement「in the rich text item」推得，標為作者做法）。
  - 「第 r 列第 c 欄 = (r-1)*欄數+c」由「by row, then column」推得；合併儲存格的情況官方未提，文中不涉及。

## 獨立審查 (review)

VERDICT：ISSUES（0 BLOCKER）→ 全部修正後 ship

- minor 1：「(r-1)*欄數+c」「第二張表第一格是第 7 個 TABLECELL」寫成事實 → 改為「依官方順序推算／照說明推」，並註明合併儲存格與跨表皆無官方範例。
- minor 2：寫入第二張表時偏好「主 navigator + 計數」的理由不成立（兩種做法官方都沒示範）→ 改為並列兩法、建議先在測試文件驗證。
- minor 3：endInsert 不配對的後果官方沒寫 → 改為「插入位置不會還原……應該還會寫在原來那一格」。
- nit 4：「欄數不能改」補註為推論（ColumnCount 唯讀 + 無加欄方法）。
- nit 5：預設色推論補上 Color 屬性頁「The primary table color」為依據。
- nit 6：LEFTTOP／RIGHTTOP 是「那一欄加上第一列」，非二選一 → 改正。
- nit 7：第二段程式片段補 recycle 註解。
- nit 8：zh「重複了兩次」→「連寫了兩次」。
- nit 9（跨文章）：12/20 ssjs-richtext-table 第 125 行說填 cell 是「用 range 寫」，與官方 Java 範例的 beginInsert + appendText 不符 → 本文不動，另行回報使用者。
- 審查者確認：全部官方引述逐字相符、Java 程式可編譯、zh/en 一致、站內連結皆存在、18 個 URL 皆非 404。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 汙染，改官方頁）
- [x] 交叉驗證無矛盾（官方自身兩處不一致已照實寫並標推論）
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 3 條、3 個不重複 URL、各 33%）
- [x] build 通過（暫放 posts/ 建置 exit 0；map-lang-report 對到 NotesRichTextTable）
- [x] humanizer-zh-tw（作者依規則自審：無宣傳語、無硬湊三點、破折號未使用）
- [x] 獨立審查（pipeline 第 6 步；VERDICT 見上）

## 標題候選

- [汰除] 並列：`Java 的 RichTextTable：appendTable、addRow 與顏色` — 只是清單，沒點出「表格本身不能寫字」這個最常卡住的地方
- [汰除] 問題先行：`Java 建好 rich text 表格後，字要怎麼填進去？` — 清楚但沒資訊量，看不出做法
- [汰除] 概念 hook：`RichTextTable 只管格子，不管字` — 好記但太抽象，搜尋不到
- [選定] 做法先行：`Java 往 rich text 表格填字：儲存格先列後欄排，用 beginInsert 一格一格寫`
  — 標題直接給出兩個關鍵事實（儲存格順序、beginInsert），內文也確實完整示範，不過度承諾。
  en 鏡像：`Filling a rich text table from Java: cells run row by row, and beginInsert writes them one at a time`

## 異動日誌

- 2026-12-24 建檔 / 研究（NotebookLM 汙染 → 官方 Java 頁 20 頁 + LS 頁 2 頁）/ 雙語稿 / 自審 / 標題 —— 本 session
- 2026-12-24 獨立審查 ISSUES（0 BLOCKER）→ 8 項全修；status staged —— 本 session
