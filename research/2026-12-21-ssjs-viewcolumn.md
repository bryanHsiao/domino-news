---
slug: ssjs-viewcolumn
title: "SSJS 盤一支 view 的欄位設計:IsField 先分流,欄位欄的 Formula 是空字串、公式欄的 ItemName 是 $1/$2"
lang: zh-TW · en
pubDate: 2026-12-21T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（12/15–22 技術文排程，第 6 篇）
author_model: Opus 4.8
review_model: general-purpose 獨立 fact-check subagent（Opus 4.8，WebFetch-only，重抓官方 JS reference）
review_result: "VERDICT PASS：三態讀法整表 verbatim 對上（IsField/ItemName/Formula），@Created 為官方自身範例、@Trim(Subject) 例為 IsField 頁原文;未對 setFormula 持久化過度宣稱"
created: 2026-12-20
updated: 2026-12-20
---

# Research trail — ssjs-viewcolumn (2026-12-21)

**Topic**: NotesViewColumn 在 SSJS 這端讀 view 的欄位設計(盤點情境)。點亮 `/map/` 的
NotesViewColumn(SSJS 旗)。招牌坑:`getColumns()` 回 `java.util.Vector`、左到右;判斷欄位
類型要先看 `isField()`——欄位欄 `Formula` 回空字串、公式/簡函欄 `ItemName` 是 `$1`/`$2`;
`@Trim(Subject)` 算公式不算欄位(IsField 頁原文例)。

## 研究來源

- **WebFetch**（JS /reference/ 頁,全驗非 404）:r_domino_ViewColumn.html、
  r_domino_View_Columns.html、r_domino_ViewColumn_IsField.html、
  r_domino_ViewColumn_ItemName.html、r_domino_ViewColumn_Formula.html。
  關鍵 verbatim:「Each vector element is of type NotesViewColumn.」+「...from left to right.」、
  「If the column is based on a field, this property returns an empty string.」(Formula)、
  「a dollar sign followed by a digit or digits -- $1, $2, and so on」+「The view designer can
  change the programmatic name.」(ItemName)、「Subject is a field but @Trim(Subject) is a
  formula.」(IsField)、「if the column is the simple function Creation Date, this property
  returns @Created.」(Formula 的官方自身範例)。
- **矛盾/歸屬檢查**:ItemName 的 `$1` 修正了我原本「欄位欄 ItemName 空」的誤記——欄位欄
  ItemName 是欄位名,公式/簡函欄才是 `$N`。文章三態表以此為準,無矛盾。

## 獨立審查 (review)

- reviewer 模型:general-purpose 獨立 fact-check subagent（Opus 4.8；WebFetch-only；重抓 5 頁,
  對抗性查核 Formula 空字串、ItemName $N、三態表每格、@Created 官方範例、setFormula 持久化
  有無過度宣稱）
- VERDICT：PASS
- 抓到的問題:無 BLOCKER / minor。全確認:getColumns Vector 左到右 ✓、欄位欄 Formula 空字串
  verbatim ✓、公式欄 ItemName $N + designer 可改 verbatim ✓、IsField「@Trim(Subject) is a
  formula」verbatim ✓、三態表每格對上(含 @Created 為官方自身範例)✓、文章明示「寫回 view
  design 是否持久化,官方頁沒寫、本文不涵蓋」未過度宣稱 ✓。
- [nit] Position 1-based 與次要屬性讀寫狀態未獨立 fetch(非 load-bearing)。

## 查證 checklist

- [x] WebFetch 官方 JS 頁（全非 404）
- [x] 交叉驗證(ItemName $N 修正原誤記;無矛盾)
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 3 條、3 不重複 URL、各 33%）
- [x] build 通過（temp 複製進 posts/ 驗，再移回）
- [x] humanizer-zh-tw（破折號正常；無 AI 詞彙群聚）
- [x] 獨立審查（pipeline 第 6 步；VERDICT PASS）

## 標題候選

- [汰除] 泛稱:`SSJS 讀 view 欄位:NotesViewColumn` — 沒點三態坑
- [選定] 三態分流:`SSJS 盤一支 view 的欄位設計:IsField 先分流,欄位欄 Formula 是空字串、公式欄 ItemName 是 $1/$2`
  — 把讀 view 欄位最容易誤判的三態直接寫進標題。
  en:`Auditing a view's column design in SSJS: branch on IsField first — a field column's Formula is empty, a formula column's ItemName is $1/$2`

## 異動日誌

- 2026-12-20 建檔 / 研究(JS reference 5 頁)/ 雙語稿 / humanizer / 標題 /
  獨立審查(Opus 4.8 WebFetch-only,PASS)/ 進 _pending —— 本 session
- 2026-12-15 發布日順延一天(使用者要求,12/16 改發遊戲文與 HashPassword 文)
