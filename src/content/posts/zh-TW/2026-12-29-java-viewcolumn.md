---
title: "Java 改 view 的欄位設計：建欄、刪欄的位置從 1 數，getColumns 的 Vector 從 0 數"
description: "在 Domino 後端 Java 用 View.createColumn／copyColumn／removeColumn 和 ViewColumn 的 setter 改 view 的欄位設計。這篇講改設計時會絆人的地方：三個欄位方法的位置從 1 數，getColumns 回的 Vector 從 0 數，官方在每一頁都特別提醒；setFormula 不能給空字串，給一個單純的欄名會把這欄變成 field 欄；IsCategory、ItemName 只有 getter，不能用 API 把欄設成分類或改程式名稱；Position 的文件前後不一致，Notes.jar 裡其實有 setPosition；View 和 ViewColumn 都沒有 save 方法，資料庫如果繼承模板，改動可能被蓋回去。"
pubDate: 2026-12-29T07:30:00+08:00
lang: zh-TW
tags:
  - "Java"
slug: java-viewcolumn
sources:
  - title: "ViewColumn class (Java)（Represents a column in a view or folder、屬性清單、用 createColumn／copyColumn 建新欄）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESVIEWCOLUMN_CLASS_JAVA.html"
  - title: "createColumn (View - Java)（四種多載、預設公式 @DocNumber、Positioning is 1-based）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATECOLUMN_METHOD_VIEW_JAVA.html"
  - title: "Formula (ViewColumn - Java)（Release 6.5 起可寫、不能是空字串、寫入欄名會變成 field 欄）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMULA_PROPERTY_JAVA.html"
  - title: "Position (ViewColumn - Java)（Read-only、從 1 起算、Vector 從 0 起算要加一）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_POSITION_PROPERTY_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "ViewColumn"
apiLang: "java"
cover: "/covers/java-viewcolumn.webp"
coverStyle: "embroidery"
---

你要幫一百多個分行資料庫的「Orders」view 都加上一欄「狀態」，一個個開 Designer 太慢，想寫一支 Java agent 批次處理。`View.createColumn(2, "狀態", "Status")` 加在第 2 欄，然後順手用 `getColumns()` 讀回來確認，`columns.elementAt(2)` 拿到的卻不是剛加的那欄。

這是 view 欄位 API 最容易錯的地方：建欄、刪欄用的位置從 1 數，`getColumns()` 回的 `Vector` 從 0 數。[SSJS 那篇](/domino-news/posts/ssjs-viewcolumn/)和 [LotusScript 那篇](/domino-news/posts/notes-view-column/)講的是怎麼「讀」欄位設計，這篇講用 Java「改」設計時要注意的事。

---

## 重點摘要

- **位置從 1 數，Vector 從 0 數。** [`createColumn`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATECOLUMN_METHOD_VIEW_JAVA.html)、`copyColumn`、`removeColumn` 三頁都寫了同一句：「Positioning is 1-based. This differs from the vector returned by Columns, which is 0-based.」
- **setFormula 會改這欄的類型。** [`Formula`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FORMULA_PROPERTY_JAVA.html) 不能設成空字串；寫入一個單純的欄名，這欄就變成 field 欄（`isField()` 變 true）；對 field 欄寫入真正的公式，就變回 formula 欄。
- **有些屬性只能讀。** `isCategory()`、`getItemName()`、`isField()`、`isFormula()`、`isResponse()` 都只有 getter，用這組 API 不能把欄設成分類，也不能改程式名稱。`Position` 的屬性頁寫 Read-only，類別頁卻列了 `setPosition`；Notes 12.0.2 的 Notes.jar 裡確實有 `setPosition(int)`，但官方沒寫它的行為。
- **Title、Width、IsHidden、IsSorted、Formula 是 Release 6.5 起才能寫**，`createColumn`／`copyColumn`／`removeColumn` 也是 6.5 才有。
- **沒有 save 方法。** [`ViewColumn`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESVIEWCOLUMN_CLASS_JAVA.html) 和 `View` 都沒有 save。資料庫如果繼承模板，改完的設計可能在下次 design refresh 被蓋回去。

