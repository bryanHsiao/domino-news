---
title: "Java 改 outline 的結構：entry 放哪裡看 after 和 asChild，Level 只能讀"
description: "在 Domino 後端 Java 用 Outline 和 OutlineEntry 程式化修改導覽 outline。這篇講 Java 這端會絆人的地方：entry 在樹裡的位置只能靠 createEntry／moveEntry 的 referenceEntry、after、asChild 三個參數決定，類別頁雖然列了 setLevel，Notes 12.0.2 的 Notes.jar 裡卻沒有這個方法；asChild 的預設值在不同方法和版本之間不一樣，官方 createEntry 範例的說明和程式也對不上，所以參數最好全部寫明；setNoteLink 依連結對象分成 Database／View／Document 三個多載，四個 set 方法都回 boolean；最後一定要 save，文件寫 save 回 void，Notes 12.0.2 的 jar 裡宣告的是 int。"
pubDate: 2026-12-31T07:30:00+08:00
lang: zh-TW
tags:
  - "Java"
slug: java-outline
sources:
  - title: "Outline class (Java)（Represents an outline in a database、導覽與操作方法、createOutline／getOutline）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESOUTLINE_CLASS_JAVA.html"
  - title: "createEntry (Outline - Java)（八個多載、after 預設 true、asChild 預設 false、複製既有 entry）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATEENTRY_METHOD_OUTLINE_JAVA.html"
  - title: "moveEntry (Outline - Java)（asChild 預設在 Release 5.0.2 改為 false、after false 加 asChild true 會丟例外）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MOVEENTRY_METHOD_OUTLINE_JAVA.html"
  - title: "setNoteLink (OutlineEntry - Java)（Database／Document／View 三個多載、設定 OUTLINE_TYPE_NOTELINK 與對應 entry class）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETNOTELINK_METHOD_OUTLINEENTRY_JAVA.html"
  - title: "Level (OutlineEntry - Java)（Read-only、Level 0 is the top level）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LEVEL_PROPERTY_OUTLINEENTRY_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "Outline"
  - "OutlineEntry"
apiLang: "java"
cover: "/covers/java-outline.webp"
coverStyle: "paper-craft"
---

公司新增了一個部門，你要在幾十個資料庫的導覽 outline 裡，把「報表」加到「業務」底下當子項目。你打開 Java 版的 `OutlineEntry` 類別頁，看到屬性清單寫著「Level through getLevel and setLevel」，於是打算先建 entry 再 `setLevel(1)`。結果一編譯就失敗：`setLevel` 這個方法不存在。

在 Java 裡，entry 放在樹的哪裡，只能在 `createEntry` 或 `moveEntry` 時用參數決定。[LotusScript 那篇](/domino-news/posts/notes-outline/)整理了 outline 的屬性、常數和走訪方式，這篇講 Java 改 outline 結構時要注意的參數、多載，以及文件跟 Notes.jar 對不上的地方。

---

## 重點摘要

- **位置靠三個參數。** [`createEntry`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATEENTRY_METHOD_OUTLINE_JAVA.html) 和 `moveEntry` 用 `referenceEntry`、`after`、`asChild` 決定新 entry 放在哪。`after` 預設 true，`asChild` 預設 false。
- **Level 只能讀。** [`Level`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LEVEL_PROPERTY_OUTLINEENTRY_JAVA.html) 屬性頁寫 Read-only，類別頁卻列了 `setLevel`。我用 `javap` 查 Notes 12.0.2 的 Notes.jar，`OutlineEntry` 只有 `getLevel()`。
- **asChild 的預設值不一致，參數全寫。** 舊的 `addEntry` 預設 true，[`moveEntry`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MOVEENTRY_METHOD_OUTLINE_JAVA.html) 在 Release 5.0.2 改成 false。官方 createEntry 範例的說明寫「as a subentry」，程式卻傳 `asChild=false`。
- **setNoteLink 依對象分三個多載。** [`setNoteLink`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETNOTELINK_METHOD_OUTLINEENTRY_JAVA.html) 收 `Database`、`View` 或 `Document`，entry class 跟著參數型別決定。四個 set 方法都回 `boolean`。
- **最後一定要 save。** 不 save，改動在程式結束時就不見了。文件寫 `save()` 回 `void`，Notes 12.0.2 的 Notes.jar 宣告的是 `int`，回傳值的意思官方沒寫。

---

## entry 放在哪：referenceEntry、after、asChild

