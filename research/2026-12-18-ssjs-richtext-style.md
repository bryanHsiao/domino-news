---
slug: ssjs-richtext-style
title: "SSJS 給 rich text 上格式:setBold 吃常數不是 true,顏色是色盤不是 RGB"
lang: zh-TW · en
pubDate: 2026-12-18T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（12/15–22 技術文排程，第 3 篇）
author_model: Opus 4.8
review_model: general-purpose 獨立 fact-check subagent（Opus 4.8，WebFetch-only，重抓官方 JS reference）
review_result: "VERDICT ISSUES（已修）：1 處 STYLE_NO_CHANGE 引句原在 LS/Java 頁、非 JS 頁 verbatim，已改成以各屬性頁的 STYLE_NO_CHANGE 值+IsDefault 表述；其餘 7 項全 verbatim 確認"
created: 2026-12-17
updated: 2026-12-17
---

# Research trail — ssjs-richtext-style (2026-12-18)

**Topic**: RichTextStyle + ColorObject 在 SSJS 這端套格式。點亮 `/map/` 的
NotesRichTextStyle + NotesColorObject(SSJS 旗)。招牌坑:`setBold` 吃 int 常數
(YES/NO/STYLE_NO_CHANGE)不是 boolean、新 style 全屬性 STYLE_NO_CHANGE、appendStyle 是
往後套用的模式、顏色是 0–240 色盤索引(setRGB 就近對應)、SSJS 屬性名 Color/Font/StrikeThrough。

## 研究來源

- **WebFetch**（JS /reference/ 頁,全驗非 404）:r_domino_RichTextStyle.html、
  r_domino_RichTextStyle_Bold.html、r_domino_ColorObject.html、
  r_domino_Session_createRichTextStyle.html、r_domino_ColorObject_setRGB.html、
  r_domino_RichTextStyle_FontSize.html、r_domino_RichTextStyle_Color.html(常數清單)、
  r_domino_RichTextItem_appendStyle.html。
  關鍵事實:`setBold(value:int)` + YES/NO/STYLE_NO_CHANGE/MAYBE(Bold 值的 -1/0/255 數字
  在 LS Bold 頁)、「colors numbered 0 through 240」、setRGB 0–255 回「Closest Domino color」、
  SSJS 屬性名 Color/Font/StrikeThrough、COLOR_BLACK/COLOR_RED 等 16 色常數、FontSize 1–250、
  appendStyle「Text following the style is rendered…until another style is appended」。
- **先行精準 fetch**（Bold setter 型別疑點）:確認 `setBold` 是 int-with-constants 非 boolean,
  Effects 值 EMBOSS4/EXTRUDE5/NONE0/SHADOW3/SUBSCRIPT2/SUPERSCRIPT1。
- **矛盾/歸屬檢查**:「At creation, all the RichTextStyle properties are STYLE_NO_CHANGE.」
  這句是 LS/Java class 頁原文,**不在** JS class 頁(reviewer 兩次抓不到;該 JS 頁已知會漏
  render list)。已把 JS 文的該處改成「各屬性頁列 STYLE_NO_CHANGE + IsDefault」表述、拿掉
  JS 頁 verbatim 框架。底層行為(新 style 不改變現狀)仍為真。

## 獨立審查 (review)

- reviewer 模型:general-purpose 獨立 fact-check subagent（Opus 4.8；WebFetch-only；重抓 8 頁
  逐條核對 setBold 型別、STYLE_NO_CHANGE、setRGB 色盤、屬性名、COLOR_* 常數、FontSize、
  createRichTextStyle、appendStyle 模式語意）
- VERDICT：ISSUES（已修）
- 抓到的問題:
  1. [minor，已修] `At creation…STYLE_NO_CHANGE` 標「官方」且 source JS class 頁,但該句在
     JS 頁查不到(是 LS/Java 頁原文)。已改為以 Bold/Color/FontSize 各屬性頁的 STYLE_NO_CHANGE
     合法值 + IsDefault 表述(zh/en TL;DR 與內文兩處 + source 描述)。
  - 其餘 7 項全 verbatim 確認:setBold int-with-constants(非 boolean)✓、setRGB「Closest
    Domino color」0–255 回 int ✓、Color/Font/StrikeThrough ✓、COLOR_BLACK/COLOR_RED 非虛構 ✓、
    FontSize 1–250 ✓、createRichTextStyle/createColorObject on Session ✓、appendStyle 往後套用 ✓。
  - [nit] LS 的 -1/0/255 數字出自 LS Bold 頁,文章跨語言段已自述「True 底層 -1、False 0」一致。

## 查證 checklist

- [x] WebFetch 官方 JS 頁（全非 404）
- [x] 交叉驗證(STYLE_NO_CHANGE 引句歸屬已修正)
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 3 條、3 不重複 URL、各 33%）
- [x] build 通過（temp 複製進 posts/ 驗，再移回）
- [x] humanizer-zh-tw（破折號 ~7；無 AI 詞彙群聚）
- [x] 獨立審查（pipeline 第 6 步；ISSUES→已修）

## 標題候選

- [汰除] 類別並列:`RichTextStyle 與 ColorObject:SSJS 的 rich text 格式` — 平、沒點坑
- [選定] 雙招牌坑:`SSJS 給 rich text 上格式:setBold 吃的是常數不是 true,顏色是 240 色盤不是 RGB`
  — 兩個最反直覺的點(setBold 常數 / 色盤非 RGB)都在標題,好搜不過度承諾。
  en:`Styling rich text in SSJS: setBold takes a constant, not true, and color is a 240-entry palette, not RGB`

## 異動日誌

- 2026-12-17 建檔 / 研究(JS reference 8 頁 + Bold 型別先行 fetch)/ 雙語稿 / humanizer /
  標題 / 獨立審查(Opus 4.8 WebFetch-only,ISSUES→已修 STYLE_NO_CHANGE 歸屬)/ 進 _pending
  —— 本 session
- 2026-12-15 發布日順延一天(使用者要求,12/16 改發遊戲文與 HashPassword 文)
