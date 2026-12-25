---
title: "Java 往 rich text 表格填字：儲存格先列後欄排，用 beginInsert 一格一格寫"
description: "在 Domino 後端 Java 用 RichTextItem.appendTable 建好表格之後，RichTextTable 本身沒有任何寫儲存格的方法。這篇講怎麼填、怎麼讀：用 navigator 走 RTELEM_TYPE_TABLECELL（順序是先列後欄），用 beginInsert／endInsert 夾住 appendText 寫進去；讀的時候 TABLECELL 不能用 getFirstElement 取，要走 RichTextRange；表格不只一張時，先用 range 框住那張表再取它的 navigator。另外整理 appendTable 的參數，以及官方兩頁對預設交替色寫法不一致的地方。"
pubDate: 2026-12-25T07:30:00+08:00
lang: zh-TW
tags:
  - "Java"
slug: java-richtext-table
sources:
  - title: "RichTextTable class (Java)（Represents a table、用 appendTable 建、RTELEM_TYPE_TABLECELL 存取儲存格、順序 by row then column）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTTABLE_CLASS_JAVA.html"
  - title: "appendTable (RichTextItem - Java)（三種多載、labels／leftmargin／rtpstyles、傳 null 取預設值）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_APPENDTABLE_METHOD_RTITEM_JAVA.html"
  - title: "Examples: RichTextTable class（Java：建表後用 beginInsert 逐格填字、用 range 讀儲存格）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTTABLE_CLASS_JAVA.html"
  - title: "beginInsert (RichTextItem - Java)（把插入位置移到指定元素，接受 RichTextNavigator）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_BEGININSERT_METHOD_RTITEM_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextTable"
apiLang: "java"
cover: "/covers/java-richtext-table.webp"
coverStyle: "risograph"
---

你在 Domino 後端寫一支 Java agent，每天產一份庫存報表文件，內文要一張表：第一列是表頭，下面每列一個品項。`RichTextItem.appendTable(rows, columns)` 一行就建好空表，接下來要把字放進格子裡——打開 `RichTextTable` 的方法清單，只有 `addRow`、`removeRow`、`remove`、`setColor` 這些，沒有任何一個方法能寫儲存格。

答案不在表格物件上，而在 `RichTextItem` 和 navigator：用 navigator 走到儲存格，再用 `beginInsert` 把插入位置移過去。[SSJS 那篇](/domino-news/posts/ssjs-richtext-table/)講過表格怎麼建、欄數為什麼建好就固定；這篇接著講填字、讀字，以及表格不只一張時要注意的事。

---

## 重點摘要

- **表格本身不能寫字。** [`RichTextTable`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTTABLE_CLASS_JAVA.html) 只管結構和顏色。官方寫法是：要存取儲存格，「use the RichTextNavigator methods in conjunction with the type RTELEM_TYPE_TABLECELL」。
- **儲存格先列後欄排。** 官方原文：「The order of cells in a table is by row, then column.」3 欄的表，第 4 格就是第 2 列第 1 欄。
- **填字用 beginInsert／endInsert 夾住 appendText。** `beginInsert(nav)` 把插入位置移到 navigator 目前指的儲存格，`appendText` 寫進去，`endInsert()` 把插入位置還原到 item 尾端，再 `findNextElement()` 走到下一格。
- **讀字要走 range。** `getFirstElement` 只能取物件型元素，官方寫明取 `RTELEM_TYPE_TABLECELL` 會丟例外，要「Access these elements through RichTextRange」。
- **表格不只一張時，先框住那張表。** navigator 的 `findNthElement` 是在整個 item 裡數同類元素，所以第二張表的格子要接著第一張的往下數。官方範例的做法是用 range 框住那張表，再拿 range 的 navigator，它只在 range 範圍內走。
- **顏色：`Color`／`AlternateColor` 是唯讀屬性，改用 `setColor`／`setAlternateColor`。** 兩個方法頁對「預設交替色」寫法不一致（一頁寫 `COLOR_LIGHT_GRAY`，一頁寫 `COLOR_GRAY`），要確定就讀出來看。

---

## 建表：appendTable 的三種寫法

[`appendTable`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_APPENDTABLE_METHOD_RTITEM_JAVA.html) 在 `RichTextItem` 上，有三種多載：

```java
public void appendTable(int rows, int columns) throws NotesException
public void appendTable(int rows, int columns, java.util.Vector labels) throws NotesException
public void appendTable(int rows, int columns, java.util.Vector labels,
                        int leftmargin, java.util.Vector rtpstyles) throws NotesException
```

