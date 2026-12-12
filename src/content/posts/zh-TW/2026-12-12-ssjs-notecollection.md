---
title: "SSJS 的 NoteCollection:Select 條件是用 setSelectXxx() 方法開的,而且一樣要先 buildCollection"
description: "XPages 的後端工具偶爾要盤點一個庫有哪些設計元件、或把特定的 form / view 連資料一起選出來做選擇性 DXL 匯出——這要用 NoteCollection,它連設計 note 都選得到,不像 DocumentCollection 只給文件。SSJS 一樣從 database.createNoteCollection(selectallflag) 建。這篇講 SSJS 這端要盯的三件事:class 頁把 Select* 列為 read-write 屬性,但實際是用 setSelectForms()/isSelectForms() 這組方法存取(官方範例自己就這樣寫);一樣是兩步驟——先設 Select 旗 / SelectionFormula / SinceTime,再呼叫 buildCollection(),不 build 就是空的;走訪時 getNextNoteID(noteid) 要把目前這個 id 傳進去,不是無參數。"
pubDate: 2026-12-12T07:30:00+08:00
lang: zh-TW
slug: ssjs-notecollection
tags:
  - "SSJS"
sources:
  - title: "NotesNoteCollection (JavaScript)(設計+資料元件、Select* 讀寫屬性、SelectionFormula / SinceTime、從 createNoteCollection 建)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_NoteCollection.html"
  - title: "createNoteCollection (Database - JavaScript)(selectallflag:boolean 一次全選/全不選)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_createNoteCollection.html"
  - title: "getFirstNoteID / getNextNoteID (NoteCollection - JavaScript)(getNextNoteID 要傳當前 id、沒有下一個回長度 0 字串)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_NoteCollection_getFirstNoteID.html"
relatedJava: []
relatedSsjs: []
coversClass: "NoteCollection"
apiLang: "ssjs"
cover: "/covers/ssjs-notecollection.webp"
coverStyle: "collage"
---

`DocumentCollection` 只選得到資料文件。但 XPages 的後端工具偶爾要的不只是文件:盤點一個庫有哪些設計元件、把特定的 form / view **連資料一起**選出來做選擇性 DXL 匯出、或「只要建立時間在某天之後的那些 note」。這要用 `NoteCollection`——官方定義「Represents a collection of Domino design and data elements in a database.」,**連設計 note 都選得到**。

SSJS 一樣從 `database.createNoteCollection()` 建,用法跟 LotusScript / Java 同一套節奏。所以這篇不重講它的全貌([Java 篇](/domino-news/posts/java-notecollection/)已經把兩步驟模型、selectAllDesignElements、SelectionFormula 跟 SinceTime 的差別講過了)。這篇只講 SSJS 這端你要自己盯的三件事。

---

## 重點摘要

- SSJS 一樣用 [`database.createNoteCollection(selectallflag)`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_createNoteCollection.html) 建,簽名 `createNoteCollection(selectallflag:boolean) : NotesNoteCollection`;參數官方寫「Sets all the "Select" note collection properties true or false.」——`false` 是「先全不選、之後 opt-in」,`true` 是「先全選」。
- **Select 條件在 SSJS 是用方法存取。** class 頁把 `SelectForms`、`SelectViews`、`SelectDocuments`… 列為 **read-write 屬性**,但你實際是用 `setSelectForms(true)` 這組 setter 方法開——HCL 官方範例自己就是這樣寫的。
- **一樣兩步驟:先設條件、再 `buildCollection()`。** 官方明寫「You must build the collection before it is usable.」。忘了 build,collection 永遠 0 筆。
- **走訪的招牌坑:`getNextNoteID(noteid)` 要把目前這個 id 傳進去**,不是無參數的。照 `getNextDocument()` 的習慣寫會錯。
- 這是**後端 / 設計期**的工作:做設計盤點、選擇性 DXL 匯出、依建立時間批次處理時用它,從排程 agent 或管理工具跑,不塞進 partial refresh。

---

## 怎麼在 SSJS 建與設定

`createNoteCollection(selectallflag)` 建一個空殼,`selectallflag` 決定起手是「全選」還是「全不選」。接著開你要的 Select 條件——這裡是 SSJS 的第一個重點:

```javascript
var nc:NotesNoteCollection = db.createNoteCollection(false);  // 先全不選
nc.setSelectForms(true);        // 要 form
nc.setSelectViews(true);        // 要 view
nc.setSelectDocuments(true);    // 也要資料文件
nc.buildCollection();           // ← 編譯，沒這行 collection 不能用
```

[class 頁](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_NoteCollection.html)把 `SelectForms`、`SelectViews`、`SelectDocuments`、`SelectAgents`、`SelectFolders`、`SelectImageResources` 這一長串都列為 **read-write 屬性**,看起來像是直接賦值的屬性。但在 SSJS 的實際存取是方法式的:布林屬性用 `setSelectForms(true)` 這類 setter 開;`SelectionFormula`(字串)用 `setSelectionFormula(...)`;`SinceTime`(一個 `NotesDateTime`)用 `setSinceTime(...)`。這不是文件矛盾,而是 SSJS reference 列屬性名、存取走對應的 setter 方法——HCL 自己在 `createNoteCollection`、`buildCollection` 的官方範例裡,就是寫 `nc.setSelectDocuments(true)`。照屬性名直接 `nc.SelectForms = true` 去寫才是錯的。

要一次開一大票設計旗,用 `selectAllDesignElements(true)`,不用一個一個設。

## 兩步驟:先設條件、再 buildCollection

這是用這個類別的核心節奏,SSJS 也不例外。[`buildCollection()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_NoteCollection_buildCollection.html)(SSJS 簽名 `buildCollection() : void`)官方寫得很白:「You must build the collection before it is usable.」,而且「The built collection contains the database notes determined by the current values of SelectionFormula, SinceTime, and the Select properties.」——**build 的那一刻,才把當下的條件結算成實際的 note。** 忘了這行,症狀就是「collection 永遠 0 筆」。要重設條件重選,用 `clearCollection()` 再重設、重 build。

兩個官方細節值得記:初始時「SelectionFormula and SinceTime select all notes」(不設就是全選);而 `SinceTime` 篩的是**建立時間**不是修改時間,別誤用。

## 招牌坑:getNextNoteID 要把當前 id 傳進去

走訪的寫法跟 `getNextDocument()` 不一樣。`getFirstNoteID()` 無參數、回第一個 note id 字串;但 [`getNextNoteID(noteid)`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_NoteCollection_getFirstNoteID.html) **要你把「目前這個 id」當參數傳進去**,它才回下一個:

```javascript
var id:string = nc.getFirstNoteID();
while (id.length() > 0) {                  // 沒下一個時回「長度 0 的字串」
  var doc:NotesDocument = db.getDocumentByID(id);   // note id → 文件
  // …處理 doc…
  id = nc.getNextNoteID(id);               // ← 要把當前 id 傳回去
}
```

官方兩個細節:`getNextNoteID` 頁寫「If no next note exists, this method returns a string of length 0.」(用長度 0 判斷結束,不是 null),以及「This method throws an exception if the parameter is an invalid note ID.」(傳錯 id 會丟例外)。如果照 `getNextDocument()` 的習慣把它當無參數呼叫,根本錯——這個坑在把既有迴圈改寫成 SSJS 時最常中。

## 後端、不是 request

拿到的是 note id 字串,用 `database.getDocumentByID(id)` 變回 `Document`。一個常見下游:`NoteCollection` 很適合當**選擇性 DXL 匯出**的輸入——精準選出「這些設計 + 這些資料」再交給 DxlExporter。

這類工作在 XPages 要擺對位置:設計盤點、整庫 DXL 匯出、依建立時間批次處理,屬於**後端 / 設計期**的工具——從排程 agent、建置工具或管理頁去跑,別把「掃整個庫再 build」塞進一個 partial refresh 事件裡讓 request thread 扛。

## 同類別在其他語言

同一個 `NoteCollection`:

- **Java / LotusScript**:API 完全一樣,深入版見 [Java 篇](/domino-news/posts/java-notecollection/)——兩步驟、`SelectionFormula`、`SinceTime`、以及一樣 `getNextNoteID` 要傳當前 id。DXL 匯出/匯入本身的坑見 [DXL exporter / importer 那篇](/domino-news/posts/java-dxl-exporter-importer/)。
- **SSJS 這端的差別**不在功能,而在存取形式(Select* 屬性走 `setSelectXxx()` setter 方法)跟使用情境(後端 / 設計期工具,非 XPages request)。
