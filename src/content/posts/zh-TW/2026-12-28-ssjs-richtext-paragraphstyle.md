---
title: "SSJS 給 rich text 設段落和 tab：文件上的 (int) 是 Java 寫法，getTabs 回的是 Java Vector"
description: "在 XPages 後端用 SSJS 的 NotesRichTextParagraphStyle 設邊界、對齊、行距和 tab 停點，用 NotesRichTextTab 讀停點。這篇講 SSJS 這端要注意的地方：setTab 頁的範例「(int)(RULER_ONE_INCH * 0.75)」是 Java 的轉型語法，JavaScript 要取整數得用 Math.round；setter 參數標的是 int，算出非整數時官方沒說會怎樣；getTabs 的型別寫 any，實際回傳 java.util.Vector，要用 size()／elementAt() 走；停點設在樣式上，文字裡的 tab 字元另外用 addTab 插。"
pubDate: 2026-12-28T07:30:00+08:00
lang: zh-TW
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-richtext-paragraphstyle
sources:
  - title: "NotesRichTextParagraphStyle (JavaScript)（Represents rich text paragraph attributes、屬性與方法清單）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle.html"
  - title: "setTab (NotesRichTextParagraphStyle - JavaScript)（setTab(position:int, type:int)、頁面同時出現「RULER_ONE_INCH * 0.75」與「(int)(RULER_ONE_INCH * 0.75)」）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle_setTab.html"
  - title: "Tabs (NotesRichTextParagraphStyle - JavaScript)（getTabs() : any、回傳 java.util.Vector of RichTextTab）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle_Tabs.html"
  - title: "NotesRichTextTab (JavaScript)（Position、Type 唯讀、clear）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTab.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextParagraphStyle"
  - "RichTextTab"
apiLang: "ssjs"
cover: "/covers/ssjs-richtext-paragraphstyle.webp"
coverStyle: "ligne-claire"
---

你在 XPages 做一個「產生會議紀錄」的按鈕，SSJS 要往文件的 Body 寫兩種段落：一段縮排的決議事項，一段用 tab 對齊的出席名單。官方 `setTab` 頁有一句範例「`(int)(RULER_ONE_INCH * 0.75)`」，你照抄進 SSJS，才發現 JavaScript 沒有這種寫法。

原因很簡單：`(int)` 是 Java 的轉型語法，Java 版的 `setTab` 頁有一模一樣的句子，看起來是從那邊搬過來的。這篇整理 SSJS 寫段落樣式和 tab 停點時，哪些地方要用 JavaScript 的方式處理。段落樣式本身的概念見 [LotusScript 那篇](/domino-news/posts/notes-rich-text-paragraph-style/)，Java 版見 [Java 那篇](/domino-news/posts/java-richtext-paragraphstyle/)。

---

## 重點摘要

- **建立和套用。** 用 `session.createRichTextParagraphStyle()` 建，用 `rt.appendParagraphStyle(ps)` 套上。[`NotesRichTextParagraphStyle`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle.html) 可寫的屬性（邊界、對齊、間距、分頁）都是 `int`，getter／setter 成對；`Tabs` 唯讀。
- **`(int)` 是 Java 寫法。** [`setTab`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle_setTab.html) 頁（`setTabs` 頁也一樣）同時寫了「RULER_ONE_INCH * 0.75」和「(int)(RULER_ONE_INCH * 0.75)」。後者是 Java 的轉型，JavaScript 沒有這種語法；要整數就用 `Math.round()`。
- **算出非整數時，官方沒說會怎樣。** setter 參數標的是 `int`，一英吋乘 0.75 剛好是 1080，但一公分乘 0.5 是 283.5。先自己取整數，就不用猜它怎麼處理小數。
- **getTabs 回的是 Java Vector。** [`Tabs`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextParagraphStyle_Tabs.html) 頁的語法寫 `getTabs() : any`，回傳值說明是 `java.util.Vector`。照官方型別用 Java `Vector` 的 `size()` 和 `elementAt(i)` 走最穩。
- **停點和 tab 字元要搭配。** 停點用 `setTab`／`setTabs` 設在樣式上，文字裡的 tab 字元用 `rt.addTab()` 插。