- **`labels`**：元素是 `String`，給了就變成分頁式（tabbed）表格，元素數量要等於列數。
- **`leftmargin`**：左邊界，單位 twips，常數有 `RichTextParagraphStyle.RULER_ONE_INCH`（預設）和 `RULER_ONE_CENTIMETER`。
- **`rtpstyles`**：元素是 `RichTextParagraphStyle`，每欄一個，用來做固定欄寬；不給就是自動欄寬。
- 官方特別寫了一句：參數傳 `null` 也會取預設值（「A default is taken if the signature does not include the parameter or the parameter is specified as null」）。所以只想給 `rtpstyles`、不想要分頁表格時，`labels` 傳 `null` 就好。

表格預設加在 item 尾端。建好之後只看得到加減列的方法，`ColumnCount` 又是唯讀，所以欄數實際上改不了（這是從這兩點推得的，官方沒有一句直接這麼寫）。[SSJS 那篇](/domino-news/posts/ssjs-richtext-table/)有完整說明，Java 這端一樣。

## 填字：navigator 走儲存格，beginInsert 夾住 appendText

官方 [Java 範例](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESRICHTEXTTABLE_CLASS_JAVA.html)的填法是這樣：先 `findFirstElement(RTELEM_TYPE_TABLECELL)` 停在第一格，每格做一次「`beginInsert` → `appendText` → `endInsert`」，再 `findNextElement()` 往下一格。我照這個寫成報表的樣子：

```java
import lotus.domino.*;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        Document doc = null;
        RichTextItem body = null;
        RichTextNavigator nav = null;
        try {
            Session session = getSession();
            Database db = session.getAgentContext().getCurrentDatabase();

            String[][] data = {
                {"品項", "數量"},
                {"A4 紙", "20"},
                {"碳粉匣", "3"}
            };
            int rows = data.length;
            int cols = data[0].length;

            doc = db.createDocument();
            doc.replaceItemValue("Form", "Report");
            body = doc.createRichTextItem("Body");
            body.appendTable(rows, cols);

            nav = body.createNavigator();
            nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLECELL);
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    body.beginInsert(nav);      // 插入位置移到目前這一格
                    body.appendText(data[r][c]);
                    body.endInsert();           // 插入位置還原到 item 尾端
                    nav.findNextElement();      // 沿用上次的型別：下一個 TABLECELL
                }
            }
            doc.save(true, false);
        } catch (NotesException e) {
            e.printStackTrace();
        } finally {
            try {
                if (nav != null) nav.recycle();
                if (body != null) body.recycle();
                if (doc != null) doc.recycle();
            } catch (NotesException e) {
                // 忽略 recycle 時的錯誤
            }
        }
    }
}
```

幾個細節：

- **兩層迴圈的順序要跟儲存格順序一致**：外層列、內層欄，因為儲存格是先列後欄排。
- **`findNextElement()` 不帶參數時**，官方寫的是「Defaults to the type last specified by a find method」，也就是沿用上一次的 `RTELEM_TYPE_TABLECELL`。
- **`endInsert` 要跟 `beginInsert` 成對**（官方：「Must be paired with beginInsert」）。不配對的話，插入位置就不會還原到 item 尾端，之後的 `appendText` 應該還會寫在原來那一格。
- 這段假設 item 裡只有這一張表。`findFirstElement(RTELEM_TYPE_TABLECELL)` 找的是整個 item 的第一格，item 前面如果已經有別的表，就會寫錯地方，下一節講怎麼處理。

只想寫某一格的話，可以直接算位置。依官方「先列後欄」的順序推算，第 r 列第 c 欄（都從 1 起算）應該是第 `(r - 1) * 欄數 + c` 格（表格有合併儲存格時官方沒說明，這個算法不一定成立），用 `nav.findNthElement(RichTextItem.RTELEM_TYPE_TABLECELL, n)` 跳過去，再 `beginInsert(nav)`。`findNthElement` 找不到時回 `false`、位置不動，寫之前先檢查回傳值。

## 讀字：TABLECELL 不能 get，要用 range

navigator 的 `getFirstElement` 只能取 doclink、附件、OLE、section、table 這幾種物件型元素。官方寫得很直接：「An exception occurs occurs if you try to get an element of type RTELEM_TYPE_TABLECELL, RTELEM_TYPE_TEXTPARAGRAPH, or RTELEM_TYPE_TEXTRUN. Access these elements through RichTextRange.」（原文 occurs 連寫了兩次。）

所以讀儲存格的內容，要讓 navigator 停在那一格，再用 range 的 `setBegin(nav)` 定位，讀 `getTextParagraph()`。

## 表格不只一張時：先用 range 框住那張表

