---
title: "SSJS 把 Notes outline 搬到 XPages 導覽：getOutline 找不到會丟例外，隱藏設定要分開讀"
description: "XPages 改版時，想沿用資料庫裡現成的 Notes outline 當網頁導覽，可以在 SSJS 用 NotesOutline／NotesOutlineEntry 把它讀出來，交給 repeat 顯示。這篇講讀的時候會絆人的地方：database.getOutline 找不到 outline 時不回 null，而是丟例外；隱藏有 isHidden、isHiddenFromWeb、hide formula 三套設定，isHidden 讀取時看的是目前使用者的情境，這組 API 也不會替你算 hide formula；用 getLevel 縮排、用 getType 決定連結要讀 getURL 還是 getNamedElement。最後補一個寫入時的差異：SSJS 的 createEntry 頁沒列帶 asChild 的字串多載，照文件寫，建子項目要先 createEntry 再 moveEntry。"
pubDate: 2027-01-01T07:30:00+08:00
lang: zh-TW
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-outline
sources:
  - title: "NotesOutline (JavaScript)（Represents an outline in a database、導覽與操作方法）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Outline.html"
  - title: "getOutline (NotesDatabase - JavaScript)（An exception occurs if the outline does not exist、官方範例用 try/catch）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_getOutline.html"
  - title: "IsHidden (NotesOutlineEntry - JavaScript)（讀取時是目前使用者情境、寫入時是所有情境、精確控制要看 IsHiddenFromWeb 等）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_OutlineEntry_IsHidden.html"
  - title: "Type (NotesOutlineEntry - JavaScript)（OutlineEntry.OUTLINE_TYPE_URL／NAMEDELEMENT／NOTELINK／ACTION 等常數）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_OutlineEntry_Type.html"
  - title: "createEntry (NotesOutline - JavaScript)（語法列出六個多載、字串版只到 referenceEntry）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Outline_createEntry.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "Outline"
  - "OutlineEntry"
apiLang: "ssjs"
cover: "/covers/ssjs-outline.webp"
coverStyle: "stained-glass"
---

一個用了十幾年的 Notes 應用要改成 XPages。左邊的導覽在 Notes 裡是一個 outline，有三層、二十幾個項目，有些項目設了「網頁上隱藏」，有些用 hide formula 依角色隱藏。你不想在 XPages 裡再手刻一份，打算用 SSJS 把這個 outline 讀出來，丟給 repeat 顯示。

讀 outline 用的是 `NotesOutline` 和 `NotesOutlineEntry`。[LotusScript 那篇](/domino-news/posts/notes-outline/)整理了屬性和常數，[Java 那篇](/domino-news/posts/java-outline/)講用參數改樹狀結構。這篇講在 XPages 用 SSJS 讀 outline 時要注意的地方：取得 outline、判斷隱藏、決定連結目標，最後補一個寫入時 SSJS 文件跟 Java 不一樣的地方。

---

## 重點摘要

- **找不到 outline 會丟例外。** [`getOutline`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_getOutline.html) 頁寫「An exception occurs if the outline does not exist.」，要用 `try/catch` 包，不能只判 `null`。
- **隱藏有三套設定。** [`isHidden()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_OutlineEntry_IsHidden.html) 讀取時是「hidden in the current user context」，網頁上隱藏看 `isHiddenFromWeb()`，依條件隱藏看 `getUseHideFormula()` 和 `getHideFormula()`。`NotesOutlineEntry` 沒有替你算 hide formula 的方法，只拿得到文字；`isHidden()` 讀取時會不會把它算進去，官方沒寫。
- **用 getLevel 縮排，用 getType 決定連結。** [`getType()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_OutlineEntry_Type.html) 回 `OutlineEntry.OUTLINE_TYPE_URL` 就讀 `getURL()`，回 `OUTLINE_TYPE_NAMEDELEMENT` 就讀 `getNamedElement()`。
- **隱藏的父項目要連子項目一起略過。** 只略過父項目，照 `getNext` 的走訪順序（depth-first，這是推論），它的子項目會掛到別的父項目下面。
- **SSJS 文件沒列帶 asChild 的字串多載。** [`createEntry`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Outline_createEntry.html) 的語法只列到 `createEntry(entryName, referenceEntry)`，照文件寫，建子項目要先 `createEntry` 再 `moveEntry`。

---

## 取得 outline：要 try/catch，不是判 null

