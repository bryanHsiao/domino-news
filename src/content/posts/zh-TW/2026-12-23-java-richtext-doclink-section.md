---
title: "Java 在 rich text 裡做 doclink 與 section:一個用 appendDocLink 單一參數建、一個用 beginSection/endSection 包夾"
description: "在 Domino 後端 Java 裡,rich text 除了文字和表格,還有兩種結構區塊:doclink(連到文件 / view / 資料庫)和可折疊 section。這篇講 RichTextDoclink 和 RichTextSection 這兩個類別:建立方式不對稱——doclink 用 RichTextItem.appendDocLink,第一個參數同時吃 Document / View / Database 三種;section 用 beginSection + endSection 包夾、而且不能包既有內容。讀取都走 navigator(RTELEM_TYPE_DOCLINK / SECTION)取回再 cast。還有 doclink 的 remove 與 removeLinkage 差在哪、section 的 BarColor 標唯讀卻有 setBarColor 這個文件不一致。"
pubDate: 2026-12-23T07:30:00+08:00
lang: zh-TW
tags:
  - "Java"
slug: java-richtext-doclink-section
sources:
  - title: "RichTextDoclink class (Java)(Represents a doclink、DocUnID / ViewUnID / DBReplicaID、remove / removeLinkage、new with Release 6.5)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTDOCLINK_CLASS_JAVA.html"
  - title: "RichTextSection class (Java)(Represents a collapsible section、BarColor / IsExpanded / Title / TitleStyle、透過 navigator RTELEM_TYPE_SECTION 存取)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTSECTION_CLASS_JAVA.html"
  - title: "RichTextItem class (Java)(appendDocLink / beginSection / endSection 都在此類別上)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTITEM_CLASS_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextDoclink"
  - "RichTextSection"
apiLang: "java"
cover: "/covers/java-richtext-doclink-section.webp"
coverStyle: "low-poly-3d"
---

rich text 裡不只有文字和表格。你在 Domino 後端 Java 要組一封通知信,想塞一個「點了跳到那份訂單」的 doclink;或產一份報告,想把細項收進一個可折疊的 section。這兩種結構區塊各由一個類別代表:`RichTextDoclink` 和 `RichTextSection`。

它們放一起講,是因為**建立方式各走各的、而且都不是你第一眼會猜到的**:doclink 用 `RichTextItem.appendDocLink`,第一個參數一口氣吃 `Document` / `View` / `Database` 三種型別;section 不是 new、也不是 append 一個物件,而是用 `beginSection` + `endSection` 把內容「包夾」起來,而且不能包既有內容。讀回來時兩者又都走 navigator。這篇把這些、加上幾個 Java 這端的細節講清楚。

---

## 重點摘要

- **doclink 用 appendDocLink 建、一個參數吃三型。** [`RichTextDoclink`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTDOCLINK_CLASS_JAVA.html) 沒有建構子;在 [`RichTextItem`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTITEM_CLASS_JAVA.html) 上用 `appendDocLink`,第一個參數 `linkTo` 可傳 `Document`、`View` 或 `Database`——你連到什麼,就決定它是文件連結、view 連結還是資料庫連結。
- **section 用 beginSection / endSection 包夾、不能包既有內容。** `RichTextItem` 的 `beginSection(title, …)` 開頭、`endSection` 收尾,中間 append 的內容就被收進這個可折疊 section。官方 BeginSection 頁明說「You cannot create a section containing existing rich text.」——只能新寫,不能把既有內容框起來。
- **讀取都走 navigator + cast。** 要讀既有的 doclink / section,用 `RichTextNavigator` 配 `RTELEM_TYPE_DOCLINK` / `RTELEM_TYPE_SECTION` 取;Java 這端 `get*` 回 `Base`,要 cast 成 `RichTextDoclink` / [`RichTextSection`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTSECTION_CLASS_JAVA.html)(見 [Java navigator 那篇](/domino-news/posts/java-richtext-navigator/))。
- **doclink 的 remove vs removeLinkage。** `remove()` 把整個 doclink 從 item 移掉;`removeLinkage()` 只拆掉連結、保留 hotspot 文字和格式。要「保留文字但不再是連結」用後者。
- **文件不一致:section 的 `BarColor` 標唯讀,卻有 `setBarColor()`。** 類別頁把 `BarColor` 列為 Read-only,方法清單又有 `setBarColor`——官方頁本身的小矛盾,設色用方法那個。
- **Java 這端**:方法 `throws NotesException`、物件要 recycle、getter 名是 `getDocUnID` / `getViewUnID`(注意是 `UnID`)、`getDBReplicaID`。

---

## doclink:appendDocLink,一個參數吃三型

doclink 在 Java 從 `RichTextItem.appendDocLink` 長出來。官方(LotusScript 的 AppendDocLink 頁講得最完整)的 `linkTo` 第一參數可傳三種型別之一:`Database`、`View` 或 `Document`——「The database, view, or document to which you want to link.」。你連到哪一種,doclink 就是哪一種連結。

```java
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");
rt.appendText("訂單明細:");
rt.appendDocLink(orderDoc, "跳到訂單");   // 連一份文件;第二參數是滑過顯示的 comment
```