[`Outline`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESOUTLINE_CLASS_JAVA.html) 的 `createEntry` 有八個多載，完整的一個是：

```java
public OutlineEntry createEntry(String entryName, OutlineEntry referenceEntry,
                                boolean after, boolean asChild) throws NotesException
```

三個參數的意思，照官方說明：

- `referenceEntry`：新 entry 要放在哪個 entry 的前面或後面。
- `after`：「true (default) to place the entry after the specified reference entry」。
- `asChild`：「true to place the entry as a child of the specified reference entry. The default is false.」

所以「放到『業務』底下當子項目」寫成 `outline.createEntry("報表", sales, true, true)`。`sales` 已經有子項目時，新的子項目排在第幾個，官方沒有寫；建完後可以用 `getChild(sales)` 和 `getNextSibling` 走一遍確認。

`moveEntry` 用同樣三個參數搬動 entry，連子項目一起搬。moveEntry 頁把 asChild 寫成「a child of the preceding entry」，我的理解是 `after` 為 true 時就是 `referenceEntry`；`referenceEntry` 已經有子項目時，官方沒寫新位置排在哪，搬完用 `getParent` 確認。官方還寫了兩個規則：

- 「If "boolean after" is false and "boolean asChild" is true, an exception is raised.」這句出自 `moveEntry` 頁，`addEntry` 頁也有同樣的規則；`createEntry` 頁沒有，但我會避開這個組合。
- 「Moving an entry to the beginning of the outline makes it a top-level (level 0) entry.」官方範例 `outline.moveEntry(entry, outline.getFirst(), false)` 就是把 entry 移到最前面，變成最上層。

## Level 只能讀，類別頁的 setLevel 不存在

`OutlineEntry` 類別頁的屬性清單寫「Level through getLevel and setLevel」。但 `Level` 屬性頁寫「Read-only. The level of this entry.」，語法只列 `getLevel()`，說明是「Level 0 is the top level.」。

兩頁說法不一致，我用 `javap` 查 Notes 12.0.2 的 Notes.jar：`lotus.domino.OutlineEntry` 只有 `public abstract int getLevel()`，沒有 `setLevel`。所以寫 `entry.setLevel(1)` 會編譯失敗，要改層級只能用 `moveEntry`。

這跟 [Java 改 view 欄位設計那篇](/domino-news/posts/java-viewcolumn/)的情況剛好相反：那邊 `ViewColumn` 的屬性頁寫 Read-only，類別頁列了 `setPosition`，jar 裡卻真的有 `setPosition(int)`。兩次都是類別頁跟屬性頁不一致，結果卻一次有、一次沒有，所以碰到這種情況我會直接查 jar。

## asChild 的預設值：不同方法不一樣

`asChild` 省略時的行為，三個方法寫的不同：

| 方法 | asChild 省略時 | 備註 |
|---|---|---|
| `createEntry` | false | 除了 `createEntry(String)`，其他多載都是 Release 5.0.2 新增 |
| `moveEntry` | false | 「The parameter default changed to false in Release 5.0.2.」 |
| `addEntry` | true | 「obsolete as of Release 5.0.2」，官方建議改用 `createEntry` |

官方 createEntry 範例也有一處對不上。範例說明是「This agent creates an entry as a subentry to the first entry in an outline.」，程式卻是：

```java
OutlineEntry entry = outline.createEntry("Some Documents", outline.getFirst(), true, false);
```

照參數說明，`asChild=false` 會放在第一個 entry 的後面、同一層，不是子項目。要當子項目，第四個參數要傳 `true`。

因為預設值有新舊差異，範例又跟說明對不上，我在程式裡一律把 `after` 和 `asChild` 寫出來，不靠預設值。

## 複製 entry：createEntry 的另一組多載

`createEntry` 的第一個參數也可以是 `OutlineEntry`：「The createEntry(OutlineEntry fromEntry) methods create a copy of an existing outline entry and add it to the outline.」官方範例把第一個 entry 複製一份，放到第二個 entry 後面：

```java
OutlineEntry entryA = outline.getFirst();
OutlineEntry entryB = outline.getNext(entryA);
outline.createEntry(entryA, entryB, true, false);
outline.save();
```

同一個 outline 裡要在好幾個位置放設定相同的項目，可以先設好一個，再用這組多載複製到其他位置。

## 連結：setNoteLink 的三個多載

Java 的 `setNoteLink` 依連結對象分成三個多載：

```java
public boolean setNoteLink(Database db) throws NotesException
public boolean setNoteLink(Document doc) throws NotesException
public boolean setNoteLink(View view) throws NotesException
```

