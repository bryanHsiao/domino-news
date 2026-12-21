---
title: "從 SSJS 盤點 view 的欄位設計:field 欄的 Formula 是空字串,formula 欄的 ItemName 是 $1"
description: "想從 XPages 後端用 SSJS 把一個 view 的欄位設計讀出來做盤點(哪幾欄是欄位、哪幾欄是公式、排序怎麼設),靠 NotesViewColumn 這個類別,用 View.getColumns() 取。這篇講讀設計時會絆人的點:一欄可能是『欄位』『簡單函式』或『公式』三種,IsField 只有純欄位才 true(@Trim(Subject) 算公式、Subject 才算欄位);一個 field 欄的 Formula 回空字串、formula 欄的 Formula 才回公式;而 formula 欄的 ItemName 不是欄名、是 $1 / $2 這種自動名。所以要知道『這欄顯示什麼』,得先看 IsField 再決定讀 ItemName 還是 Formula。"
pubDate: 2026-12-21T07:30:00+08:00
lang: zh-TW
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-viewcolumn
sources:
  - title: "NotesViewColumn (JavaScript)(Represents a column in a view or folder、透過 getColumns / getColumn 取得)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewColumn.html"
  - title: "Columns (NotesView - JavaScript)(getColumns() : java.util.Vector、元素為 NotesViewColumn、由左到右)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_View_Columns.html"
  - title: "IsField (NotesViewColumn - JavaScript)(是否以欄位值為基礎、Subject 是欄位 @Trim(Subject) 是公式)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewColumn_IsField.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "ViewColumn"
apiLang: "ssjs"
cover: "/covers/ssjs-viewcolumn.webp"
coverStyle: "stained-glass"
---

你接手一個跑了很多年的 NSF,要做遷移前的盤點:這個 view 有幾欄、哪幾欄是直接對欄位、哪幾欄是公式算出來的、排序和分類怎麼設的。手動一欄欄點開 Designer 看很慢,你想從 XPages 後端用 SSJS 把這份「欄位設計」掃出來寫成清單。

掃出來不難,`NotesViewColumn` 都讀得到;難的是**正確解讀**:一欄的來源可能是「欄位」「簡單函式」或「公式」三種,而你拿 `ItemName` 和 `Formula` 兩個屬性去讀時,它們在不同情況下回的東西不一樣——`field` 欄的 `Formula` 是空字串、`formula` 欄的 `ItemName` 是 `$1` 這種沒意義的自動名。沒搞清楚這個,盤點出來的清單會錯。

---

## 重點摘要

