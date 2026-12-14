---
slug: ssjs-richtext-navigator
title: "SSJS 讀改 rich text:navigator 的 get 系列拿不到文字段落,得走 range"
lang: zh-TW · en
pubDate: 2026-12-15T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（12/15–22 技術文排程，第 1 篇）
author_model: Opus 4.8
review_model: general-purpose 獨立 fact-check subagent（Opus 4.8，重抓官方 JS reference）
review_result: "VERDICT ISSUES（已修）：3 處引號精確度 minor/nit 已改；全部 load-bearing 技術主張 CONFIRMED。humanizer：破折號 24→11、無 AI 詞彙群聚"
created: 2026-12-15
updated: 2026-12-15
---

# Research trail — ssjs-richtext-navigator (2026-12-15)

**Topic**: XPages/SSJS 這端的 `RichTextNavigator`（游標）與 `RichTextRange`（選取區）
怎麼讀改 rich text。接 11–12 月的 Java/SSJS 深潛,點亮 `/map/` 的
NotesRichTextNavigator + NotesRichTextRange 兩個節點(SSJS 旗)。RichText 家族是
目前 cross-language gap 密度最高的一塊;本篇是 12/15–22 系列第 1 篇,navigator 主題
之後 12/16 會出 Java 配對版(java-richtext-navigator)。

## 研究來源

- **NotebookLM**:SSJS/XPages notebook(0c88f101-7fb7-4ce2-b35e-37a87d3547ec)｜
  完整問句:RichTextNavigator + RichTextRange 在 SSJS 的取得 / 游標模型 / find vs
  get / findandReplace / 範例 ｜ 有無回答:✅ 回了 method 一行描述(camelCase,確認
  SSJS 命名:getFirstElement / getNextElement / setCharOffset / setPosition…)｜
  method 級語法 → WebFetch 補。
- **WebFetch**(逐一驗證非 404):
  先走 `data/ls_classes.json` 拿正確 docUrl(daily 生成器常編錯 slug;直接
  WebFetch 編的 `H_RICHTEXTNAVIGATOR_CLASS.html` 是 soft-404,正解在 14.5.1 路徑)。
  - LotusScript /basic/ 頁(拿語意、三語言共用):H_NOTESRICHTEXTNAVIGATOR_CLASS.html、
    H_NOTESRICHTEXTRANGE_CLASS.html、H_FINDFIRSTELEMENT_METHOD_RTNAV.html、
    H_FINDNEXTELEMENT_METHOD_RTNAV.html、H_GETNEXTELEMENT_METHOD_RTNAV.html、
    H_FINDNTHELEMENT_METHOD_RTNAV.html、H_CLONE_METHOD_RTNAV.html、
    H_FINDANDREPLACE_METHOD_RTRANGE.html、H_SETBEGIN_METHOD_RTRANGE.html、
    H_SETEND_METHOD_RTRANGE.html、H_REMOVE_METHOD_RTRANGE.html、
    H_SETSTYLE_METHOD_RTRANGE.html — 全 HTTP 200 真頁。拿到:cursor 模型(find/get
    都移位、find 回 boolean、get 回元素)、get* 只收物件型元素(TABLECELL/
    TEXTPARAGRAPH/TEXTRUN 丟 runtime error、要走 range)、element-type 常數值、
    FindAndReplace 回 count + 旗標。
  - SSJS JavaScript /reference/ 頁(文章實際引用、拿 camelCase 簽名):
    r_domino_RichTextNavigator.html、r_domino_RichTextRange.html、
    r_domino_RichTextItem.html(確認 create 方法名 = createNavigator / createRange,
    不是 createRichTextNavigator)、r_domino_RichTextNavigator_findFirstElement.html
    (`findFirstElement(type:int):boolean`)、
    r_domino_RichTextNavigator_getNextElement.html(回 NotesBase、throws for
    TABLECELL/TEXTPARAGRAPH/TEXTRUN、constant 值 TABLE=1…OLE=9)、
    r_domino_RichTextRange_findandReplace.html(**小寫 and**;
    `findandReplace(target,replacement,options):int` = 替換次數;
    「The range is reset after a findAndReplace operation.」)、
    r_domino_RichTextRange_setBegin.html — 全真頁。
    ⚠️ camelCase `r_domino_RichTextRange_findAndReplace.html`(大寫 A)是 **404**;
    正確拼法是 `findandReplace`。這本身成為文章招牌坑 ②。
