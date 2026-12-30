---
title: "Java 讀 ViewEntry 的欄值：數字是 Double，日期是要自己回收的 DateTime"
description: "在 Domino 後端 Java 用 ViewEntry.getColumnValues() 讀 view 的欄值，拿到的是一個 Vector，裡面的元素官方只列三種型別：Double、DateTime、String。這篇講轉型時會絆人的地方：數字欄是 Double，直接 cast 成 Integer 會丟 ClassCastException；日期欄是 lotus.domino.DateTime，是要自己 recycle 的 Domino 物件；多值欄要當 Vector 處理；常數欄和 @DocNumber 欄的值不會回傳，官方範例每個元素用前都先判 null。另外整理 entry 本身的型別細節：分類列和總計列 getDocument 回 null、getNoteID 回空字串，getPosition 的分隔符是 char。"
pubDate: 2026-12-30T07:30:00+08:00
lang: zh-TW
tags:
  - "Java"
slug: java-viewentry
sources:
  - title: "ViewEntry class (Java)（A view entry describes a row in a view、三種 entry、從 entry 取得的 Document 沒有 ColumnValues）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESVIEWENTRY_CLASS_JAVA.html"
  - title: "ColumnValues (ViewEntry - Java)（elements are Double, DateTime, or String、常數與 UI-only 函式欄不回傳）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COLUMNVALUES_PROPERTY_ENTRY_JAVA.html"
  - title: "ColumnValues (Document - Java)（Take care to treat a column with multiple values as type java.util.Vector）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COLUMNVALUES_PROPERTY_JAVA.html"
  - title: "recycle (Java)（recycle() 與 recycle(Vector)、在建立物件的同一條執行緒回收）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_RECYCLE_METHOD_JAVA.html"
  - title: "Document (ViewEntry - Java)（非文件 entry 回 null、文件在 entry 建立後被刪也回 null）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENT_PROPERTY_ENTRY_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "ViewEntry"
apiLang: "java"
cover: "/covers/java-viewentry.webp"
coverStyle: "art-deco"
---

你寫了一支 Java agent，要把「Orders」view 裡每張訂單的數量加總。數量那欄在 view 裡顯示成 3、12、40，看起來是整數，於是你寫 `(Integer) cols.elementAt(2)`，一跑就丟 `ClassCastException`。

原因是 `ViewEntry.getColumnValues()` 回的 Vector 裡，數字是 `Double`。日期也不是 `java.util.Date`，而是 `lotus.domino.DateTime`，一個要自己回收的 Domino 物件。走訪和效能設定在 [Java 的 ViewNavigator 那篇](/domino-news/posts/java-viewnavigator/)講過，這篇專講欄值拿出來之後，在 Java 裡該怎麼轉型。

---

## 重點摘要

- **官方只列三種元素型別。** [`ColumnValues`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COLUMNVALUES_PROPERTY_ENTRY_JAVA.html) 頁寫「elements are Double, DateTime, or String」。數字欄是 `Double`，cast 成 `Integer` 會丟 `ClassCastException`；要整數就 `((Double) o).intValue()`。
- **日期是 Domino 物件。** `DateTime` 跟 `Document`、`ViewEntry` 一樣是 `lotus.domino` 的物件，用完要 `recycle()`。要轉成 Java 的日期用 `toJavaDate()`。
- **多值欄當 Vector 處理。** ViewEntry 這頁沒提，但 `Document.getColumnValues()` 頁寫了「Take care to treat a column with multiple values as type java.util.Vector.」，用 `instanceof` 先判斷比較保險。
- **有些欄拿不到值。** 欄值由常數或 `@DocNumber` 這類 UI-only 函式決定時，「A column value is not returned」。官方範例每個元素用前都先判 `!= null`。
- **entry 本身也要分型別。** 分類列和總計列的 [`getDocument()`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DOCUMENT_PROPERTY_ENTRY_JAVA.html) 回 `null`，`getNoteID()`、`getUniversalID()` 回空字串。

---

## getColumnValues 的元素：官方列了三種型別

`ColumnValues` 屬性頁的資料型別寫的是：

> java.util.Vector; elements are Double, DateTime, or String

所以拿到欄值後，先用 `instanceof` 判斷型別再轉：