`appendDocLink` 常見的形式是 `(linkTo, comment)`,加一個可選的 hotspot 文字(給了就在 rich text 裡變成可點的方框文字)。有一個容易漏的前提:官方說「For this method to work you must set a default view in the database.」——目標資料庫要有預設 view,這個方法才成立。

讀回既有 doclink 的屬性時,用 Java 的 getter(注意大小寫):`getDocUnID()`(目標文件 UNID)、`getViewUnID()`(目標 view UNID)、`getDBReplicaID()`(目標庫 replica ID)、`getServerHint()`、`getDisplayComment()`、`getHotSpotText()`。其中 `HotSpotTextStyle` 是唯讀(只有 getter)。哪個 UNID / replica ID 有值,對應它連到的是文件、view 還是資料庫——不過官方頁並沒有把這三者整理成「三種 doclink」的說法,這是從屬性本身推出來的。

### remove 還是 removeLinkage?

兩個方法差一個字、差很多:

- `remove()`——把整個 doclink 從 rich text item 拿掉,文字也沒了。
- `removeLinkage()`——只拆掉「連結」這件事,**保留 hotspot 文字和格式**。

要「這段字留著、但不再是一個會跳走的連結」,用 `removeLinkage`;要整塊清掉,用 `remove`。

## section:beginSection / endSection 包夾

section 的建立最反直覺:它不是 `new`、也不是 append 一個 section 物件,而是在 `RichTextItem` 上用一對方法把內容**包夾**起來:

```java
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");
rt.beginSection("進階設定");      // 開一個 section,參數是標題
rt.appendText("這些內容會被收進可折疊區塊");
rt.addNewLine(1);
rt.appendText("使用者可以把它收合");
rt.endSection();                 // 收尾
```

`beginSection` 的完整參數(依 LotusScript BeginSection 頁)是 `title` 必填,後面可選 `titleStyle`(一個 `RichTextStyle`)、`barColor`(一個 `ColorObject`)、`expand`(Boolean,預設 `False`,也就是預設收合)。關鍵限制官方寫得很直:「You cannot create a section containing existing rich text.」——你只能 `beginSection` → 寫新內容 → `endSection`,**不能**把 item 裡已經有的內容框成一個 section。要把既有內容變 section,只能重建那段。

讀回既有 section 的屬性:`getTitle()`、`isExpanded()`(可讀可寫)、`getBarColor()`、`getTitleStyle()`。這裡有個官方頁自己的小矛盾:`BarColor` 和 `TitleStyle` 都標 Read-only(只有 getter),但方法清單又有 `setBarColor()` 和 `setTitleStyle()`——要改色 / 改標題樣式,就用那兩個方法,別被屬性的 Read-only 標記困住。

## 讀取:兩者都走 navigator + cast

建立各走各的,但**讀取既有的** doclink / section,走的是同一條路:`RichTextNavigator` 配型別常數。

```java
RichTextNavigator nav = rt.createNavigator();
// 找第一個 section
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_SECTION)) {
    RichTextSection sec = (RichTextSection) nav.getFirstElement();   // 回 Base,cast
    System.out.println("section 標題:" + sec.getTitle());
    sec.recycle();
}
nav.recycle();
```

`get*` 在 Java 回 `Base`,要 cast 成 `RichTextSection` / `RichTextDoclink`;而且這些是後端物件,用完 recycle。型別常數對應 cast 目標:`RTELEM_TYPE_SECTION` → `RichTextSection`、`RTELEM_TYPE_DOCLINK` → `RichTextDoclink`。(文字型別為什麼不能用 `get*`、那個招牌坑在 [Java navigator 那篇](/domino-news/posts/java-richtext-navigator/)。)

## 一段完整範例

產一段內文:先放一個連到訂單文件的 doclink,再把細項收進 section。

```java
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");

rt.appendText("相關訂單:");
rt.appendDocLink(orderDoc, "開啟訂單");    // doclink 連文件
rt.addNewLine(1);

rt.beginSection("明細(可折疊)");           // section 包夾開始
rt.appendText("項目 A … 項目 B … 項目 C");
rt.endSection();                           // 包夾結束

doc.save();                                // 後端改動不 save 不落地
```

doclink 用 append、section 用 begin/end 包夾——兩種結構區塊的建立方式記清楚,就不會拿錯 API。

## 同類別在其他語言

`RichTextDoclink` / `RichTextSection` 是後端類別,三語言共用:

- **LotusScript**:`NotesRichTextDocLink` / `NotesRichTextSection`,`AppendDocLink` / `BeginSection`(PascalCase);屬性名 `DocUNID` / `ViewUNID`(LS 是全大寫 UNID)。語意相同。
- **SSJS / XPages**:方法名 camelCase、不用自己 recycle、不用處理 `NotesException`;其餘(appendDocLink 建 doclink、beginSection 包夾、navigator 讀取)一致。
- **Java 這端要多操心的**:`throws NotesException`、`get*` 回 `Base` 要 cast、recycle,以及 getter 名 `getDocUnID` / `getViewUnID` / `getDBReplicaID` 的大小寫。
