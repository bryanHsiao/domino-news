---
title: "Java 給 rich text 設段落和 tab 停點：0.75 英吋要先轉 int，addTab 插的是字元不是停點"
description: "在 Domino 後端 Java 用 RichTextParagraphStyle 設邊界、對齊、行距和 tab 停點，用 RichTextTab 讀停點。這篇講 Java 這端容易卡住的地方：邊界屬性頁沿用 LotusScript 頁同一句「RULER_ONE_INCH * 0.75」，在 Java 會因為 double 轉 int 編譯失敗，官方 Java 範例和 setTab 頁都有加 (int)；停點設在段落樣式上，RichTextItem.addTab 插的是 tab 字元，兩個要搭配；RichTextTab 只能從 getTabs 拿到、Position 和 Type 都唯讀，要複製或刪停點得照官方範例的做法。"
pubDate: 2026-12-27T07:30:00+08:00
lang: zh-TW
tags:
  - "Java"
slug: java-richtext-paragraphstyle
sources:
  - title: "RichTextParagraphStyle class (Java)（Represents rich text paragraph attributes、用 createRichTextParagraphStyle 建、配 appendParagraphStyle 用）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTPARAGRAPHSTYLE_CLASS_JAVA.html"
  - title: "LeftMargin (RichTextParagraphStyle - Java)（twips、「RULER_ONE_INCH * 0.75」的寫法）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LEFTMARGIN_PROPERTY_JAVA.html"
  - title: "setTab (RichTextParagraphStyle - Java)（setTab(position, type)、「(int)(RULER_ONE_INCH * 0.75)」）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETTAB_METHOD_JAVA.html"
  - title: "RichTextTab class (Java)（停點只能從 getTabs 取得、插入 tab 字元用 RichTextItem.addTab）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTTAB_CLASS_JAVA.html"
  - title: "Examples: RichTextTab class（Java：用 getTabs 複製停點、清掉最後一個停點）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTTAB_CLASS_JAVA.html"
  - title: "Examples: RichTextParagraphStyle class（Java：表頭樣式、內文樣式依序套用、setFirstLineLeftMargin((int)(… * 1.5))）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTPARAGRAPHSTYLE_CLASS_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextParagraphStyle"
  - "RichTextTab"
apiLang: "java"
cover: "/covers/java-richtext-paragraphstyle.webp"
coverStyle: "watercolor"
---

你在 Domino 後端寫一支 Java agent，產一份每日庫存的文字報告。品項、倉庫、數量三欄，不想用表格，想用 tab 對齊。翻官方文件看到左邊界可以寫成「`RULER_ONE_INCH * 0.75`」，照抄進 Java，編譯就失敗了。改好之後設了 tab 停點，輸出卻還是擠成一行，因為文字之間根本沒有 tab 字元。

這兩個問題都出在 `RichTextParagraphStyle` 和 `RichTextTab` 的用法。段落樣式的概念（先套樣式、後寫文字、單位是 twips）在 [LotusScript 那篇](/domino-news/posts/notes-rich-text-paragraph-style/)講過，這篇只講 Java 這端要注意的事。

---

## 重點摘要

- **段落樣式是「從這裡開始」的設定。** [`RichTextParagraphStyle`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTPARAGRAPHSTYLE_CLASS_JAVA.html) 用 `session.createRichTextParagraphStyle()` 建，用 `RichTextItem.appendParagraphStyle()` 套上。官方原文：「Text that follows a rich text paragraph style assumes the attributes of the rich text paragraph style.」
- **小數倍的 twips 要轉 int。** 邊界屬性頁寫「RULER_ONE_INCH * 0.75 for three-quarters of an inch」，但 Java 的 setter 收 `int`，`int` 乘 `0.75` 得到 `double`，不轉型就編譯不過。[`setTab`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETTAB_METHOD_JAVA.html) 頁的 Usage 段和官方 Java 範例都寫了 `(int)(...)`。
- **停點和 tab 字元是兩回事。** 停點用 `setTab`／`setTabs` 設在段落樣式上；文字裡的 tab 字元要用 `RichTextItem.addTab()` 插。只設停點、沒插 tab，欄位不會分開。
- **RichTextTab 只能讀。** [`RichTextTab`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTTAB_CLASS_JAVA.html) 沒有建構子，只能從 `getTabs()` 回傳的 `Vector` 拿到；`Position`、`Type` 都是唯讀，能做的只有 `clear()` 把自己刪掉。
- **常數都掛在 `RichTextParagraphStyle` 上**，連 tab 類型 `TAB_LEFT`、`TAB_RIGHT` 也是，不在 `RichTextTab`。

