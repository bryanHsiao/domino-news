---
title: "SSJS 的 Newsletter:同一個類別,但 IsDoScore 的預設值官方兩邊寫得不一樣"
description: "XPages 要做一封「每日彙整信」——把符合某查詢的文件整理成一封塞滿 doclink 的信寄出去。SSJS 用的是跟 LotusScript / Java 同一個後端 Newsletter 類別,session.createNewsletter(collection) 建、formatMsgWithDoclinks 做彙整、formatDocument 逐份渲染,回的 Document 一樣只在記憶體、要自己 save 或 send。但 SSJS 有兩個要自己盯的地方:一是存取用的是 isDoScore()/setDoScore()、getSubjectItemName()/setSubjectItemName() 這組方法;二是 IsDoScore 的預設值,SSJS 官方頁寫 false、Java 官方頁卻寫 true——同一個屬性、兩份文件對不上。結論就一句:別賭預設,呼叫 formatMsgWithDoclinks 前自己設好。"
pubDate: 2026-12-10T07:30:00+08:00
lang: zh-TW
slug: ssjs-newsletter
tags:
  - "SSJS"
sources:
  - title: "NotesNewsletter (JavaScript)(從 DocumentCollection 的 createNewsletter 建、兩個 format 方法)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Newsletter.html"
  - title: "createNewsletter (Session - JavaScript)(吃一個 DocumentCollection、可為 null)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_createNewsletter.html"
  - title: "isDoScore / setDoScore (Newsletter - JavaScript)(SSJS 頁寫預設 false)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Newsletter_IsDoScore.html"
relatedJava: []
relatedSsjs: []
coversClass: "Newsletter"
apiLang: "ssjs"
cover: "/covers/ssjs-newsletter.webp"
coverStyle: "bw-grain"
---

XPages 這端偶爾也會碰到「組一封彙整信」的需求:一支排程 agent 每天早上把新進的工單撈出來、整理成一封塞滿 doclink 的信寄給值班的人。做這件事的後端類別是 `Newsletter`——它不是 XPages 專屬的東西,而是跟 LotusScript、Java 共用的同一個後端類別。

所以這篇不重講它的全貌([Java 篇](/domino-news/posts/java-newsletter/)已經把 `formatMsgWithDoclinks` 彙整、`formatDocument` 逐份、還有「結果不自己 send 就白做」那些講過了)。這篇只講 SSJS 這端你要自己盯的兩件事:**方法怎麼叫**,以及一個**官方文件自己對不上的預設值**。

---

## 重點摘要

- SSJS 一樣用 [`session.createNewsletter(collection)`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_createNewsletter.html) 從一個 `NotesDocumentCollection` 建,簽名是 `createNewsletter(collection:NotesDocumentCollection) : NotesNewsletter`,collection 可為 null。
- 存取屬性用的是 getter/setter 方法:`isDoScore()` / `setDoScore(flag)`、`isDoSubject()` / `setDoSubject(flag)`、`getSubjectItemName()` / `setSubjectItemName(name)`。注意 getter 帶 `is`、setter 不帶(`setDoScore`,不是 `setIsDoScore`)。
- **預設值的坑**:SSJS 的 `IsDoScore` 頁寫**預設 false**;Java 的 `DoScore` 頁卻寫**預設 true**。同一個屬性、兩份官方文件對不上。別賭——自己設。
- 其餘跟 Java 一樣:回的 Document 只在記憶體、要自己 `save()` / `send()`;`IsDoScore` 只對 `formatMsgWithDoclinks` 的輸出有效、而且 collection 要排序過;目標 DB 要有 default view。
- 這是**後端**工作:從排程 agent 跑,不要塞進 XPages 的 request(partial refresh)裡。

---

## 怎麼在 SSJS 建與設定

`Newsletter` 在 SSJS 的 `Domino` library 裡,[官方 class 頁](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Newsletter.html)把它描述成「Document or set of documents that contains information from, or links to, several other documents.」,並說要用 `createNewsletter in Session` 搭一個 `DocumentCollection` 建——你不會去 `new` 它。

```javascript
var dc:NotesDocumentCollection = db.FTSearch("status = \"open\"", 0);
var news:NotesNewsletter = session.createNewsletter(dc);

news.setSubjectItemName("Subject");  // 每份文件拿哪個 item 當標題
news.setDoSubject(true);
news.setDoScore(true);               // 想要相關度分數就明確打開（見下）
var msg:NotesDocument = news.formatMsgWithDoclinks(db);
msg.appendItemValue("Form", "Memo");
msg.appendItemValue("Subject", "Open tickets digest");
msg.send(false, session.getUserName());   // ← 跑到這行才真的寄出
```

