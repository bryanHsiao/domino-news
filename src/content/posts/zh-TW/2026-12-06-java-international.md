---
title: "Java 的 International:你讀到的是「跑這段程式那台機器」的地區設定,不是使用者的"
description: "你的程式格式化一個日期,結果吐出美式的 MM/DD,明明使用者在台北、期待 2026/12/06。你去查 session.getInternational() 想拿「使用者的」locale 來修——但它回報的是 server 的,因為那才是程式執行的作業環境。International 類別是作業環境地區設定的唯讀鏡子:日期順序、分隔符、24 小時制、貨幣、時區,以及在地化的「今天」「昨天」字串。這篇講它反映什麼(以及為什麼對 server agent / XPages 來說是 server)、唯讀屬性巡禮、TimeZone 整數的正負慣例、International.isDST 是格式旗標(不是 DateTime 的「現在是否在 DST」),以及它不會替你做的事——parse 字串。"
pubDate: 2026-12-06T07:30:00+08:00
lang: zh-TW
slug: java-international
tags:
  - "Java"
sources:
  - title: "International class (Java)(作業環境的設定、session.getInternational)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESINTERNATIONAL_CLASS_JAVA.html"
  - title: "isDST (International - Java)(時間「格式」是否反映夏令時間)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISDST_PROPERTY_INTL_JAVA.html"
  - title: "TimeZone (International - Java)(時區的 UTS/GMT 值)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_TIMEZONE_PROPERTY_INTL_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass: "International"
apiLang: "java"
cover: "/covers/java-international.webp"
coverStyle: "bw-grain"
---

你的程式格式化一個日期,結果吐出 `12/06/2026` —— 美式月份在前 —— 明明使用者在台北、期待 `2026/12/06`。你去抓 `session.getInternational()`,想讀「使用者的」日期設定來修。這裡有個讓人繞圈子的眉角:[`International`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESINTERNATIONAL_CLASS_JAVA.html) 物件回報的是**程式執行所在的作業環境**的設定 —— 對 server agent 或 XPages 請求來說,那是 *server*。不是使用者的桌機、不是文件作者。

這個類別「Represents the international settings in the operating environment」—— 日期順序、分隔符、24 小時制、貨幣、時區,以及「今天」「昨天」的在地化字串。每個屬性都唯讀:你是在讀這個環境,不是設定它。這篇講它反映什麼、那台機器到底是哪台、`TimeZone` 整數、那個跟你想的不一樣的 `isDST`,以及它悄悄**不會**做的一件事。

---

## 它反映什麼,以及那是哪台機器

物件從 session 拿:「Access an International object for the current session through getInternational in Session.」。設定是即時追蹤環境的 ——「When settings change in the operating environment, Notes recognizes the new settings immediately.」。

真正要緊的問題是:*誰的*環境。class 頁對遠端情況講得很明:「For remote (IIOP) operations, these settings represent the session's server.」。而共用這規則的 `DateTime` 頁定義了一般情況:「For local operations, the current computer is the computer on which the program is running.」。合起來:一支伺服器端 Java agent、或 XPages 的 server 端程式,讀的是 **server** 的地區設定。瀏覽器的 locale、使用者的 Notes client 設定、文件作者的機器 —— 都不是。你的 server 若跑美式英文,你的程式就看到月-日-年、看到 `$` 貨幣符號,不管使用者坐在哪裡。

這就是整個概念坑。`International` 是面誠實的鏡子 —— 只是如果你以為它照的是使用者,那它照的是錯的那台機器。

## 唯讀的 locale 鏡子

以下全是唯讀屬性(Java `get*` / `is*`)。你實際會讀的那些:

- **日期順序** —— `isDateMDY()`、`isDateDMY()`、`isDateYMD()`,各自「Indicates whether the order of the date format is month-day-year」(以及 DMY / YMD 的對應)。三個 boolean 對三種順序。
- **分隔符** —— `getDateSep()`「The character used to separate months, days, and years, for example, the slash.」,加上 `getTimeSep()`、`getDecimalSep()`(「the decimal point」)、`getThousandsSep()`(「the comma」)。都是 `String`。
- **時間** —— `isTime24Hour()`(「true if the time format is 24-hour」;false 代表 12 小時制),搭配 `getAMString()` / `getPMString()`(英文的 "AM" / "PM")。
- **貨幣** —— `getCurrencySymbol()`(「the dollar sign」)、`getCurrencyDigits()`(「the number of decimal digits」),以及 boolean `isCurrencySuffix()`(符號在數字後面)、`isCurrencySpace()`、`isCurrencyZero()`。
- **在地化字詞** —— `getToday()`「The string that means today in a time-date specification, for example, "Today" in English.」,加上 `getYesterday()` / `getTomorrow()`。

## TimeZone 和 isDST:兩個會看反的

這兩個值得放慢講,因為都容易讀反。

**`getTimeZone()`** 回一個 `int`,而 [`International` 的 TimeZone 頁](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_TIMEZONE_PROPERTY_INTL_JAVA.html)講得很省 —— 只有「The UTS/GMT value of the time zone.」。慣例寫在相關的 `DateTime` TimeZone 頁上:這個整數「indicates the number of hours that must be added to the time to get Greenwich Mean Time」「when daylight-saving time is not in effect」,而且「May be positive or negative.」。這句要讀仔細 —— 是「加到本地時間上才能得到 GMT」的小時數,所以一個**領先** GMT 的時區(像台北 UTC+8)會得到**負**數,跟多數人的直覺相反。

**`isDST()`** 在 `International` 上是個**格式**旗標:[它](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISDST_PROPERTY_INTL_JAVA.html)「Indicates whether the time format reflects daylight savings time.」。這跟 `DateTime.isDST()` *不是*同一回事,後者「Indicates whether the time reflects daylight-saving time」—— 也就是某個 date-time 現在是否實際落在 DST 裡。一個是「格式有沒有把 DST 算進去」,一個是「這個時刻是不是在 DST」。抓錯那個,你的邏輯就反了。

## 它不做的事:替你 parse 字串

這條邊界值得講明,因為很容易以為相反:`International` 是個唯讀的*鏡子*。官方文件把它描述成「回報環境設定」—— 它**沒有**把這個類別描述成替你 parse 或轉換字串。這裡沒有哪個方法會吃 `"12/06/2026"`、再用 `DateSep` 和 `isDateMDY` 去解讀它;那些屬性告訴你*慣例是什麼*,至於照著做(格式化輸出、決定怎麼解讀輸入)是你程式的事。把它當成「關於環境的事實來源」,不是格式器、也不是 parser。

(這也是「全唯讀」要緊的原因:你沒辦法透過這個物件去設 server 的 locale 來強制某種格式 —— 你讀現有的、然後自己適應。)

## 同類別在其他語言

同一組設定:

- **LotusScript**:`NotesInternational`,透過 `session.International`,一樣的 `IsDateMDY` / `DateSep` / `TimeZone` / `IsDST` / 貨幣屬性,全唯讀。「DST 格式旗標 vs DST 當下狀態」這個區別跨語言都一樣。
- **SSJS / XPages**:讀 *server* 的 `International` 對網頁使用者很少是你要的 —— 網頁應用的重點就是使用者來自不同 locale,你會照瀏覽器的 locale 格式化,而不是 server 的地區面板。只有在你真的需要 server 環境的慣例時才動 `International`。
- **Java 專屬的**不是 API(方法共用),而是場景:後端 Java agent 格式化輸出、或依 server locale 分支。只要記住大家第一個會搞錯的那件事:這回報的是程式執行的那台機器 —— server —— 不是使用者;`TimeZone` 讀作「加上去才得 GMT 的小時數」(所以 UTC+8 是負的);還有別指望它替你 parse 日期字串。