---

## 段落樣式：先套，後面的文字才吃得到

```java
RichTextParagraphStyle ps = session.createRichTextParagraphStyle();
ps.setAlignment(RichTextParagraphStyle.ALIGN_CENTER);
body.appendParagraphStyle(ps);   // 先套樣式
body.appendText("每日庫存");      // 這段文字才是置中
```

`appendParagraphStyle` 跟 `appendText` 一樣是往 item 尾端加東西，套上之後，後面的文字都用這組設定，直到你再套另一個樣式。官方 [Java 範例](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTPARAGRAPHSTYLE_CLASS_JAVA.html)就是先套表頭樣式、再套內文樣式，依序用兩個樣式。

能設的屬性如下，全部是 `int`，可讀可寫：

| 屬性 | 合法值 |
|---|---|
| `Alignment` | `ALIGN_LEFT`、`ALIGN_CENTER`、`ALIGN_RIGHT`、`ALIGN_FULL`、`ALIGN_NOWRAP` |
| `LeftMargin`、`FirstLineLeftMargin`、`RightMargin` | twips，可用 `RULER_ONE_INCH`、`RULER_ONE_CENTIMETER` 計算 |
| `SpacingAbove`、`SpacingBelow`、`InterLineSpacing` | `SPACING_SINGLE`、`SPACING_ONE_POINT_50`、`SPACING_DOUBLE` 三選一 |
| `Pagination` | `PAGINATE_DEFAULT`、`PAGINATE_BEFORE`、`PAGINATE_KEEP_TOGETHER`、`PAGINATE_KEEP_WITH_NEXT` |

`LeftMargin` 是「除了第一行以外」的左邊界，第一行另外由 `FirstLineLeftMargin` 控制。行距只有三種固定值，不能直接給點數。

## 單位是 twips，小數倍要先轉 int

一英吋是 1440 twips，一公分是 567 twips，對應常數 `RULER_ONE_INCH`、`RULER_ONE_CENTIMETER`。[`LeftMargin`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LEFTMARGIN_PROPERTY_JAVA.html) 這幾個邊界屬性頁寫的是：

> For example, RULER_ONE_CENTIMETER * 2 for two centimeters or RULER_ONE_INCH * 0.75 for three-quarters of an inch.

這句在 LotusScript 沒問題，但 Java 不行：`RULER_ONE_INCH * 0.75` 是 `double`，`setLeftMargin(int)` 不收，javac 會報 possible lossy conversion from double to int。`setTab`、`setTabs` 頁的 Usage 段才寫對（同頁的參數說明那句仍是沒轉型的版本）：

> For example, RULER_ONE_CENTIMETER * 2 for two centimeters or (int)(RULER_ONE_INCH * 0.75) for three-quarters of an inch.

官方 Java 範例也是 `r.setFirstLineLeftMargin((int)(RichTextParagraphStyle.RULER_ONE_INCH * 1.5))`。所以 Java 有兩種寫法：

```java
ps.setLeftMargin((int) (RichTextParagraphStyle.RULER_ONE_INCH * 0.75));  // 轉型
ps.setLeftMargin(RichTextParagraphStyle.RULER_ONE_INCH * 3 / 4);         // 全用整數算，= 1080
```

整數倍（`RULER_ONE_INCH * 2`）本來就是 `int`，不用轉。

## 兩種 tab：停點設在樣式上，字元插在文字裡

`RichTextTab` 類別頁把分工寫得很清楚：設停點用 `RichTextParagraphStyle` 的 `setTab`／`setTabs`，「To insert tabs in rich text, use addTab in RichTextItem.」

- **停點**決定 tab 跳到哪裡、怎麼對齊。`setTab(position, type)` 設一個；`setTabs(count, startpos, interval[, type])` 從 `startpos` 開始每隔 `interval` 設一個，共 `count` 個。
- **tab 字元**是文字裡實際的跳格。`body.addTab()` 插一個，`addTab(count)` 插多個。

`type` 的合法值是 `RichTextParagraphStyle.TAB_LEFT`、`TAB_RIGHT`、`TAB_CENTER`、`TAB_DECIMAL`。注意常數在 `RichTextParagraphStyle` 上，不是 `RichTextTab.TAB_LEFT`。

## 讀取和複製停點：只能從 getTabs 拿

