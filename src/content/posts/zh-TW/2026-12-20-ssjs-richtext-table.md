---
title: "SSJS 在 rich text 裡做表格:欄數建立時就定死,之後只能加列、顏色走色盤"
description: "在 XPages 後端用 SSJS 往 rich text 塞一張表格,靠 RichTextItem.appendTable 建、RichTextTable 這個類別改。這篇講幾個會絆人的點:表格不是直接 new 出來的,是 appendTable(rows, columns) 建、或用 navigator 以 RTELEM_TYPE_TABLE 取既有的;ColumnCount / RowCount 是唯讀、欄數在建立時就固定、之後只有 addRow 能加列沒有加欄的方法;addRow 的 targetrow 參數 1 是第一列、0 是第一列之前;顏色走 Domino 色盤要配 ColorObject;labels 參數會讓它變成 tabbed 表格。"
pubDate: 2026-12-20T07:30:00+08:00
lang: zh-TW
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-richtext-table
sources:
  - title: "NotesRichTextTable (JavaScript)(Represents a table in a rich text item、ColumnCount / RowCount 唯讀、Style 配 Color)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTable.html"
  - title: "appendTable (RichTextItem - JavaScript)(appendTable(rows, columns[, labels…])、labels 讓它變 tabbed table)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextItem_appendTable.html"
  - title: "addRow (RichTextTable - JavaScript)(addRow([count][, targetrow])、targetrow 1=第一列、0=第一列之前)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTable_addRow.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextTable"
apiLang: "ssjs"
cover: "/covers/ssjs-richtext-table.webp"
coverStyle: "paper-craft"
---

你要在 XPages 後端用 SSJS 組一封通知信、一份報表的內文,裡面要有一張表格。你找 `NotesRichTextTable` 想 new 一個出來——找不到建構子。然後你好不容易建好一張 3 欄的表,想在跑的時候依資料多寡加一欄——也找不到方法。

rich text 的表格模型比你想的死:**表格是從 rich text item 長出來的、欄數在建立那一刻就定死、事後只能加列不能加欄**。這篇把 `RichTextTable` 怎麼建、怎麼改、哪裡會卡在 SSJS 這端講清楚。

---

## 重點摘要

- **不是 new,是 appendTable。** [`RichTextTable`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTable.html) 沒有建構子;官方 LotusScript 類別頁寫得最清楚:「To create a new NotesRichTextTable object, use the AppendTable method」、存取既有的則「use the NotesRichTextNavigator methods in conjunction with the type RTELEM_TYPE_TABLE」。SSJS 這端就是 `rt.appendTable(rows, columns)` 建、navigator 取。
- **欄數建立時定死,之後只能加列。** `ColumnCount` 和 `RowCount` 都唯讀;類別上能動結構的方法只有 `addRow` / `removeRow` / `remove`——**沒有 addColumn**。欄數在 `appendTable` 的 `columns` 參數定下後就不能改。(這是從「ColumnCount 唯讀 + 無加欄方法」推得的結論,官方沒有一句明寫「欄不可改」。)
- **addRow 的 targetrow 很容易記反。** [`addRow`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextTable_addRow.html) 官方:`count` 預設 1;`targetrow` 是「Row after which to add the new rows, where 1 is the first row and 0 means before the first row. Defaults to last row.」——1 是「第一列之後」、0 是「第一列之前」。
- **顏色走 Domino 色盤,配 ColorObject。** `setColor` 收一個 `NotesColorObject`;`Style` 屬性(`TABLESTYLE_*` 常數)控制單色 / 雙色交替,搭 `Color` / `AlternateColor` 用。
- **labels 參數 → tabbed 表格。** [`appendTable`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextItem_appendTable.html) 傳 `labels` 時,「The number of elements must equal the number of rows. Specifying this parameter appends a tabbed table.」——給了 labels 就變成分頁式表格,而且標籤數要等於列數。
- **後端改動**:改完要父 `NotesDocument` 的 `save()` 才落地(見 [XPages 塞 rich text](/domino-news/posts/ssjs-richtextitem/))。

---

## 建立:appendTable 在 item 上,不是 new RichTextTable

表格從 rich text item 長出來:

```javascript
var rt:NotesRichTextItem = doc.getFirstItem("Body");
rt.appendTable(3, 4);   // 3 列 4 欄
```

官方 `appendTable` 的 SSJS 簽名有三種多載:

- `appendTable(rows:int, columns:int)`
- `appendTable(rows:int, columns:int, labels:java.util.Vector)`
- `appendTable(rows:int, columns:int, labels, leftmargin:int, rtpstyles:java.util.Vector)`

`rows`、`columns` 就是列數、欄數。`labels` 給了就變 tabbed(分頁)表格、且元素數要等於列數。`leftmargin` 是左邊界(twips,預設 1440 = 一英吋,567 = 一公分),`rtpstyles` 給固定欄寬 + 每欄樣式(預設自動欄寬)。

