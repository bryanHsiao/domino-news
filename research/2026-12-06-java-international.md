---
slug: java-international
title: "Java 的 International:你讀到的是「跑這段程式那台機器」的地區設定,不是使用者的"
lang: zh-TW · en
pubDate: 2026-12-06T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（排 12/1-12/7 Java/SSJS 續寫）
author_model: Opus 4.8
review_model: general-purpose (獨立 fact-check subagent)
review_result: "PASS;6 頁全 200。關鍵歸屬過關:TimeZone 正負慣例三段逐字掛 DateTime 頁(非 International 頁);isDST 格式旗標 vs DateTime 當下狀態、server-not-user、全唯讀皆確認。"
created: 2026-12-01
updated: 2026-12-01
---

# Research trail — java-international (2026-12-06)

**Topic**: `lotus.domino.International`（Java,讀作業環境地區設定）。招牌坑:讀到的是
**程式執行那台機器(server agent/XPages = server)** 的 locale、不是使用者的;全唯讀;
`International.isDST` 是格式旗標(≠ DateTime.isDST);`getTimeZone` 正負慣例。插旗
`coversClass: International` ＋ `apiLang: java`。排程 #6（12/6）。

## 為什麼是這題

- map 缺口:International 在 Java gap 清單、無對應文。
- Java 側實用:後端格式化 / 依 server locale 分支;「以為是使用者的」是頭號誤解。

## 研究來源

- **NotebookLM**：未用,走官方 Java reference（web-fetch agent,11 頁全 200）。
- **WebFetch（web-fetch agent)**:
  - `H_NOTESINTERNATIONAL_CLASS_JAVA.html` →「Represents the international settings in the
    operating environment」;「When settings change...Notes recognizes the new settings
    immediately.」;「For remote (IIOP) operations, these settings represent the session's
    server.」;21 屬性全 Read-only、唯一方法 recycle;session.getInternational() 取得。
  - DateTime isDST 頁「For local operations, the current computer is the computer on which the
    program is running.」(界定本地=程式所在機器)。
  - `H_ISDST_PROPERTY_INTL_JAVA.html` →「whether the time FORMAT reflects daylight savings time」
    (格式旗標);vs DateTime isDST「whether the time reflects daylight-saving time」(當下狀態)。
  - `H_TIMEZONE_PROPERTY_INTL_JAVA.html` → 僅「The UTS/GMT value of the time zone.」(無正負);
    DateTime TimeZone 頁才定義「number of hours that must be added to the time to get GMT」
    「when daylight-saving time is not in effect」「May be positive or negative.」→ UTC+8 = 負。
  - 屬性:isDateMDY/DMY/YMD、DateSep「the slash」、TimeSep/DecimalSep/ThousandsSep、isTime24Hour、
    AM/PM、CurrencySymbol/CurrencyDigits/isCurrencySuffix/Space/Zero、Today/Yesterday/Tomorrow。
- **矛盾/假設修正**:(1) 地點語意 class 頁只明寫 IIOP=server、本地=程式所在機器(DateTime 頁)→
    「對 server agent/XPages 是 server」有據但非單頁明文,已謹慎表述;(2) `International.isDST` 格式
    旗標≠DateTime 當下狀態;(3) TimeZone 正負 International 頁未定義、引 DateTime 頁慣例;(4)
    **字串 parse/隱式轉換官方未提** → 明確標「它不 parse、是唯讀鏡子」、不硬掰 @Text 關係;
    (5) 日期三序互斥為推論、未宣稱官方明文。

## 獨立審查 (review)

2026-12-01 補跑管線第 6 步:獨立 fact-check subagent(general-purpose,重抓官方頁逐條核對)。

VERDICT：PASS

6 個官方頁全 HTTP 200。最關鍵的引用歸屬檢查通過:TimeZone 正負慣例三段逐字(「the number of hours that must be added...to get Greenwich Mean Time」/「when daylight-saving time is not in effect」/「May be positive or negative.」)確實掛在 DateTime TimeZone 頁、不是 International 頁;International TimeZone 頁只有「The UTS/GMT value of the time zone.」。isDST 格式旗標 vs DateTime 當下狀態、server-not-user(有 IIOP + local-computer 雙據)、全唯讀、不 parse 字串皆確認。1 低風險 nit(幾個小屬性引用未逐一另抓頁,但與 class 頁列法一致)無需改。

## 查證 checklist

- [x] map 缺口（International 無 Java 旗）、不重疊
- [x] 官方逐字（web-fetch agent 11 URL 全 200）
- [x] 地點語意(server not user)、全唯讀、TimeZone 正負慣例、isDST 格式 vs 狀態
- [x] 矛盾檢查:parse 不斷言、地點來源謹慎表述、TimeZone 跨頁引用標清楚
- [x] coversClass: International + apiLang java（map-lang-report）
- [x] inline-link diversity
- [x] astro sync schema

## 標題候選

- [汰除] 純功能：`Java 的 International:讀地區設定` — 目錄。
- [汰除] 好處先行：`Java 的 International:一次拿到日期/數字/貨幣格式` — 漏了最大的概念坑。
- [選定] 概念坑：`Java 的 International:你讀到的是「跑這段程式那台機器」的地區設定,不是使用者的`
  — 點出頭號誤解(以為是使用者的),好搜,不過度承諾。
  en 鏡像：`International in Java: You're Reading the Settings of the Machine the Code Runs On — Not the User's`

## 異動日誌

- 2026-12-01 建檔 / web-fetch agent 研究官方 Java reference（修正地點/isDST/TimeZone/parse 等假設）/ 寫雙語草稿 / 進 _pending
- 2026-12-01 補跑獨立 fact-check(general-purpose subagent,重抓 6 官方頁)→ PASS,TimeZone 引用歸屬正確、無需改