跟 Java 完全一樣的岔路:`formatMsgWithDoclinks(db)` 把整個 collection 做成**一封**塞滿 doclink 的彙整;`formatDocument(db, index)`(索引**從 1 起**)一次渲染**一份**,要整批就得自己迴圈。選哪個,看收件人該收到一封彙整還是每份各一封。

## SSJS 的方法命名:getter 帶 is、setter 不帶

這組屬性在 SSJS 的 class 頁上列為 `IsDoScore`、`IsDoSubject`、`SubjectItemName`,但實際存取是方法式的,簽名很容易記錯:

| 屬性 | getter | setter |
|---|---|---|
| IsDoScore | `isDoScore() : boolean` | `setDoScore(flag:boolean) : void` |
| IsDoSubject | `isDoSubject() : boolean` | `setDoSubject(flag:boolean) : void` |
| SubjectItemName | `getSubjectItemName() : string` | `setSubjectItemName(name:string) : void` |

注意兩件事:布林屬性的 getter 是 `is` 開頭(`isDoScore`),但 setter **沒有** `Is`(是 `setDoScore`,不是 `setIsDoScore`);而 `SubjectItemName` 是一般的 `get` / `set`。`SubjectItemName` 官方沒標預設值,所以別假設是 `"Subject"`,要明確設——而且官方明寫「必須在呼叫 `formatMsgWithDoclinks` 之前,把 `SubjectItemName` 和 `IsDoSubject` 都設好」。

## 那個對不上的預設值

這是這篇真正想標記的地方。`IsDoScore` 決定彙整信裡要不要放每份文件的相關度分數。它的預設值,兩份官方文件寫得不一樣:

- **SSJS**([`IsDoScore` JavaScript 頁](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Newsletter_IsDoScore.html)):legal values 把 **false** 標為 default。
- **Java**(`DoScore` Java 頁):legal values 把 **true** 標為 default。

同一個底層類別、同一個屬性,兩份 reference 給的預設相反。我沒有辦法從文件判定哪個才是 runtime 的真實預設(這得在各自環境實測才算數),但對寫 code 的人來說,結論其實不用等實測就成立:**不要依賴這個預設值。** 反正 `IsDoScore` 只有在「用 `formatMsgWithDoclinks` 且 collection 有排序」時才有意義,你本來就該在那個情境明確 `setDoScore(true)`;其他情境它是 no-op,設不設都一樣。把它當成「要就明講」的旋鈕,這個文件分歧就咬不到你。

(這也是為什麼[那篇 Java `Newsletter`](/domino-news/posts/java-newsletter/) 寫「預設 true」並沒有錯——它照的是 Java 頁。兩邊都如實反映各自的 reference,只是 reference 彼此不一致。)

## 跟 Java 共用、但記得這是後端

其餘行為跟 Java / LotusScript 一致,這裡只點名三個在 XPages 情境特別容易忘的:

1. **不自己 send / save 就什麼都沒發生。** 兩個 format 方法都只在記憶體建一份 Document。SSJS 不會幫你收尾。
2. **目標 DB 要有 default view**,否則 `formatMsgWithDoclinks` / `formatDocument` 會丟「Special database object cannot be located.」。`db` 傳 null 走使用者預設 mail 檔可繞過。
3. **這是後端、不是 request。** 組彙整、寄信屬於排程 agent 的工作;別放進 partial refresh 的事件裡,讓一個使用者按鈕去觸發整批寄信,request thread 不該扛這個。

## 同類別在其他語言

同一個 `Newsletter` 類別:

- **Java / LotusScript**:API 完全一樣,深入版見[那篇 Java `Newsletter`](/domino-news/posts/java-newsletter/)——`createNewsletter`、兩個 format 方法、三個旋鈕、以及「要自己 send」的收尾,一模一樣。唯一跨語言要留心的,就是上面那個 `IsDoScore` 預設值在 Java 文件寫成 true。
- **SSJS 這端的差別**不在功能,而在命名(`isDoScore` / `setDoScore` 這組方法式存取)跟使用情境(後端排程、非 XPages request)。