- **從 view 取欄位集合。** [`NotesViewColumn`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewColumn.html) 官方「Represents a column in a view or folder.」,存取方式是透過 view 的 `getColumns` / `getColumn`。[`getColumns()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_View_Columns.html) 回 `java.util.Vector`、元素是 `NotesViewColumn`、順序「from left to right」。
- **一欄有三種來源:欄位 / 簡單函式 / 公式。** [`IsField`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewColumn_IsField.html) 只有「純欄位」才 `true`;官方舉例「Subject is a field but @Trim(Subject) is a formula」——只要公式不是單純一個欄名,就算公式、`IsField` 回 `false`。
- **招牌坑:`Formula` 在 field 欄回空字串。** 官方:「If the column is based on a field, this property returns an empty string.」。所以對 field 欄讀 `Formula` 會拿到空字串,不是欄名——欄名要讀 `ItemName`。
- **招牌坑:`ItemName` 在 formula 欄是 `$1` / `$2`,不是欄名。** 官方:公式 / 簡單函式欄的 programmatic name「is a dollar sign followed by a digit or digits -- $1, $2, and so on」。別把它當資料欄位名。
- **所以正確讀法是:先看 `IsField`,再決定讀哪個。** field 欄讀 `ItemName`(= 欄名)、公式欄讀 `Formula`(= 公式);簡單函式(如建立日期)的 `Formula` 回等效公式(如 `@Created`)。
- **其餘盤點常用屬性**:`Title`(欄標題)、`Position`(1 起算、由左到右)、`Width`、`IsSorted`、`IsCategory`、`IsHidden`、`IsResortToView`。

---

## 取得:View.getColumns() 回一個 Vector

從一個開好的 view 拿它的欄位集合:

```javascript
var view:NotesView = database.getView("main");
var cols:java.util.Vector = view.getColumns();   // 元素是 NotesViewColumn、由左到右
var it = cols.iterator();
while (it.hasNext()) {
    var col:NotesViewColumn = it.next();
    print(col.getPosition() + ". " + col.getTitle());
}
```

官方 `getColumns()` 回 `java.util.Vector`,「Each vector element is of type NotesViewColumn.」,而且「The order of objects in the vector corresponds to the order of the columns in the view, from left to right.」。`Position` 也是這個由左到右的順序、從 1 起算。

## 招牌坑:一欄有三種來源,ItemName 和 Formula 各管一種

這是盤點會出錯的核心。Domino 的 view 欄,來源分三種,而你最常用來「知道這欄在顯示什麼」的兩個屬性,只在對應的情況下有意義:

| 欄的來源 | `IsField` | `ItemName` | `Formula` |
|---|---|---|---|
| 欄位(如 `Subject`) | `true` | 欄名(如 `Subject`) | **空字串** |
| 簡單函式(如 Creation Date) | `false` | `$1` / `$2`… | 等效公式(如 `@Created`) |
| 公式(如 `@Trim(Subject)`) | `false` | `$1` / `$2`… | 公式本身 |

兩句官方原文把兩個坑定住:

- `Formula` 在 field 欄:「If the column is based on a field, this property returns an empty string.」——對 field 欄讀 `Formula` 拿到的是空字串。
- `ItemName` 在公式欄:公式 / 簡單函式欄的 programmatic name「is a dollar sign followed by a digit or digits -- $1, $2, and so on」——是自動編號,不是你以為的資料欄位名(而且「The view designer can change the programmatic name.」,設計者還可能改過)。

`IsField` 的判準也要記準:官方「If you specify a column as a formula whose value is the name of a field, the column is considered a field. The formula must contain only the name of the field.」——欄的公式如果**只**是一個欄名,算 field;一旦包了函式(`@Trim(Subject)`),就算 formula、`IsField` 回 `false`。

## 正確的盤點寫法:先問 IsField

既然三種來源各有各的讀法,盤點就要先分流:

```javascript
function describeColumn(col:NotesViewColumn) {
    var title = col.getTitle();                 // 欄標題(可能空)
    if (col.isField()) {
        return title + " ← 欄位 " + col.getItemName();   // field:讀 ItemName
    } else {
        return title + " ← 公式 " + col.getFormula();    // 公式/簡單函式:讀 Formula
    }
}
```

對 field 欄去讀 `getFormula()` 會拿到空字串、對公式欄去讀 `getItemName()` 會拿到 `$1`——兩個都不是你要的。先用 `isField()` 分流,才讀得對。

(簡單函式欄 `IsField` 也是 `false`,所以它會走到「讀 Formula」那一支——官方說它的 `Formula` 回等效公式,例如建立日期欄回 `@Created`,這對盤點其實正好:你會看到它實際算的是什麼。)

## 其他盤點會用到的屬性

一份像樣的欄位清單通常還要這些(都從 class 頁讀得到):

- `getPosition()`——第幾欄(1 起算、由左到右)。
- `isSorted()` / `isCategory()`——是否排序欄 / 分類欄。
- `isHidden()`——是否隱藏欄。
- `isResortToView()`——點欄頭能否切換到別的 view(使用者重排)。
- `getWidth()`——欄寬。

這些多半是唯讀(`IsCategory`、`Position` 官方標 Read-only;`Title`、`Width`、`IsSorted`、`IsHidden` 標 Read-Write)。要注意:這篇講的是**讀設計做盤點**;會不會、以及在什麼情境下寫回 view design 會持久,官方頁沒有明講,本文不涉及。

## 同類別在其他語言

`NotesViewColumn` 是後端類別,三語言共用:

- **LotusScript**:`NotesViewColumn`,透過 `NotesView` 的 `Columns` 屬性取;三種來源與 `ItemName` / `Formula` 的語意相同。
- **Java**:同樣 `getColumns()` 回 `java.util.Vector`;差別是後端 Java 要自己 recycle、方法 `throws NotesException`。
- **SSJS 這端要記住的**:先 `isField()` 分流再讀 `ItemName` / `Formula`,別對 field 欄讀 Formula(空字串)、也別把公式欄的 `ItemName`(`$1`)當欄名。想進一步從 SSJS 讀 view 的資料(而非設計),見 [SSJS 操作 view 那篇](/domino-news/posts/ssjs-view/)。