[`NotesOutline`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Outline.html) 從 `database.getOutline(name)` 取得。SSJS 的 `getOutline` 頁特別寫了一句：

> An exception occurs if the outline does not exist.

所以 outline 名稱打錯，或某個資料庫沒有這個 outline 時，你拿到的不是 `null`，而是一個例外。官方範例也是用 `try/catch` 包起來：

```javascript
var outline:NotesOutline;
try {
    outline = database.getOutline("MainNav");
} catch (e) {
    return [];   // 沒有這個 outline，回空的導覽
}
```

`getOutline` 的參數是 outline 的名稱。

## 判斷隱藏：三套設定分開讀

outline entry 的隱藏有三種設定方式，SSJS 頁各自寫得很清楚：

| 方法 | 官方說明 |
|---|---|
| `isHidden()` | 「Indicates whether an entry is hidden in the current user context (read) or hides the entry in all contexts (write).」 |
| `isHiddenFromWeb()` | 「Indicates whether an entry is hidden in the context of a Web browser.」 |
| `getUseHideFormula()`／`getHideFormula()` | 「Indicates whether an entry is hidden when the hide formula is true.」／hide formula 的文字 |

`isHidden()` 讀的是「目前使用者的情境」，官方說這個情境「can be the Notes client or a Web browser」。它會不會把 hide formula 算進去，官方沒有寫。`isHidden()` 頁自己也建議：「To read and write the hide properties with precision, see IsHiddenFromNotes, IsHiddenFromWeb, HideFormula, and UseHideFormula.」

`isHidden()` 的結果取決於「目前使用者情境」，在 XPages 伺服器端算是哪個情境，官方沒寫，所以範例不靠它，只讀網頁和 formula 這兩項：

- `isHiddenFromWeb()` 是 true：這個項目在 Notes 裡本來就不給網頁看，直接略過。
- `getUseHideFormula()` 是 true：`getHideFormula()` 回的是 formula 的文字。`NotesOutlineEntry` 沒有提供算 formula 的方法，這類項目要嘛先略過，要嘛照 formula 的意思在 XPages 端另外寫判斷。我在範例裡先略過，比較不會把該藏的東西露出來。

## 決定連結：看 getType