要注意:`appendTable` 跟 `appendText` 一樣是往 item 尾端加東西。它當下就把表格結構(幾列幾欄)寫定。

## 招牌坑:欄數定死,之後只能 addRow

這是最容易踩的設計限制。你建了一張 4 欄的表,後來想「依資料加到 5 欄」——沒有方法做這件事。`RichTextTable` 能改結構的方法只有:

| 方法 | 作用 |
|---|---|
| `addRow([count][, targetrow])` | 加列 |
| `removeRow([count][, targetrow])` | 刪列 |
| `remove()` | 刪整張表 |

`ColumnCount`、`RowCount` 都是唯讀屬性——你只能讀,不能設。能加列、卻連一個 addColumn 都沒有,加上 ColumnCount 唯讀,合起來就是:**欄數在 `appendTable` 那一刻定死,整張表的生命週期裡不能變。** 要改欄數,只能把舊表 `remove()`、再 `appendTable` 一張新的。設計資料驅動的表格時,先算好欄數再建。

## addRow:targetrow 的 1 和 0 要記清楚

`addRow` 的兩個參數都可省:

```javascript
// 先用 navigator 定位到表格(表格是物件型,get 系列 OK)
var nav:NotesRichTextNavigator = rt.createNavigator();
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
    var tbl:NotesRichTextTable = nav.getFirstElement();
    tbl.addRow(2);        // 在最後面加 2 列(targetrow 省略 = 最後一列)
    tbl.addRow(1, 0);     // 在第一列「之前」插 1 列
}
```

官方對 `targetrow` 的定義很容易記反:「1 is the first row and 0 means before the first row」。`addRow(1, 1)` 是在**第一列之後**插、`addRow(1, 0)` 才是插到**最前面**。省略時預設加在最後一列。`count` 省略預設 1。

(取表格用的是 navigator 的 `getFirstElement` / `getNextElement`,因為表格是物件型元素——這條界線在 [navigator / range 那篇](/domino-news/posts/ssjs-richtext-navigator/)講過:物件型走 get,文字才走 range。)

## 顏色與樣式:Style + Color + AlternateColor

表格的配色是三個東西搭著用:`Style`(整體色彩樣式)、`Color`(主色)、`AlternateColor`(交替色)。`Style` 收 `TABLESTYLE_*` 常數:官方 JS 頁明寫「新表的預設樣式是 `TABLESTYLE_NONE`」,另有 `TABLESTYLE_SOLID`(整表單色)、`TABLESTYLE_ALTERNATINGROWS`(逐列交替)、`TABLESTYLE_ALTERNATINGCOLS`(逐欄交替)等。(這些常數的底層整數值—— NONE=0、ALTERNATINGCOLS=4、ALTERNATINGROWS=5、SOLID=8 ——出自 LotusScript 常數清單;JS 屬性頁只列名稱與行為,一般程式碼也用名稱不用數字。)顏色跟 rich text 其他地方一樣走 Domino 色盤,`setColor` 收一個 `NotesColorObject`:

```javascript
var color:NotesColorObject = session.createColorObject();
color.setRGB(220, 230, 241);     // 就近對應到 Domino 色號
tbl.setColor(color);
tbl.setStyle(RichTextItem.TABLESTYLE_SOLID);
```

(顏色為什麼不是 RGB、`setRGB` 為什麼回「最接近」的色,見 [SSJS 給 rich text 上格式](/domino-news/posts/ssjs-richtext-style/)。)

## 一段完整範例

建一張兩欄表、填好表頭與第一列資料:

```javascript
var doc:NotesDocument = database.getDocumentByUNID(unid);
var rt:NotesRichTextItem = doc.getFirstItem("Body");

rt.appendTable(2, 2);    // 先建 2 列 2 欄(欄數之後不能改,先算好)

var nav:NotesRichTextNavigator = rt.createNavigator();
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
    var tbl:NotesRichTextTable = nav.getFirstElement();
    tbl.addRow(1);       // 資料多一筆,加一列(欄維持 2)
    print("現在 " + tbl.getRowCount() + " 列 " + tbl.getColumnCount() + " 欄");
}

doc.save();   // 後端改動不 save 不落地
```

要填 cell 內的文字,是另一組操作(把游標移進 cell、用 range 寫),不在這張表的結構方法裡——記得文字一律走 range、不走 navigator 的 get。

## 同類別在其他語言

`RichTextTable` 是後端類別,三語言共用:

- **LotusScript**:`NotesRichTextTable`,`AppendTable` / `AddRow` 等 PascalCase;語意相同(欄數建立時定死、只能加列)。
- **Java**:同樣 `appendTable` 建、navigator 取;差別是後端 Java 要自己 recycle、方法 `throws NotesException`,且 `get*` 回 `Base` 要 cast 成 `RichTextTable`。
- **SSJS 這端要記住的**:沒有建構子(走 `appendTable`)、`ColumnCount` 唯讀、`addRow` 的 `targetrow`(1=第一列後、0=第一列前)、顏色配 `ColorObject`。
