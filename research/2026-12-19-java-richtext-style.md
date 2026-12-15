---
slug: java-richtext-style
title: "Java 給 rich text 上格式:setBold(int) 不是 boolean、getBold() 回 int 要跟常數比"
lang: zh-TW · en
pubDate: 2026-12-19T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（12/15–22 技術文排程，第 4 篇；RichTextStyle 的 Java 配對版）
author_model: Opus 4.8
review_model: general-purpose 獨立 fact-check subagent（Opus 4.8，WebFetch-only，重抓官方 Java reference）
review_result: "VERDICT ISSUES（已修）：1 處「class 頁列 recycle」對 ColorObject 為假（其 recycle 繼承自 Base），已改為 recycle 範圍只掛 RichTextStyle、ColorObject 註明繼承自 Base;其餘全 verbatim 確認。setRGB 回傳與 -1/0/255 數字出自非所連頁，已記於此"
created: 2026-12-18
updated: 2026-12-18
---

# Research trail — java-richtext-style (2026-12-19)

**Topic**: RichTextStyle + ColorObject 的 **Java 版**,跟 12/17 SSJS 版配對。點亮 `/map/`
的 NotesRichTextStyle + NotesColorObject(Java 旗)。Java 專屬脊椎:`setBold(int)` 吃常數不是
boolean、`getBold()` 回 int 要跟 `YES`/`NO`/`STYLE_NO_CHANGE` 比(不能當 boolean)、
`throws NotesException`、物件要 recycle。「At creation…STYLE_NO_CHANGE」這句在 Java class
頁為 verbatim(與 12/17 不同:12/17 的 JS 頁沒有)。

## 研究來源

- **WebFetch**（Java /basic/ _JAVA 頁,全驗非 404）:H_NOTESRICHTEXTSTYLE_CLASS_JAVA.html、
  H_NOTESCOLOR_CLASS_JAVA.html(ColorObject Java)、H_SETBOLD_METHOD_JAVA.html、
  H_CREATERICHTEXTSTYLE_METHOD_JAVA.html、H_EFFECTS_PROPERTY_JAVA.html。
  關鍵事實:`setBold(int value)` throws NotesException、`getBold()` 回 int、
  createRichTextStyle()/createColorObject() on Session、Effects 值
  SUPERSCRIPT=1/SUBSCRIPT=2/SHADOW=3/EMBOSS=4/EXTRUDE=5/NONE=0、
  「At creation, all the RichTextStyle properties are STYLE_NO_CHANGE.」在 RichTextStyle Java
  class 頁 verbatim。
- **矛盾/歸屬檢查**:
  - ColorObject(NotesColor Java)class 頁方法只列 `setHSL` / `setRGB`;**沒有** `recycle`
    獨立列出——recycle 繼承自 `Base` 超型別。原稿寫「class 頁列 recycle」對 ColorObject 不成立,
    已修:recycle 的敘述只掛 RichTextStyle,ColorObject 註明 recycle 繼承自 Base。
  - `setRGB` 的回傳值、Bold 常數的 -1/0/255 具體數字,不在本次所連的 setBold/class 頁上
    (-1/0/255 在 LS Bold 頁;setRGB 回「Closest Domino color」index 在 SSJS setRGB 頁)。文章
    未把這些數字當所連頁 verbatim 宣稱,敘述以常數名為主,數字為輔。記此備查。

## 獨立審查 (review)

- reviewer 模型:general-purpose 獨立 fact-check subagent（Opus 4.8；WebFetch-only；重抓 5 個
  Java 頁,核對 setBold(int)/getBold() int、STYLE_NO_CHANGE Java verbatim、Effects 值、
  createRichTextStyle、recycle 歸屬）
- VERDICT：ISSUES（已修）
- 抓到的問題:
  1. [minor，已修] 「ColorObject 的 class 頁列 recycle」為假;其 Java class 頁只列
     setHSL/setRGB,recycle 繼承自 Base。已把 recycle 範圍限定在 RichTextStyle、ColorObject
     改註「recycle 繼承自 Base 超型別」。
  - 其餘全 verbatim 確認:setBold(int) throws NotesException(非 boolean)✓、getBold() 回 int
    要跟常數比 ✓、「At creation…STYLE_NO_CHANGE」Java class 頁 verbatim ✓、Effects 值
    1/2/3/4/5/0 ✓、createRichTextStyle on Session ✓。
  - [nit] setRGB 回傳與 -1/0/255 數字非所連頁 verbatim(見上,已記)。

## 查證 checklist

- [x] WebFetch 官方 Java 頁（全非 404）
- [x] 交叉驗證(recycle 歸屬已修;STYLE_NO_CHANGE 在 Java 頁確為 verbatim)
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 3 條、3 不重複 URL、各 33%）
- [x] build 通過（temp 複製進 posts/ 驗 coversClass 陣列 + apiLang,再移回）
- [x] humanizer-zh-tw（破折號 ~5；無 AI 詞彙群聚）
- [x] 獨立審查（pipeline 第 6 步；ISSUES→已修）

## 標題候選

- [汰除] 對稱式:`Java 版 RichTextStyle:套格式與顏色` — 太泛
- [選定] Java 型別坑先行:`Java 給 rich text 上格式:setBold(int) 不是 boolean、getBold() 回 int 要跟常數比`
  — 點出 Java 跟 SSJS 真正差異(型別是 int/常數、讀回要比對),跟 12/17 配對不重複。
  en:`Styling rich text in Java: setBold(int), not a boolean, and getBold() returns an int you compare to constants`

## 異動日誌

- 2026-12-18 建檔 / 研究(5 個 Java 頁)/ 雙語稿 / humanizer / 標題 /
  獨立審查(Opus 4.8 WebFetch-only,ISSUES→已修 ColorObject recycle 歸屬)/ 進 _pending
  —— 本 session
- 2026-12-15 發布日順延一天(使用者要求,12/16 改發遊戲文與 HashPassword 文)