---

## 建立和套用

```javascript
var ps:NotesRichTextParagraphStyle = session.createRichTextParagraphStyle();
ps.setLeftMargin(RichTextParagraphStyle.RULER_ONE_INCH);   // 左邊界一英吋
rt.appendParagraphStyle(ps);   // 先套樣式
rt.appendText("決議事項……");   // 後面的文字才吃到
```

`appendParagraphStyle` 頁的說明是「Text following the paragraph style is rendered using the attributes of that paragraph style.」套上之後，後面寫的文字都用這組設定，直到再套另一個樣式。

能設的屬性都是 `int`：`Alignment`（`ALIGN_*`）、三個邊界 `LeftMargin`／`FirstLineLeftMargin`／`RightMargin`（twips）、三個間距 `SpacingAbove`／`SpacingBelow`／`InterLineSpacing`（`SPACING_SINGLE`、`SPACING_ONE_POINT_50`、`SPACING_DOUBLE`）、`Pagination`（`PAGINATE_*`）。常數都掛在 `RichTextParagraphStyle` 上，SSJS 頁的寫法是 `RichTextParagraphStyle.RULER_ONE_INCH`、`RichTextParagraphStyle.TAB_LEFT`。

## 單位是 twips：SSJS 要自己取整數

一英吋是 1440 twips，一公分是 567 twips。SSJS 的邊界屬性頁和 `setTab` 參數說明都寫：

> For example, RULER_ONE_CENTIMETER * 2 for two centimeters or RULER_ONE_INCH * 0.75 for three-quarters of an inch.

但 `setTab`（以及 `setTabs`）頁的 Usage 段又寫了一次，這次是：

> For example, RULER_ONE_CENTIMETER * 2 for two centimeters or (int)(RULER_ONE_INCH * 0.75) for three-quarters of an inch.

`(int)(...)` 是 Java 的轉型，Java 版的 `setTab` 頁有同一句，看起來是一起搬過來的。標準 JavaScript 沒有這種轉型語法，在 SSJS 要整數，用 `Math.round()` 或 `Math.floor()`：

```javascript
var cm = RichTextParagraphStyle.RULER_ONE_CENTIMETER;
ps.setLeftMargin(Math.round(cm * 1.5));   // 850.5 → 851
```

為什麼要取整數：setter 的參數標的是 `int`（例如 `setLeftMargin(value:int)`），但 JavaScript 的數字沒有整數和小數之分。`RULER_ONE_INCH * 0.75` 剛好是 1080，沒問題；`RULER_ONE_CENTIMETER * 1.5` 是 850.5，傳進去會被捨去、四捨五入還是報錯，官方沒有寫。先自己取整數就不用管這件事。

## 停點設在樣式上，tab 字元用 addTab 插

停點決定 tab 跳到哪裡：

- `setTab(position:int, type:int)` 設一個停點。
- `setTabs(count, startpos, interval[, type])` 從 `startpos` 開始，每隔 `interval` 設一個，共 `count` 個。
- `type` 用 `RichTextParagraphStyle.TAB_LEFT`、`TAB_RIGHT`、`TAB_CENTER`、`TAB_DECIMAL`。

光有停點不會分欄，文字之間還要有 tab 字元。插 tab 字元是 `NotesRichTextItem` 的 `addTab()`（或 `addTab(count)`；SSJS 的 addTab 頁語法欄把它誤植成 `addTax(count:int)`），跟停點是兩個不同的東西，細節在 [Java 那篇](/domino-news/posts/java-richtext-paragraphstyle/)講過。

## getTabs：any 型別，實際是 java.util.Vector

