---
title: "Java 的 Newsletter:formatDocument 給你一份、formatMsgWithDoclinks 給你一串 doclink"
description: "後端 Java agent 要組一封「摘要信」——每天早上把新進的 support ticket 寄出、把符合某查詢的文件做成每日彙整。Domino 的 Newsletter 類別從一個 DocumentCollection 做這件事,而它剛好只有兩個方向相反的方法:formatDocument(db, n) 渲染「第 n 份」單一文件成一封信;formatMsgWithDoclinks(db) 把整個 collection 變成一份塞滿 doclink 的文件。兩者回的 Document 都只在記憶體——你不自己呼叫 save() 或 send(),什麼都不會存、不會寄。這篇講 createNewsletter、兩個 format 方法、DoScore / DoSubject / SubjectItemName 三個旋鈕(只對 formatMsgWithDoclinks 有效、DoScore 還要 collection 排序過),以及目標資料庫要有 default view 的坑。"
pubDate: 2026-12-02T07:30:00+08:00
lang: zh-TW
slug: java-newsletter
tags:
  - "Java"
sources:
  - title: "Newsletter class (Java)(從 DocumentCollection createNewsletter、兩個 format 方法)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESNEWSLETTER_CLASS_JAVA.html"
  - title: "formatMsgWithDoclinks (Newsletter - Java)(一份文件、連到 collection 每份文件)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMATMSGWITHDOCLINKS_METHOD_JAVA.html"
  - title: "formatDocument (Newsletter - Java)(渲染第 n 份、索引從 1 起)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMATDOCUMENT_METHOD_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass: "Newsletter"
apiLang: "java"
cover: "/covers/java-newsletter.webp"
coverStyle: "low-poly-3d"
---

後端 Java agent 要組一封**摘要信**:把昨晚新進的 support ticket 寄出、把符合某查詢的文件做成每日彙整、一封「這週有哪些變動」的整理。Domino 的 [`Newsletter`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESNEWSLETTER_CLASS_JAVA.html) 類別就是為這件事設計的 —— 官方說它是「Document or set of documents that contains information from, or links to, several other documents.」。

它是個小類別 —— 兩個方法、四個屬性 —— 但那兩個方法方向相反,而你要做的決定就是選哪一個。`formatDocument(db, n)` 把**一份**文件(collection 裡第 n 份)渲染成一封信;`formatMsgWithDoclinks(db)` 把**整個 collection** 變成一份塞滿 doclink 的文件,也就是真正的「電子報」。選錯,你要嘛該寄一封彙整卻變成每份文件各寄一封,要嘛該逐份渲染卻只拿到一份彙整。

而且兩者共用一個該先講的坑:它們回的 Document 只在記憶體裡。**你不自己呼叫 `save()` 或 `send()`,什麼都不會存、也不會寄出去。**

---

## 建一個:從 collection createNewsletter

`Newsletter` 在 Session 上建,吃你要收進去的那批文件:

```java
DocumentCollection dc = db.FTSearch("status = \"open\"", 0);
Newsletter news = session.createNewsletter(dc);
```

`createNewsletter` 吃「The documents that you want included in the newsletter. Can be null.」—— collection 可以是空的 / null,只是一封空彙整沒什麼用。注意它是 **Session** 的方法,不是 `Newsletter` 的建構子;你永遠不會 `new Newsletter()`。

## formatMsgWithDoclinks:一串連結的彙整

這個才是做出真正電子報的方法。[`formatMsgWithDoclinks(Database db)`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMATMSGWITHDOCLINKS_METHOD_JAVA.html) 回「A document that contains a link to each document in the newsletter collection.」—— 一份輸出文件、collection 裡每一員一個 doclink,建在 `db` 裡。

```java
Newsletter news = session.createNewsletter(dc);
news.setSubjectItemName("Subject");   // 每份文件用哪個 item 當標題
news.setDoSubject(true);
news.setDoScore(true);                // 只在 collection 排序過時才有意義
Document msg = news.formatMsgWithDoclinks(db);
msg.appendItemValue("Form", "Memo");
msg.appendItemValue("Subject", "Open tickets digest");
msg.send(false, session.getUserName());   // ← 跑到這行才真的寄出
```