`findNthElement` 的官方說明是「The position of the element within elements of the same type in the rich text item」，數的範圍是整個 item。照這個說明推，第一張表有 6 格的話，第二張表的第一格應該是第 7 個 `TABLECELL`（官方沒有跨表的範例）。

官方範例讀儲存格時用了另一個做法：先用 range 框住表格，再拿 range 的 navigator。`RichTextRange.getNavigator()` 的官方說明是「A rich text navigator confined to the range」，所以它只會走這張表裡的格子：

```java
RichTextNavigator nav = body.createNavigator();
if (nav.findNthElement(RichTextItem.RTELEM_TYPE_TABLE, 2)) {   // 第二張表
    RichTextRange tableRange = body.createRange();
    tableRange.setBegin(nav);
    tableRange.setEnd(nav);
    RichTextNavigator cellNav = tableRange.getNavigator();       // 只在這張表裡走
    RichTextRange cellRange = body.createRange();
    if (cellNav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLECELL)) {
        do {
            cellRange.setBegin(cellNav);
            System.out.println(cellRange.getTextParagraph());   // 每格的第一段文字
        } while (cellNav.findNextElement());
    }
}
// cellRange、cellNav、tableRange、nav 用完都要 recycle()
```

這段的讀法跟官方範例相同，只是把「第一張表」改成用 `findNthElement` 指定第二張。要注意兩件事：

- `getTextParagraph()` 讀的是儲存格的**第一段**文字。官方也提醒：「You cannot determine the contents of a cell (text paragraphs, text runs, doclinks, and so on) unless you know the exact structure of the rich text item.」格子裡有多段文字或 doclink 時，要自己知道結構才讀得對。
- 要**寫入**第二張表時，有兩種做法，官方都沒有示範：把 range 的 navigator 傳給 `beginInsert`（它接受 `RichTextNavigator`），或用主 navigator 加上跨表計數（第一張表的格數加上目標位置）再 `findNthElement`。上線前先在測試文件上跑一次，確認寫進的是哪一格。

## 顏色：唯讀屬性配 set 方法，預設值兩頁寫得不一樣

`Color` 和 `AlternateColor` 在官方頁標的是「Read-only」，型別是 `ColorObject`；要改用 `setColor` 和 `setAlternateColor`。兩色怎麼套到表格上，由 `setStyle(int)` 決定：`TABLESTYLE_NONE`（新表預設）、`TABLESTYLE_SOLID`、`TABLESTYLE_ALTERNATINGROWS`、`TABLESTYLE_ALTERNATINGCOLS`，另外還有 `TABLESTYLE_LEFT`、`TABLESTYLE_TOP`、`TABLESTYLE_LEFTTOP`、`TABLESTYLE_RIGHT`、`TABLESTYLE_RIGHTTOP` 這幾種：左欄、右欄或第一列用主色（`LEFTTOP`／`RIGHTTOP` 是那一欄再加上第一列），其他格用交替色。

預設顏色的說明有個小問題：`setColor` 頁寫「The default alternate color for new tables is RichTextStyle.COLOR_LIGHT_GRAY」，`setAlternateColor` 頁卻寫「The default alternate color for new tables is RichTextStyle.COLOR_GRAY」。兩頁都說是「alternate」，LotusScript 版也一樣。`Color` 屬性頁把它叫做「The primary table color」，所以比較合理的讀法是 `setColor` 頁那句指的是主色，但官方沒有更正，所以要確定就照官方範例，讀 `getColor().getNotesColor()` 和 `getAlternateColor().getNotesColor()` 印出來看。ColorObject 怎麼用，見 [Java 給 rich text 上格式那篇](/domino-news/posts/java-richtext-style/)。

## Java 這端要注意的

- **取表格要 cast**：`nav.getFirstElement(RichTextItem.RTELEM_TYPE_TABLE)` 回 `Base`，要轉成 `(RichTextTable)`。navigator 的用法見 [Java navigator 那篇](/domino-news/posts/java-richtext-navigator/)。
- **所有方法都 `throws NotesException`**，`RichTextTable`、`RichTextNavigator`、`RichTextRange` 都要 `recycle()`（見 [Java 的 recycle](/domino-news/posts/java-recycle-memory/)）。
- **改完要存父文件**：表格和儲存格內容都在 rich text item 裡，`doc.save()` 之後才會寫回。
- **在 Notes client 開著編輯中的文件改**，畫面不會馬上更新。`appendTable` 頁寫明沒有方法能強制刷新，要關掉文件重開才看得到。

LotusScript 的完整類別介紹在 [NotesRichTextTable 那篇](/domino-news/posts/notes-rich-text-table/)，SSJS 版本見 [SSJS 在 rich text 裡做表格](/domino-news/posts/ssjs-richtext-table/)。
