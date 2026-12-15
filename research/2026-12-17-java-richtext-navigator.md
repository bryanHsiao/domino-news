---
slug: java-richtext-navigator
title: "Java 走訪 rich text:getNextElement 回 Base 要 cast,navigator 和元素都得 recycle"
lang: zh-TW · en
pubDate: 2026-12-17T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（12/15–22 技術文排程，第 2 篇；navigator 主題的 Java 配對版）
author_model: Opus 4.8
review_model: general-purpose 獨立 fact-check subagent（Opus 4.8，重抓官方 Java reference）
review_result: "VERDICT PASS：7 條 load-bearing 全 verbatim 確認（含『occurs occurs』排版瑕、常數值獨立查對），3 個 nit 不擋"
created: 2026-12-16
updated: 2026-12-16
---

# Research trail — java-richtext-navigator (2026-12-17)

**Topic**: RichTextNavigator / RichTextRange 的 **Java 版**,跟 12/15 的 SSJS 版配對。
點亮 `/map/` 的 NotesRichTextNavigator + NotesRichTextRange(Java 旗)。Java 專屬脊椎:
`get*` 回 `lotus.domino.Base` 要 cast、整條鏈 `throws NotesException`、navigator / range /
元素都要 recycle。語意(游標模型、get 拿不到文字)複用 12/15 已驗事實。

## 研究來源

- **WebFetch**（Java /basic/ _JAVA 頁,全驗非 404）:
  H_NOTESRICHTEXTNAVIGATOR_CLASS_JAVA.html、H_NOTESRICHTEXTRANGE_CLASS_JAVA.html、
  H_GETNEXTELEMENT_METHOD_RTNAV_JAVA.html、H_FINDANDREPLACE_METHOD_RTRANGE_JAVA.html。
  拿到:`public Base getNextElement()`(+多載)throws NotesException、「You must cast the
  return value」、findandReplace 小寫 + `public int`、"occurs occurs" 排版瑕、range reset、
  recycle 只列名無獨立頁。常數值(TABLE=1…)由 H_CONSTANTS_JAVA_RICHTEXTELEMENT.html 另證。
- **矛盾檢查**:LS FindAndReplace 的「all navigation markers invalidated」強版只掛 LS,
  Java / SSJS 頁都是「range is reset」——文章在跨語言段註明以 LS 頁為準,未誤套 Java。

## 獨立審查 (review)

- reviewer 模型:general-purpose 獨立 fact-check subagent（Opus 4.8；重抓 4 個 Java 頁 +
  find* 兩頁 + 常數頁,逐條核對 getNextElement 回 Base/throws、cast 對應、findandReplace、
  recycle 有無過度宣稱）
- VERDICT：PASS
- 抓到的問題:無 BLOCKER / minor。3 個 nit(皆不改):RichTextDoclink/RichTextDocLink 大小寫
  是刻意(class 名 vs 文件用字);findandReplace 旗標/預設行為非該 4 頁 verbatim 但屬長期
  文件化行為;LS invalidation 句非本次 Java 範圍(文章已標 LS)。

## 查證 checklist

- [x] WebFetch 官方 Java 頁（全非 404）
- [x] 交叉驗證(invalidation 強版只掛 LS，未誤套 Java)
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 3 條、3 不重複 URL、各 33%）
- [x] build 通過（temp 複製進 posts/ 驗 coversClass 陣列 + apiLang，再移回）
- [x] humanizer-zh-tw（破折號收至 ~11、多為成對承載 aside；無 AI 詞彙群聚）
- [x] 獨立審查（pipeline 第 6 步；VERDICT PASS）

## 標題候選

- [汰除] 對稱式:`Java 讀改 rich text:navigator 與 range` — 跟 SSJS 版太像、沒點 Java 專屬痛點
- [選定] Java 專屬坑先行:`Java 走訪 rich text:getNextElement 回的是 Base 要自己 cast,navigator 和元素都得 recycle`
  — 點出 Java 跟 SSJS 真正不同的兩件事(Base cast / recycle),跟 12/15 配對但不重複。
  en:`Walking rich text in Java: getNextElement returns a Base you cast, and the navigator and elements need recycle`

## 異動日誌

- 2026-12-16 建檔 / 研究(6 個 Java 頁 + 常數頁)/ 雙語稿 / humanizer / 標題 /
  獨立審查(Opus 4.8,PASS)/ 進 _pending —— 本 session
- 2026-12-15 發布日順延一天(使用者要求,12/16 改發遊戲文與 HashPassword 文)