- **矛盾檢查**:**找到一個語言間差異**——LotusScript 的 `FindAndReplace` 頁說跑完
  「all navigation markers in the RTitem, including ranges, are invalidated」(廣),
  但 SSJS 的 `findandReplace` 頁只說「The range is reset after a findAndReplace
  operation.」(窄)。依專案規則「用該語言自己的頁」,SSJS 文只講 range reset,
  不把 LS 的強版 claim 套到 SSJS;LS 的強版只在「同類別在其他語言」段提到並註明
  以 LS 頁為準。這是本篇最容易過度推論的點,已主動收斂。

## 獨立審查 (review)

- reviewer 模型:general-purpose 獨立 fact-check subagent（Opus 4.8;重抓官方 JS
  reference 逐條核對,特別盯 get* 型別限制、findandReplace 回傳/拼字、以及有沒有
  把 LS 強版 invalidation claim 誤套到 SSJS、code 裡 `getType()==1`=RICHTEXT）
- VERDICT：ISSUES（已修）
- 抓到的問題（全部 minor/nit，純引號精確度；技術主張 0 錯）：
  1. [minor] `getNextElement` 那句官方逐字是「Access these elements through
     NotesRichTextRange.」,不是「must be accessed through…」。已改(zh/en 各兩處)。
  2. [minor] `clone()` 的 JS reference 無 `Notes` 前綴:「Creates another
     **RichTextNavigator** object…」。已改(zh/en)。
  3. [nit] `findNextElement` 的「returns **false** if a current position does not
     exist」官方是小寫 false。已改(zh/en)。
  - [nit 已澄清] reviewer 無法確認 LS 「all navigation markers… invalidated」那句
    (它試的 URL 404)——但本 session 早先已用正確頁 `H_FINDANDREPLACE_METHOD_RTRANGE.html`
    (真頁)驗過該 Usage 原文「All navigation markers in the RTitem, including ranges,
    are invalidated after a FindAndReplace operation.」,quote 有出處,保留。
  - reviewer 另獨立確認 #4/#6/#7/#10 全對:get* 型別限制與 throw、element-type 值
    (TABLE=1…OLE=9)、findandReplace 回 count + 「range is reset」且**無** SSJS 過度
    推論、`getType()==1`=RICHTEXT(r_domino_Item_Type.html 的 legal-value 表)。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完
- [x] 交叉驗證(含語言間 invalidation 措辭差異已收斂)
- [x] 所有 URL 非 404(findandReplace 用正確小寫拼法)
- [x] inline-link diversity(zh/en 各 3 條不重複、單一 URL 33% < 40%)
- [x] build 通過(temp 複製進 posts/ 驗 coversClass 陣列 + apiLang superRefine,再移回)
- [x] humanizer-zh-tw(破折號 24 → 11、無 AI 詞彙群聚、無罐頭結論)
- [x] 獨立審查(pipeline 第 6 步;Opus 4.8 subagent VERDICT ISSUES→已修,review_model/result/VERDICT 已填)

## 標題候選

- [汰除] 概念 hook:`RichTextNavigator 是游標、RichTextRange 是選取區:XPages 讀改 rich text` — 定義清楚但雙類別並列、鈍,沒點出最痛的坑
- [汰除] 好處先行:`在 XPages 後端搜尋 rich text 的表格、整批替換內文字串` — 好處清楚但平、缺鉤子、也沒警示 get 拿不到文字那個雷
- [選定] 問題先行 / 招牌坑:`SSJS 讀改 rich text:navigator 的 get 系列拿不到文字段落,得走 range`
  — 點出最意外、compile 不擋跑下去才炸的坑(get 拿不到文字段落),好搜(navigator /
  get / range / rich text 都在),不過度承諾。
  en 鏡像:`Rich text in SSJS: the navigator's get* methods can't reach a text paragraph — that's the range's job`

## 異動日誌

- 2026-12-15 建檔 / 研究(NotebookLM SSJS + WebFetch LS+JS reference 共 19 頁)/
  雙語草稿 / humanizer / 標題優化 / 獨立審查(Opus 4.8 subagent,VERDICT ISSUES→3 處
  引號 minor/nit 已修)/ 進 _pending —— 本 session
