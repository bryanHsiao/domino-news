---
title: "SSJS 的 International:XPages 裡它給你的是 server 的地區設定,不是使用者的"
description: "XPages 應用想照使用者的地區格式化日期,直覺會去抓 session.getInternational()。問題是:SSJS 跑在 server,International 反映的是「程式執行的那台機器」的作業環境設定——也就是 server 的地區面板,不是來訪使用者的瀏覽器 locale。對一個使用者橫跨多個 locale 的網頁應用,這幾乎永遠是你不要的那個。這篇講 International 在 SSJS 反映什麼(唯讀鏡子:日期順序、分隔符、24 小時、貨幣、TimeZone、isDST 格式旗標)、為什麼對 XPages 來說那台機器是 server,以及要照使用者 locale 格式化時 XPages 該用的是 view 的 locale(facesContext.getViewRoot().getLocale())而不是 International。"
pubDate: 2026-12-11T07:30:00+08:00
lang: zh-TW
slug: ssjs-international
tags:
  - "SSJS"
sources:
  - title: "NotesInternational (JavaScript)(作業環境的地區設定、唯讀、getInternational in Session)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International.html"
  - title: "isDST (International - JavaScript)(時間「格式」是否反映夏令時間)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International_IsDST.html"
  - title: "getTimeZone (International - JavaScript)(時區的 UTS/GMT 值)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International_TimeZone.html"
relatedJava: []
relatedSsjs: []
coversClass: "International"
apiLang: "ssjs"
cover: "/covers/ssjs-international.webp"
coverStyle: "low-poly-3d"
---

你的 XPages 應用要照使用者的地區習慣顯示日期——台北的使用者看 `2026/12/11`、美國的看 `12/11/2026`。直覺會去抓 `session.getInternational()`,讀「地區設定」來決定格式。

這裡有個會害你格式化全錯的前提:SSJS 跑在 **server**,而 `International` 反映的是「程式執行所在的作業環境」的設定。對 XPages 的 server 端程式來說,那台機器是 **server**,不是來訪使用者的瀏覽器。你的 server 跑哪國的地區面板,`International` 就回哪國——跟使用者坐在哪裡、瀏覽器設什麼語言無關。

對一個使用者橫跨多個 locale 的網頁應用,這幾乎永遠是你**不要**的那個。這篇講清楚 International 在 SSJS 到底反映什麼,以及你真正該拿來格式化使用者輸出的是什麼。

---

## 重點摘要

- SSJS 的 `International` 是作業環境地區設定的**唯讀鏡子**:日期順序、分隔符、24 小時制、貨幣、時區、在地化的「今天/昨天/明天」字串。全部唯讀——你讀環境,不設定它。
- 「那台機器」對 XPages server 端程式 = **server**。官方明寫「For remote (IIOP) operations, these settings represent the session's server.」。
- 所以在 XPages 裡拿它來「照使用者 locale 格式化」是錯的工具。要照使用者,用 **view 的 locale**(`facesContext.getViewRoot().getLocale()`),那才反映這次請求/瀏覽器。
- 存取與屬性跟 LotusScript / Java 同一個類別;完整屬性巡禮見 [Java 篇](/domino-news/posts/java-international/)。這篇聚焦 SSJS/XPages 的那個坑。
- 兩個容易讀反的:`getTimeZone()` 是「加到本地時間才得 GMT 的小時數」(UTC+8 會是**負**的);`isDST()` 是**格式**旗標,不是「此刻是否在 DST」。

---

## 它反映什麼、那台機器是哪台

[官方 class 頁](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International.html)把它描述成「Represents the international settings in the operating environment, for example, the Regional Settings in the Windows Control Panel.」,並說透過 `getInternational in Session` 取得:

```javascript
var intl:NotesInternational = session.getInternational();
```