那份文件的 Body 可以放(依官方):資料庫檔名、每份文件的連結、相關度分數(collection 有排序且 `DoScore` 打開時)、每份文件的 subject(`DoSubject` 打開且 `SubjectItemName` 有設時),以及產生這個 collection 的查詢。這是一封幫你組好的彙整信。

## formatDocument:照編號渲染單一文件

另一個方法是渲染個別文件。[`formatDocument(Database db, int index)`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMATDOCUMENT_METHOD_JAVA.html) 回「A document in db, containing a rendering of the nth document in the collection.」—— 內容放進 Body item。索引是**從 1 起算**:「Use 1 to indicate the first document in the collection.」。

所以 `formatDocument` 一次一份。要用它渲染整個 collection 就得迴圈:

```java
for (int j = 1; j <= dc.getCount(); j++) {
    Document doc = news.formatDocument(db, j);   // 索引從 1 起
    doc.appendItemValue("Form", "Memo");
    doc.send(false, session.getUserName());      // 每份文件各寄一封
}
```

這就是那個岔路:`formatMsgWithDoclinks` = 整批一封彙整;`formatDocument` 迴圈 = 每份文件各一封渲染信。依收件人該收到什麼來選。

## DoScore / DoSubject / SubjectItemName:只給彙整用的旋鈕

這三個屬性決定 `formatMsgWithDoclinks` 在 body 放什麼。**它們對 `formatDocument` 無效** —— 每一頁官方文件都明寫這點。其中兩個還有「沒滿足就悄悄失效」的前提:

- [`DoScore`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOSCORE_PROPERTY_JAVA.html)(`isDoScore` / `setDoScore`,預設 **true**)——「indicates if the newsletter includes the relevance score for each document.」。但它「applies only to newsletters with sorted collections」——「If a newsletter collection is unsorted, this property has no effect.」。相關度分數要 collection 有排序才有(官方舉的例子就是來自 `FTSearch` 的 collection);沒排序的 collection,`DoScore` 不起作用。
- `DoSubject`(`isDoSubject` / `setDoSubject`,預設 **true**)—— 每份文件放一行 subject,但「must be used in conjunction with the SubjectItemName property.」。沒設 `SubjectItemName`,`DoSubject` 就沒作用。
- `SubjectItemName`(`setSubjectItemName`)——「the name of the item on the documents of a newsletter that contains the text」,也就是要拿哪個 item 當每份文件的 subject。官方**沒有標示預設值**,所以別假設是 `"Subject"`,明確設它。

而且順序是有意義的:「You must set both SubjectItemName and IsDoSubject before calling FormatMsgWithDoclinks.」。先設旋鈕、再呼叫方法 —— 跟 `Registration` 一樣的「屬性先設再呼叫」節奏。

## 兩個坑

1. **什麼都不會自己寄或存。** 兩個方法都只在記憶體建出一份 Document。官方寫得很直接:「If you want to save the rendered document, you must explicitly call the save method」以及「If you want to mail the rendered document, you must explicitly call the send method.」。忘了 `send()` / `save()`,你的 agent 跑得乾乾淨淨、不報錯、什麼也沒寄。
2. **目標資料庫要有 default view。** `formatDocument` 把輸出建在 `db`,`db` 沒有 default view 就會出 `Notes error: Special database object cannot be located.`。寄到使用者自己的 mail 檔(`db` 傳 `null` 用預設 mail 資料庫)可繞過;把 newsletter 文件建在任意一個 NSF 就不行。

## 同類別在其他語言

同一個 `Newsletter`:

- **LotusScript**:`NotesNewsletter`,用 `session.CreateNewsletter(collection)` 建,一樣的 `FormatDocument` / `FormatMsgWithDoclinks`、一樣的 `DoScore` / `DoSubject` / `SubjectItemName`,一樣「結果要自己 Save 或 Send」。不用 recycle。
- **SSJS / XPages**:`session.createNewsletter()` 也在,但組彙整、寄信是後端的事 —— 你會從排程 agent 跑它,不會從 XPages 請求裡跑,寄信路由也該留在 server。
- **Java 專屬的**不是 API(方法共用),而是場景:一支排程 Java agent 跑 `FTSearch`、把命中包成 `Newsletter`、寄一封彙整,正是這個類別的用途。只要記得那個岔路(`formatMsgWithDoclinks` 彙整 vs `formatDocument` 逐份)、`DoScore` 要 collection 排序過,還有結果要你呼叫 `send()` 才會送出去。