```java
java.util.Vector cols = entry.getColumnValues();
Object qty = cols.elementAt(2);              // Vector 從 0 數，這是第 3 欄

if (qty instanceof Double) {
    int n = ((Double) qty).intValue();       // 不能 (Integer) qty
}
```

Vector 的 index 跟欄位位置差一：`elementAt(2)` 是第 3 欄。這跟 `View.getColumns()` 的換算一樣，細節見 [Java 改 view 欄位設計那篇](/domino-news/posts/java-viewcolumn/)。官方範例印欄號時也是寫 `"Column " + (i+1)`。

字串欄回 `String`，可以直接用。比較要注意的是數字和日期。

## 數字是 Double

官方列的元素型別裡，數字只有 `Double` 一種，所以 view 裡顯示成 3、12、40 的欄，拿回來也是 `Double`。直接 `(Integer) o` 是把一個 `Double` 物件轉成 `Integer`，在 Java 裡一定丟 `ClassCastException`。要整數就呼叫 `Double` 的 `intValue()`，要四捨五入就 `Math.round(((Double) o).doubleValue())`。

如果你不想記住是哪一種數字型別，也可以轉成 `Number`：`((Number) o).intValue()`。`Double` 是 `Number` 的子類別，這樣寫比較不怕型別變動。

## 日期是要回收的 DateTime

日期欄的元素是 `lotus.domino.DateTime`，不是 `java.util.Date`。它跟 `Document`、`ViewEntry` 一樣代表 Domino 後端的物件，所以 [`recycle`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_RECYCLE_METHOD_JAVA.html) 的規則對它一樣適用：Java 的 garbage collection 只回收 Java 這端的小物件，後端的記憶體要你 `recycle()` 才會釋放。

```java
Object d = cols.elementAt(1);
if (d instanceof DateTime) {
    DateTime dt = (DateTime) d;
    java.util.Date when = dt.toJavaDate();   // 轉成 Java 的 Date
    // …用 when…
    dt.recycle();                            // 用完就收
}
```

官方 recycle 頁還有一個 `recycle(java.util.Vector objects)`，說明是「the vector contains the Domino Objects to be recycled」。欄值 Vector 裡混了 `Double` 和 `String`，丟進去會怎樣官方沒寫，所以我在迴圈裡逐個收 `DateTime`。

recycle 頁另一句「Recycling a parent recycles all the children.」看起來可以拿來省事，但欄值裡的 `DateTime` 算不算 entry 的 child，官方沒有寫。走大 view 時別依賴它，自己收比較穩。迴圈裡的 recycle 順序見 [Java 的 recycle 那篇](/domino-news/posts/java-recycle-memory/)。

## 多值欄和拿不到的值

**多值欄。** ViewEntry 的 `ColumnValues` 頁只列三種型別，沒提多值。[`Document.getColumnValues()`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_COLUMNVALUES_PROPERTY_JAVA.html) 頁則明寫「Take care to treat a column with multiple values as type java.util.Vector.」。兩個方法讀的是同一種 view 欄值，所以我把同樣的處理套在 ViewEntry 上：判斷到 `instanceof java.util.Vector` 就逐項取，裡面的元素再照上面三種型別處理。Document 頁的元素型別寫的是 `Object`，沒有限定三種，這也表示 ViewEntry 頁那份清單不一定完整。

**拿不到的值。** 兩頁都寫，欄值由下面兩種東西決定時不會回傳：

- 含 UI-only 函式的公式，例如 `@IsExpandable` 或 `@DocNumber`
- 常數

官方範例在讀每個元素前都先判 `if (v.elementAt(i) != null)`。ViewEntry 頁沒寫「不回傳」是在那一格放 `null` 還是整格不放。`Document.getColumnValues()` 頁寫「each element of which corresponds to a column value」和「Some elements in the vector might have no value.」，看起來是格子還在、裡面沒值，但這是 Document 頁的說法，ViewEntry 頁沒有保證。如果 view 裡有常數欄或 `@DocNumber` 欄，用 index 對欄位之前，先拿一筆印出 `cols.size()` 跟 view 的欄數比一下。

## entry 本身的型別細節

[`ViewEntry`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESVIEWENTRY_CLASS_JAVA.html) 官方寫「The three types of view entries are document, category, and total.」。三種 entry 能拿到的東西不一樣：