關鍵那句在同一頁:「For remote (IIOP) operations, these settings represent the session's server.」。把它跟 `DateTime` 頁對「local」的定義合起來——「the current computer is the computer on which the program is running」——結論就是:**XPages 的 server 端 SSJS、或排程 agent,讀的是 server 的地區設定。** 瀏覽器 locale、使用者 client 設定、文件作者的機器,都不是。

這就是整個坑。`International` 是面誠實的鏡子,只是你若以為它照的是使用者,它照的是錯的那台機器。

## 唯讀的 locale 鏡子(SSJS 存取)

class 頁把所有成員都列為 **Read-only**;SSJS 用 getter 方法讀。實際會用到的那些:

- **日期順序**:`isDateMDY()` / `isDateDMY()` / `isDateYMD()`,三個 boolean 對三種順序。
- **分隔符**:`getDateSep()`、`getTimeSep()`、`getDecimalSep()`、`getThousandsSep()`,都是 string。
- **時間**:`isTime24Hour()`(class 頁屬性名是 `IsTime24Hour`),搭 `getAMString()` / `getPMString()`。
- **貨幣**:`getCurrencySymbol()`、`getCurrencyDigits()`,加 boolean `isCurrencySuffix()` / `isCurrencySpace()` / `isCurrencyZero()`。
- **在地化字詞**:`getToday()` / `getYesterday()` / `getTomorrow()`。

(全套屬性的意義與官方逐字,[Java 篇](/domino-news/posts/java-international/)已經巡過一遍,這裡不重抄。SSJS 差別只在「方法式存取」而已。)

## 兩個會看反的:TimeZone 與 isDST

- **`getTimeZone()`** 回 `int`。[SSJS 的 TimeZone 頁](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International_TimeZone.html)只寫「The UTS/GMT value of the time zone.」,沒講正負慣例;慣例寫在相關的 `DateTime` TimeZone 頁:是「加到本地時間上才能得到 GMT」的小時數。所以一個**領先** GMT 的時區(台北 UTC+8)得到的是**負**數,跟直覺相反。
- **`isDST()`** 是**格式**旗標:[它](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International_IsDST.html)「Indicates whether the time format reflects daylight savings time.」。這跟 `DateTime.isDST()`(某個時刻此刻是否實際在 DST)*不是*同一回事。一個問「格式有沒有把 DST 算進去」,一個問「這個時刻在不在 DST」。抓錯邏輯就反。

## 那在 XPages 裡,該用什麼照使用者 locale?

既然 `International` 是 server 的,要照使用者格式化,就要拿**這次請求的 locale**。在 XPages 的請求脈絡裡,那是 view 的 locale:

```javascript
var loc = facesContext.getViewRoot().getLocale();   // java.util.Locale,反映這次請求
```

XPages 會依應用的語系設定與瀏覽器送來的 `Accept-Language` 決定 view 的 locale;你照這個 `Locale` 去格式化日期/數字,才會對上「使用者是誰」。`International` 則留給你真的需要「server 環境慣例」的少數情況——例如寫一份給管理者看、以 server 時區為準的報表。

一句話分工:**使用者要看的 → view 的 locale;server 環境本身的事實 → `International`。** 注意 `facesContext` 只在 XPages 請求裡有;排程 agent 沒有請求、也沒有「使用者 locale」可言,那裡 `International`(server)往往就是你唯一能依據的環境。

## 同類別在其他語言

同一組設定:

- **Java / LotusScript**:同一個 `International` 類別、同樣全唯讀、同樣「反映程式執行的機器」。完整屬性與「server 不是使用者」的概念坑,見 [Java 篇](/domino-news/posts/java-international/)。
- **SSJS 這端真正的差別**不是 API,而是部署事實放大了那個坑:XPages 跑在 server,所以「讀 International = 讀 server」在網頁情境特別容易咬人——它誘你拿 server 的地區面板去格式化一個其實來自別的 locale 的使用者。記住拿 view 的 locale 給使用者、把 `International` 留給 server 自己的事。