[`NotesRichTextTab`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTab.html) SSJS 沒有建立它的方法，只能從 `getTabs()` 拿到。它有兩個唯讀屬性 `getPosition()`、`getType()`，和一個 `clear()` 刪掉自己。

`getTabs()` 的語法寫的是 `any`，但回傳值說明是「A vector of RichTextTab elements representing the tabs in the rich text paragraph style」，型別欄寫 `java.util.Vector`。所以要用 Java `Vector` 的方法走：

```javascript
var tabs:java.util.Vector = ps.getTabs();
for (var i = 0; i < tabs.size(); i++) {
    var t:NotesRichTextTab = tabs.elementAt(i);
    print("停點 " + (i + 1) + "：" + t.getPosition() + " twips，類型 " + t.getType());
}
```

`tabs.length`、`tabs[i]` 是 JavaScript 陣列的寫法；回傳的是 Java 物件，官方沒說 SSJS 會不會幫它轉成陣列，照它的型別用 `Vector` 的方法就不用猜。

要把一個樣式的停點複製到另一個：先 `clearAllTabs()`，再逐一 `setTab(t.getPosition(), t.getType())`。停點的位置不能改，要「改」就是 `clear()` 掉再設新的。

## 完整範例：縮排段落加 tab 對齊的名單

```javascript
var doc:NotesDocument = database.createDocument();
doc.replaceItemValue("Form", "Minutes");
var rt:NotesRichTextItem = doc.createRichTextItem("Body");

// 決議事項：左邊界 1.5 公分
var indent:NotesRichTextParagraphStyle = session.createRichTextParagraphStyle();
indent.setLeftMargin(Math.round(RichTextParagraphStyle.RULER_ONE_CENTIMETER * 1.5));
indent.setFirstLineLeftMargin(Math.round(RichTextParagraphStyle.RULER_ONE_CENTIMETER * 1.5));
rt.appendParagraphStyle(indent);
rt.appendText("一、下季預算維持不變。");
rt.addNewLine();

// 出席名單：姓名、單位兩欄
var cols:NotesRichTextParagraphStyle = session.createRichTextParagraphStyle();
cols.clearAllTabs();
cols.setTab(RichTextParagraphStyle.RULER_ONE_INCH * 2, RichTextParagraphStyle.TAB_LEFT);
rt.appendParagraphStyle(cols);

var people = [["王小明", "資訊部"], ["李小華", "財務部"]];
for (var i = 0; i < people.length; i++) {
    rt.appendText(people[i][0]);
    rt.addTab();                 // 跳到 2 英吋的停點
    rt.appendText(people[i][1]);
    rt.addNewLine();
}

doc.save();
```

`LeftMargin` 是「除了第一行以外」的左邊界，第一行由 `FirstLineLeftMargin` 控制，所以要讓整段的左邊界一致，兩個都要設。`people` 是 JavaScript 陣列，可以用 `.length`；`getTabs()` 回的 Java `Vector` 才要用 `size()`。`addNewLine()` 不帶參數時預設換成新段落，樣式會延續到下一次 `appendParagraphStyle`。

## 同類別在其他語言

- **LotusScript**：`NotesRichTextParagraphStyle`／`NotesRichTextTab`，屬性直接賦值，`Tabs` 是陣列。見 [LotusScript 那篇](/domino-news/posts/notes-rich-text-paragraph-style/)。
- **Java**：`RichTextParagraphStyle`／`RichTextTab`，小數倍 twips 要 `(int)` 轉型，`getTabs()` 元素要 cast，物件要 recycle。見 [Java 那篇](/domino-news/posts/java-richtext-paragraphstyle/)。
- **SSJS 這端要記住的**：文件上的 `(int)` 改用 `Math.round()`、`getTabs()` 用 `size()`／`elementAt()` 走、停點要搭配 `addTab()`，改完 `doc.save()`。字元格式（粗體、顏色）見 [SSJS 給 rich text 上格式](/domino-news/posts/ssjs-richtext-style/)。