官方說明：「This method sets the outline entry type to OUTLINE_TYPE_NOTELINK and the entry class to OUTLINE_CLASS_DATABASE, OUTLINE_CLASS_DOCUMENT, or OUTLINE_CLASS_VIEW depending on the particular method.」entry class 由你呼叫哪個多載決定。

其他三個 set 方法：

- `setNamedElement(Database db, String elementName, int entryClass)`：用名稱連到 view、form、page 等，entry class 自己給。
- `setURL(String url)`：type 變成 `OUTLINE_TYPE_URL`。
- `setAction(String formula)`：type 變成 `OUTLINE_TYPE_ACTION`。

四個都回 `boolean`，官方寫「true if the link is set successfully」這一類的說明。程式裡檢查回傳值，設失敗就不要 save。

讀回來時，`getDocument()`、`getView()`、`getDatabase()` 官方都寫成 resource link「or null」，各自只在特定 type 和 entry class 下適用（`getDatabase()` 還包含 `OUTLINE_TYPE_NAMEDELEMENT`）。例如 `getView()` 只在 type 是 `OUTLINE_TYPE_NOTELINK`、entry class 是 `OUTLINE_CLASS_DOCUMENT` 或 `OUTLINE_CLASS_VIEW` 時才有用。

## save：一定要呼叫，回傳值別依賴

`createEntry`、`moveEntry`、`removeEntry` 的頁面都寫了「You must save the outline or the effect of this method is lost when the program exits.」改完最後呼叫一次 `outline.save()`。

`save` 頁的語法寫 `public void save()`，但 Notes 12.0.2 的 Notes.jar 宣告的是 `public abstract int save() throws lotus.domino.NotesException`。`int` 代表什麼官方沒寫，所以我只呼叫、不讀回傳值。

另外，`removeEntry` 會連子項目一起刪，刪掉之後再碰那些 entry 會丟例外：「An attempt to access entries removed with this method throws an exception.」

## 一段完整範例：把「報表」加到「業務」底下

```java
import lotus.domino.*;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        Outline outline = null;
        OutlineEntry sales = null;
        OutlineEntry report = null;
        try {
            Session session = getSession();
            Database db = session.getAgentContext().getCurrentDatabase();
            outline = db.getOutline("MainNav");
            if (outline == null) return;

            // 找 label 是「業務」的 entry（getNext 不限同層，會走到子項目）
            sales = outline.getFirst();
            while (sales != null && !"業務".equals(sales.getLabel())) {
                OutlineEntry next = outline.getNext(sales);
                sales.recycle();
                sales = next;
            }
            if (sales == null) return;

            // 參數全寫：放在「業務」後面、當它的子項目
            report = outline.createEntry("報表", sales, true, true);
            report.setLabel("報表");
            boolean ok = report.setNamedElement(db, "Sales Reports",
                                                OutlineEntry.OUTLINE_CLASS_VIEW);
            if (!ok) {
                System.out.println("連結設定失敗，不存檔");
                return;
            }
            outline.save();
            System.out.println("新增完成，level=" + report.getLevel());
        } catch (NotesException e) {
            e.printStackTrace();
        } finally {
            try {
                if (report != null) report.recycle();
                if (sales != null) sales.recycle();
                if (outline != null) outline.recycle();
            } catch (NotesException e) {
                // 忽略 recycle 時的錯誤
            }
        }
    }
}
```

`createEntry` 的第一個參數官方只寫「The name of the entry」，官方範例建完後又呼叫一次 `setLabel`，這裡照做。設定失敗時直接 `return`、不呼叫 `save`；照 save 頁的說法，沒存檔的改動在程式結束時就不會留下。

## 同類別在其他語言

- **LotusScript**：`NotesOutline`／`NotesOutlineEntry`，`Level` 一樣唯讀。屬性、常數與走訪見 [LotusScript 那篇](/domino-news/posts/notes-outline/)。
- **SSJS**：`NotesOutline`／`NotesOutlineEntry`，方法名稱跟 Java 一樣（SSJS 頁沒列 recycle），`Level` 一樣唯讀。
- **Java 這端要記住的**：位置只能靠 `createEntry`／`moveEntry` 的參數，`after` 和 `asChild` 全部寫明；`setNoteLink` 選對多載；四個 set 方法檢查回傳值；改完 `save()`，物件要 recycle（見 [Java 的 recycle](/domino-news/posts/java-recycle-memory/)）。
