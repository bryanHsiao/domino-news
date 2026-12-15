---
slug: ssjs-richtext-table
title: "SSJS 建 rich text 表格:沒有建構子,用 appendTable;欄數建立時固定"
lang: zh-TW · en
pubDate: 2026-12-20T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（12/15–22 技術文排程，第 5 篇）
author_model: Opus 4.8
review_model: general-purpose 獨立 fact-check subagent（Opus 4.8，WebFetch-only，重抓官方 JS reference）
review_result: "VERDICT ISSUES（已修）：TABLESTYLE 整數值 0/8/5/4 本身正確、但不在所引 JS Style 頁 verbatim（出自 LS 常數清單），已拿掉「(0–8)」暗示 JS 頁有列值的框架、正文改標數字來源;創建引句/addRow targetrow/appendTable 多載/固定欄數推論 全確認"
created: 2026-12-19
updated: 2026-12-19
---

# Research trail — ssjs-richtext-table (2026-12-20)

**Topic**: RichTextTable 在 SSJS 這端建立 / 讀取。點亮 `/map/` 的 NotesRichTextTable(SSJS 旗)。
招牌坑:沒有建構子(用 `appendTable(rows,columns)` 或 navigator RTELEM_TYPE_TABLE 取)、
ColumnCount / RowCount 唯讀、**欄數在建立時固定**(無 addColumn,文章明標為推論)、addRow 的
targetrow 1=第一列 / 0=第一列之前、顏色走 ColorObject、labels 參數 → 分頁式(tabbed)表格。

## 研究來源

- **WebFetch**（JS /reference/ 頁 + LS class 頁,全驗非 404）:r_domino_RichTextTable.html、
  r_domino_RichTextTable_addRow.html、r_domino_RichTextItem_appendTable.html、
  r_domino_RichTextTable_Style.html、r_domino_RichTextTable_setColor.html、
  H_NOTESRICHTEXTTABLE_CLASS.html(LS,創建/存取引句)。
  關鍵事實:「To create a new NotesRichTextTable object, use the AppendTable method」+
  「use the NotesRichTextNavigator methods in conjunction with the type RTELEM_TYPE_TABLE」、
  ColumnCount/RowCount 唯讀、方法只有 addRow/removeRow/remove/setColor/setAlternateColor
  (**無 addColumn**)、addRow targetrow「1 is the first row and 0 means before the first row.
  Defaults to last row.」、appendTable 三多載 + labels「appends a tabbed table」、leftmargin
  預設 1440(一吋)。
- **矛盾/歸屬檢查**:TABLESTYLE 常數的整數值(NONE=0/ALTERNATINGCOLS=4/ALTERNATINGROWS=5/
  SOLID=8)**不在** JS Style 頁(該頁只列名稱 + 行為 + 「default…TABLESTYLE_NONE」verbatim);
  值本身是長期 Domino 列舉、正確,但出自 LS 常數清單。已修表述(見下)。

## 獨立審查 (review)

- reviewer 模型:general-purpose 獨立 fact-check subagent（Opus 4.8；WebFetch-only；重抓 6 頁,
  對抗性查核固定欄數推論、addRow targetrow 1 vs 0、TABLESTYLE 值）
- VERDICT：ISSUES（已修）
- 抓到的問題:
  1. [minor，已修] TABLESTYLE 整數值 0/8/5/4 正確但非所引 JS 頁 verbatim。已:TL;DR 拿掉
     「(0–8)」暗示 JS 頁有列範圍;正文保留常數名 + 行為(JS 頁 verbatim),把整數值明標為
     「出自 LotusScript 常數清單、JS 屬性頁只列名稱與行為」。
  - 全確認:創建/存取兩句 LS 頁 verbatim ✓、ColumnCount/RowCount 唯讀 ✓、無 addColumn →
    「欄數建立時固定」文章已明框為推論(非官方 verbatim)✓、addRow targetrow 1/0/預設末列
    verbatim ✓、appendTable 三多載 + tabbed table + leftmargin 1440 ✓、setColor 收
    NotesColorObject ✓。

## 查證 checklist

- [x] WebFetch 官方 JS + LS 頁（全非 404）
- [x] 交叉驗證(TABLESTYLE 值歸屬已修;固定欄數明框為推論)
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 3 條、3 不重複 URL、各 33%）
- [x] build 通過（temp 複製進 posts/ 驗，再移回）
- [x] humanizer-zh-tw（破折號正常；無 AI 詞彙群聚）
- [x] 獨立審查（pipeline 第 6 步；ISSUES→已修）

## 標題候選

- [汰除] 功能列舉:`SSJS 操作 rich text 表格:建立、加列、配色` — 平
- [選定] 兩個反直覺點:`SSJS 建 rich text 表格:沒有建構子、用 appendTable,而且欄數建立時就定死`
  — 點出「無建構子」與「欄數固定」兩個會踩的點。
  en:`Building a rich text table in SSJS: no constructor — use appendTable — and the column count is fixed at creation`

## 異動日誌

- 2026-12-19 建檔 / 研究(JS 6 頁 + LS class 頁)/ 雙語稿 / humanizer / 標題 /
  獨立審查(Opus 4.8 WebFetch-only,ISSUES→已修 TABLESTYLE 值歸屬)/ 進 _pending —— 本 session
- 2026-12-15 發布日順延一天(使用者要求,12/16 改發遊戲文與 HashPassword 文)