---

## 位置從 1 數，Vector 從 0 數

`View` 上有四個跟欄位位置有關的方法：

```java
public ViewColumn createColumn(int position, String columntitle, String formula) throws NotesException
public ViewColumn copyColumn(int sourcecolumn, int destinationindex) throws NotesException
public void removeColumn(int columnindex) throws NotesException
public ViewColumn getColumn(int columnNumber) throws NotesException
```

前三個的官方頁都有「Positioning is 1-based. This differs from the vector returned by Columns, which is 0-based.」；`getColumn` 的參數說明是「A column number where 1 is the first column」。這四個都從 1 數。

`getColumns()` 則是回 `java.util.Vector`，從 0 數。[`Position`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_POSITION_PROPERTY_JAVA.html) 屬性頁把換算寫得很明白：「Remember to add one to the vector index to get the correct position value.」

所以開頭那段要這樣寫：

```java
View view = db.getView("Orders");
view.createColumn(2, "狀態", "Status");                     // 第 2 欄（從 1 數）

java.util.Vector columns = view.getColumns();
ViewColumn check = (ViewColumn) columns.elementAt(1);        // Vector 的第 2 個元素是 index 1
System.out.println(check.getPosition() + " " + check.getTitle());   // 2 狀態
```

不想換算的話，讀單一欄就用 `view.getColumn(2)`，跟建欄用同一套數法。

## createColumn 和 copyColumn 的參數

`createColumn` 有四種多載：不帶參數、只給位置、位置加標題、位置加標題加公式。位置省略就加在最後一欄；公式省略時，官方寫預設是 `"@DocNumber"`。

`copyColumn` 的來源可以是三種：欄標題（`String`）、`ViewColumn` 物件，或位置（`int`）。給標題或位置時，官方註明「It must be in the same view」；給 `ViewColumn` 物件就沒有這個限制，官方範例用 `viewTopics.copyColumn(viewAll.getColumn(1), 1)` 從另一個 view 把欄位複製過來。目的位置省略就放在最後。

`removeColumn` 可以給標題或位置，不給就刪最後一欄。

## setFormula：寫進去的內容會改掉欄的類型

`Formula` 從 Release 6.5 起可寫。寫入的規則官方列得很清楚：

- 「The replacement formula must be valid and cannot be an empty string.」不能用空字串清掉公式。
- 「If the formula is simply the name of a field, the column basis changes to the value of that field, IsField becomes true, and IsFormula becomes false.」
- 對 field 欄寫入一個不只是欄名的公式，這欄就變成 simple function 或 formula，`isFormula()` 變 true、`isField()` 變 false。
- 寫入的公式如果等同某個 simple function，欄的類型會變成那個 simple function。

所以 `setFormula("Status")` 和 `setFormula("@Trim(Status)")` 的結果不一樣：前者是 field 欄，後者是 formula 欄。field 欄的 `getFormula()` 讀回來是空字串，formula 欄的 `getItemName()` 是 `$1`、`$2` 這種自動名稱，這兩點在 [SSJS 那篇](/domino-news/posts/ssjs-viewcolumn/)有詳細說明。

## 只能讀的屬性：分類和程式名稱；位置的文件不一致

`ViewColumn` 的屬性大多有 getter 和 setter，但下面這幾個只有 getter：

| 屬性 | 官方說明 |
|---|---|
| `isCategory()` | Read-only。「If isCategory returns true, isSorted also returns true」 |
| `getItemName()` | Read-only。程式名稱在欄位屬性的 Advanced 分頁設定 |
| `isField()`／`isFormula()` | Read-only。由公式內容決定，見上一節 |
| `isResponse()` | Read-only |