entry 指向什麼，由 [`getType()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_OutlineEntry_Type.html) 決定。SSJS 頁列的常數是 `OutlineEntry.OUTLINE_TYPE_URL`、`OUTLINE_TYPE_NAMEDELEMENT`、`OUTLINE_TYPE_NOTELINK`、`OUTLINE_TYPE_ACTION` 等，前綴寫的是 `OutlineEntry.`。各種 type 要讀的方法：

- `OUTLINE_TYPE_URL`：`getURL()`，官方寫「This property applies if the outline entry type is OUTLINE_TYPE_URL.」
- `OUTLINE_TYPE_NAMEDELEMENT`：`getNamedElement()` 回元素名稱，`getEntryClass()` 告訴你是 view、form 還是 page。
- `OUTLINE_TYPE_NOTELINK`：`getView()`、`getDocument()`、`getDatabase()`，官方寫成「or null」，各自只在特定 entry class 下適用。
- `OUTLINE_TYPE_ACTION`：`getFormula()` 回的是 Notes 用的 formula 動作文字，要在 XPages 做同樣的事得另外寫。

Notes 的 view 名稱要對應到 XPages 的哪一頁，每個應用都不一樣，所以範例只把元素名稱交出去，網址怎麼組由你的 XPages 決定。

## 走訪順序與縮排：用 getLevel

`getLevel()` 回這個 entry 的層級，「Level 0 is the top level.」，拿來縮排剛好。

走訪用 `getFirst()` 加 `getNext()`。`getNext` 頁寫「Gets the entry immediately following a specified entry」，`getNextSibling` 頁則特別寫「at the same level」，兩頁對照起來，`getNext` 不限同一層。[LotusScript 那篇](/domino-news/posts/notes-outline/)也說 `GetNext` 是 depth-first，會先走進子項目。

這帶出一個要處理的地方：父項目被略過時，它的子項目還是會在後面一個個走到。如果只略過父項目，子項目就會顯示在上一個父項目底下。範例用「記住被略過的 level，後面 level 比它大的都一起略過」來處理。這是照 depth-first 的順序推出來的，outline 很複雜時，先印一次 label 和 level 確認順序。

## 一段完整範例：把 outline 轉成 repeat 用的陣列

放在 server-side script library：

```javascript
function getNavItems(outlineName) {
    var items = [];
    var outline:NotesOutline;
    try {
        outline = database.getOutline(outlineName);
    } catch (e) {
        return items;                       // 沒有這個 outline
    }

    var skipBelow = -1;                     // 被略過的父項目 level；-1 表示沒有
    var entry:NotesOutlineEntry = outline.getFirst();
    while (entry != null) {
        var level = entry.getLevel();
        if (skipBelow >= 0 && level > skipBelow) {
            entry = outline.getNext(entry); // 被略過的父項目底下，一起略過
            continue;
        }
        skipBelow = -1;

        if (entry.isHiddenFromWeb() || entry.getUseHideFormula()) {
            skipBelow = level;              // 略過這一項和它的子項目
            entry = outline.getNext(entry);
            continue;
        }

        var target = "";
        var type = entry.getType();
        if (type == OutlineEntry.OUTLINE_TYPE_URL) {
            target = entry.getURL();
        } else if (type == OutlineEntry.OUTLINE_TYPE_NAMEDELEMENT) {
            target = entry.getNamedElement();
        }
        items.push({ label: entry.getLabel(), level: level, type: type, target: target });

        entry = outline.getNext(entry);
    }
    return items;
}
```

XPage 要先在 Resources 加入這個 script library（例如 `<xp:script src="/nav.jss" clientSide="false" />`），再用 repeat 顯示，`level` 拿來算縮排：

```xml
<xp:repeat value="#{javascript:getNavItems('MainNav')}" var="item">
    <xp:div style="#{javascript:'padding-left:' + (item.level * 16) + 'px'}">
        <xp:text value="#{javascript:item.label}" />
    </xp:div>
</xp:repeat>
```

範例只顯示 label。`target` 要接成連結時，照上一節說的，依 `type` 和你的 XPages 網址規則組出來。

## 寫入時的差異：建子項目要分兩步

如果你也想從 XPages 改 outline，要注意 SSJS 的 [`createEntry`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Outline_createEntry.html) 頁跟 Java 不一樣。SSJS 頁的語法列了六個：複製用的 `createEntry(fromEntry, …)` 四個，加上 `createEntry(entryName)` 和 `createEntry(entryName, referenceEntry)`。Java 版另外有 `createEntry(String, OutlineEntry, boolean, boolean)`，可以一次指定 `after` 和 `asChild`，SSJS 頁沒列（只帶 `after` 的 `createEntry(String, OutlineEntry, boolean)` 也沒列）。

SSJS 頁的參數表還是寫了 `after` 和 `asChild`，但照語法列，帶這兩個參數的只有 `fromEntry` 那幾個多載。只照 SSJS 文件寫的話，要用名稱建一個子項目，分兩步：

```javascript
var e:NotesOutlineEntry = outline.createEntry("報表", sales);   // 先放在 sales 後面
outline.moveEntry(e, sales, true, true);                         // 再移成 sales 的子項目

var parent:NotesOutlineEntry = outline.getParent(e);              // 確認父項目真的是 sales
if (parent != null && String(parent.getLabel()) == String(sales.getLabel())) {
    outline.save();
}
```

`moveEntry` 頁寫 `asChild` 是「true to make the entry a child of the preceding entry」。我的理解是 `after` 為 true 時，前一個就是 `sales`；但 `sales` 已經有子項目時，官方沒寫新位置排在哪，所以範例搬完先用 `getParent` 確認父項目是 `sales` 才存檔。改完一定要 `save()`，`createEntry`、`moveEntry` 頁都寫了「You must save the outline or the effect of this method is lost when the program exits.」

## 同類別在其他語言

- **LotusScript**：`NotesOutline`／`NotesOutlineEntry`，屬性和常數的完整整理見 [LotusScript 那篇](/domino-news/posts/notes-outline/)。
- **Java**：`Outline`／`OutlineEntry`，`createEntry` 有帶 `after`、`asChild` 的字串多載；`setLevel` 不存在、`save()` 回傳型別等文件和 jar 不一致的地方，見 [Java 那篇](/domino-news/posts/java-outline/)。
- **SSJS 這端要記住的**：`getOutline` 找不到會丟例外；隱藏設定分開讀，hide formula 只拿得到文字；常數前綴寫 `OutlineEntry.`。