`getTabs()` 回傳 `java.util.Vector`，元素是 `RichTextTab`。每個 `RichTextTab` 有兩個唯讀屬性 `getPosition()`、`getType()`，和一個 `clear()` 方法。改不了位置，所以要「改」一個停點，做法是刪掉再用 `setTab` 設新的。

官方 [RichTextTab 範例](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTTAB_CLASS_JAVA.html)示範了把一個樣式的停點複製到另一個，再刪掉最後一個（片段用到 `java.util.Enumeration`，要另外 import）：

```java
// 需要 import java.util.Enumeration;
b2.clearAllTabs();
Enumeration b1tabs = b1.getTabs().elements();
while (b1tabs.hasMoreElements()) {
    RichTextTab b1tab = (RichTextTab) b1tabs.nextElement();
    b2.setTab(b1tab.getPosition(), b1tab.getType());
}
RichTextTab b2tab = (RichTextTab) b2.getTabs().lastElement();
b2tab.clear();
```

`Vector` 的元素是 `Object`，取出來要 cast 成 `RichTextTab`。官方 RichTextTab 範例裡兩個樣式建好後都先呼叫 `clearAllTabs()` 再設停點，照著做就不用管新樣式一開始有沒有停點。

## 完整範例：用 tab 對齊三欄

```java
import lotus.domino.*;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        Document doc = null;
        RichTextItem body = null;
        RichTextParagraphStyle cols = null;
        try {
            Session session = getSession();
            Database db = session.getAgentContext().getCurrentDatabase();

            String[][] rows = {
                {"品項", "倉庫", "數量"},
                {"A4 紙", "台北", "20"},
                {"碳粉匣", "新竹", "3"}
            };

            doc = db.createDocument();
            doc.replaceItemValue("Form", "Report");
            body = doc.createRichTextItem("Body");

            cols = session.createRichTextParagraphStyle();
            cols.clearAllTabs();
            cols.setTab(RichTextParagraphStyle.RULER_ONE_INCH * 2, RichTextParagraphStyle.TAB_LEFT);
            cols.setTab(RichTextParagraphStyle.RULER_ONE_INCH * 4, RichTextParagraphStyle.TAB_RIGHT);
            body.appendParagraphStyle(cols);

            for (int i = 0; i < rows.length; i++) {
                body.appendText(rows[i][0]);
                body.addTab();                 // 跳到 2 英吋的停點
                body.appendText(rows[i][1]);
                body.addTab();                 // 跳到 4 英吋的停點
                body.appendText(rows[i][2]);
                body.addNewLine();             // 預設換成新段落，樣式延續
            }
            doc.save(true, false);
        } catch (NotesException e) {
            e.printStackTrace();
        } finally {
            try {
                if (cols != null) cols.recycle();
                if (body != null) body.recycle();
                if (doc != null) doc.recycle();
            } catch (NotesException e) {
                // 忽略 recycle 時的錯誤
            }
        }
    }
}
```

`addNewLine()` 不帶參數時，官方說 `newparagraph`「If true (default), forces the new line to be a paragraph separator」，所以每列是一個新段落。樣式套上後會一直延續到下一次 `appendParagraphStyle`，這幾段都用同一組停點。

## Java 這端要注意的

- **所有方法都 `throws NotesException`。** `RichTextParagraphStyle` 和 `getTabs()` 拿到的每個 `RichTextTab` 都要 `recycle()`（見 [Java 的 recycle](/domino-news/posts/java-recycle-memory/)）。
- **字元格式是另一個類別。** 粗體、字級、顏色用 `RichTextStyle`，見 [Java 給 rich text 上格式那篇](/domino-news/posts/java-richtext-style/)。`appendTable` 的 `rtpstyles` 參數吃的也是 `RichTextParagraphStyle`，每欄一個，見 [Java 表格那篇](/domino-news/posts/java-richtext-table/)。
- **在 Notes client 開著編輯中的文件改**，畫面不會馬上更新，官方說要關掉文件重開。

## 同類別在其他語言

- **LotusScript**：`NotesRichTextParagraphStyle`／`NotesRichTextTab`，屬性直接賦值（`rtps.LeftMargin = RULER_ONE_INCH * 0.75` 可以直接寫）。見 [LotusScript 那篇](/domino-news/posts/notes-rich-text-paragraph-style/)。
- **SSJS**：`session.createRichTextParagraphStyle()`，getter／setter 命名跟 Java 一樣。
- **Java 這端要記住的**：小數倍 twips 要轉 `int`、停點和 `addTab` 要搭配、`getTabs()` 的元素要 cast，物件要 recycle。