實際影響：

- **不能用這組 API 把欄設成分類。** 排序可以（`setSorted(true)`），分類只能讀。
- **位置的文件前後不一致。** `Position` 屬性頁寫「Read-only.」，語法只列 `getPosition()`；類別頁的屬性清單卻寫「Position through getPosition and setPosition」。我用 `javap` 查 Notes 12.0.2 的 Notes.jar，`lotus.domino.ViewColumn` 裡確實有 `public abstract void setPosition(int)`。方法存在，但官方沒說明呼叫後其他欄怎麼移動，要用就先在測試庫試。
- **照文件寫好的方法搬欄。** 想把第 5 欄搬到第 2 欄，可以 `view.copyColumn(5, 2)` 複製一份到第 2 欄，再刪掉原本那欄。目的位置在原欄左邊，原本的第 5 欄應該被往後推成第 6 欄，所以是 `view.removeColumn(6)`；往右搬時原欄的位置不變。這個「加一」是從位置的定義推出來的，官方沒有示範搬欄，刪之前先用 `view.getColumn(6).getTitle()` 確認。複製出來的欄標題跟原欄一樣，所以用位置刪，不用標題刪。

## 改完要注意：沒有 save，也可能被模板蓋回去

`View` 的方法清單裡沒有 `save`，`ViewColumn` 也沒有，官方頁也沒提到改完要另外存檔。實務上建議先在測試資料庫上跑，用 Designer 打開 view 確認結果，再對正式資料庫批次執行。

另外，如果資料庫設了「Inherit design from template」，你用程式改的 view 設計跟手動改的一樣，下次 design refresh 時可能被模板蓋回去。要長久生效，可以改模板本身、取消這個庫的「Inherit design from template」，或在模板的這個 view 上勾「Prohibit design refresh or replace to modify」（要連同「Propagate this prohibition of design change」一起勾），細節見 [模板繼承那篇](/domino-news/posts/domino-template-inheritance-design-task/)。

## 一段完整範例：幫 view 加一欄排序欄

```java
import lotus.domino.*;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        View view = null;
        ViewColumn col = null;
        try {
            Session session = getSession();
            Database db = session.getAgentContext().getCurrentDatabase();
            view = db.getView("Orders");
            if (view == null) return;

            col = view.createColumn(2, "狀態", "Status");   // 從 1 數的第 2 欄
            col.setSorted(true);
            col.setWidth(12);
            System.out.println("isField=" + col.isField() + ", position=" + col.getPosition());
        } catch (NotesException e) {
            e.printStackTrace();
        } finally {
            try {
                if (col != null) col.recycle();
                if (view != null) view.recycle();
            } catch (NotesException e) {
                // 忽略 recycle 時的錯誤
            }
        }
    }
}
```

`createColumn` 給的公式 `"Status"` 只是一個欄名，照 `Formula` 頁寫入時的規則，加上 `IsField` 頁的「If you specify a column as a formula whose value is the name of a field, the column is considered a field.」，這欄應該會是 field 欄；印出 `isField()` 就能確認。`setWidth` 的單位官方頁沒有寫。

## 同類別在其他語言

- **LotusScript**：`NotesViewColumn`，屬性直接賦值；`IsCategory`、`Position` 在 LotusScript 也是唯讀。讀欄位設計見 [NotesViewColumn 那篇](/domino-news/posts/notes-view-column/)。
- **SSJS**：`NotesViewColumn`，getter／setter 命名跟 Java 一樣。讀欄位設計見 [SSJS 那篇](/domino-news/posts/ssjs-viewcolumn/)。
- **Java 這端要記住的**：建欄／刪欄／`getColumn` 從 1 數、`getColumns()` 從 0 數，`Vector` 元素要 cast 成 `ViewColumn`，物件要 recycle（見 [Java 的 recycle](/domino-news/posts/java-recycle-memory/)）。