| 方法 | document | category／total |
|---|---|---|
| `getDocument()` | 回 `Document`（文件在 entry 建立後被刪就回 `null`） | 回 `null` |
| `getNoteID()`／`getUniversalID()` | 回 ID | 回空字串 |
| `getColumnValues()` | 這一列的欄值 | 官方沒有分型別說明 |

幾個 Java 特有的細節：

- **從 entry 拿到的 Document 少了幾個屬性。** 類別頁寫，這種 Document 沒有設 ColumnValues、FTSearchScore、ParentView；`Document` 屬性頁建議改用 entry 的 `getColumnValues()`、`getFTSearchScore()`、`getParent()`。`getParent()` 回的是 `Object`，可能是 View、ViewEntryCollection 或 ViewNavigator。
- **`isValid()` 判斷刪除 stub。** entry collection 建好之後文件被刪，entry 還能拿來走訪，但拿不到文件。官方建議有可能被刪時，先 `isValid()` 再碰文件。
- **`getPosition` 的參數是 `char`。** 簽章是 `getPosition(char separator)`，要寫 `entry.getPosition('.')`，用單引號。回傳像 `"2.3"`，表示第 2 個分類下的第 3 份文件。
- **`getRead()` 是 Release 8.5 新增。** 文件寫回傳 `Boolean`，我用 `javap` 查 Notes 12.0.2 的 Notes.jar，宣告是 `boolean`（14.5 的 jar 沒查）。寫 `if (entry.getRead())` 兩種都能編譯，只是不必判 `null`。

Notes.jar 裡還有 `getNoteIDAsInt()`、`setPreferJavaDates(boolean)` 這兩個 ViewEntry 方法，官方 Java 頁沒有說明。`setPreferJavaDates` 的名稱看起來跟日期型別有關，但沒有官方說明，這篇不用，也不建議依賴。

## 一段完整範例：加總數量、找最近的訂單日期

假設「Orders」view 不分類，第 1 欄是客戶、第 2 欄是訂單日期、第 3 欄是數量，沒有常數欄：

```java
import lotus.domino.*;
import java.util.Vector;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        View view = null;
        ViewNavigator nav = null;
        try {
            Session session = getSession();
            Database db = session.getAgentContext().getCurrentDatabase();
            view = db.getView("Orders");
            if (view == null) return;
            view.setAutoUpdate(false);
            nav = view.createViewNav();

            double total = 0;
            java.util.Date latest = null;

            ViewEntry entry = nav.getFirst();
            while (entry != null) {
                if (entry.isDocument()) {
                    Vector cols = entry.getColumnValues();

                    Object qty = cols.elementAt(2);            // 第 3 欄：數量
                    if (qty instanceof Double) {
                        total += ((Double) qty).doubleValue();
                    }

                    Object d = cols.elementAt(1);              // 第 2 欄：日期
                    if (d instanceof DateTime) {
                        DateTime dt = (DateTime) d;
                        java.util.Date when = dt.toJavaDate();
                        if (latest == null || when.after(latest)) latest = when;
                        dt.recycle();
                    }
                }
                ViewEntry next = nav.getNext(entry);
                entry.recycle();
                entry = next;
            }
            System.out.println("總數量 " + (long) total + "，最近訂單 " + latest);
        } catch (NotesException e) {
            e.printStackTrace();
        } finally {
            try {
                if (nav != null) nav.recycle();
                if (view != null) view.recycle();
            } catch (NotesException e) {
                // 忽略 recycle 時的錯誤
            }
        }
    }
}
```

`isDocument()` 擋掉了總計列（view 有設欄位總計時會出現）。數量用 `instanceof Double` 判斷後才加，碰到空值或多值的列會直接略過；如果你的數量欄可能是多值，照上一節補一段 `instanceof Vector` 的處理。

## 同類別在其他語言

- **LotusScript**：`NotesViewEntry`，`ColumnValues` 是 Variant 陣列，型別由 Variant 承接，LotusScript 也沒有 recycle 的概念。見 [NotesViewEntry 那篇](/domino-news/posts/notes-view-entry/)。
- **SSJS**：`NotesViewEntry`，方法跟 Java 一樣；在 XPages 裡要不要 recycle，見 [XPages 的 ViewEntry 那篇](/domino-news/posts/ssjs-viewentry/)。
- **Java 這端要記住的**：欄值的數字是 `Double`、日期是要回收的 `DateTime`、多值是 `Vector`，用前先 `instanceof` 再轉。
