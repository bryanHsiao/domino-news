---
title: "SSJS 盤點 rich text 裡的 doclink：DocUnID 全是 0 就不是連文件，目標屬性都能改寫"
description: "在 XPages 後端用 SSJS 處理既有文件裡的 doclink 和 section。doclink 這邊：用 navigator 的 getFirstElement／getNextElement 配 RTELEM_TYPE_DOCLINK 一個個走；DocUnID、ViewUnID 沒指向目標時是 32 個 0，可以用來判斷連的是文件、view 還是資料庫；DBReplicaID、ServerHint、DocUnID、ViewUnID 都可讀可寫，能用來改目標；HotSpotText 只能改 hotspot 連結，而且不能設成空字串；SSJS 文件沒有列 removeLinkage。section 這邊：beginSection 要給 bar color 就得連 title style 一起給，remove 會連 section 裡的內容一起刪。"
pubDate: 2026-12-26T07:30:00+08:00
lang: zh-TW
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-richtext-doclink-section
sources:
  - title: "NotesRichTextDoclink (JavaScript)（用 navigator 配 RTELEM_TYPE_DOCLINK 取得、屬性與方法清單、hotspot 文字的取法）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink.html"
  - title: "DocUnID (NotesRichTextDoclink - JavaScript)（Read-write、沒指向文件時是 32 個 0）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink_DocUnID.html"
  - title: "HotSpotText (NotesRichTextDoclink - JavaScript)（空字串表示不是 hotspot、只能對 hotspot 連結設、不能設成空字串）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink_HotSpotText.html"
  - title: "NotesRichTextSection (JavaScript)（用 navigator 配 RTELEM_TYPE_SECTION 取得、remove 連內容一起刪）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextSection.html"
  - title: "beginSection (NotesRichTextItem - JavaScript)（三種多載、expand 預設收合、不能包既有內容）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextItem_beginSection.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextDoclink"
  - "RichTextSection"
apiLang: "ssjs"
cover: "/covers/ssjs-richtext-doclink-section.webp"
coverStyle: "pencil-sketch"
---

你接手一個 XPages 應用，舊文件的 Body 裡有不少 doclink，指向另一個資料庫。後來那個資料庫搬了家，replica ID 換了，舊連結點下去就找不到。你想寫一段 SSJS 批次程式：把每份文件裡的 doclink 找出來，看它連到哪裡，該改的改掉。

這件事 SSJS 做得到，因為 doclink 的目標屬性大多是可寫的。這篇先講怎麼走訪、怎麼判斷一個 doclink 連的是什麼、能改哪些地方，最後補上同樣放在 rich text 裡的可折疊 section。怎麼**建立** doclink 和 section，[Java 那篇](/domino-news/posts/java-richtext-doclink-section/)講過，SSJS 的用法相同。

---

## 重點摘要

- **走訪用 navigator。** 官方寫法是「use the RichTextNavigator methods in conjunction with the type RTELEM_TYPE_DOCLINK」。`getFirstElement`／`getNextElement` 找不到時回 `null`，用來當迴圈條件剛好。
- **DocUnID、ViewUnID 是 32 個 0，表示沒有指向那一類目標。** [`DocUnID`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink_DocUnID.html) 頁原文：「If the doclink does not target a document, this property is 32 zeros.」ViewUnID 也一樣。用這兩個值就能分出文件連結、view 連結和資料庫連結。
- **目標屬性都可讀可寫。** `DBReplicaID`、`ServerHint`、`DocUnID`、`ViewUnID`、`DisplayComment` 在官方頁都標「Read-write」，所以可以直接改寫目標，改完存文件。
- **HotSpotText 有兩條限制。** 只能對 hotspot 連結設，而且不能設成空字串。普通 doclink 沒辦法靠它變成 hotspot，hotspot 也沒辦法靠它變回普通連結。
- **SSJS 文件沒有 removeLinkage。** Java 有這個方法（只拆連結、留下文字），SSJS 的類別頁沒有列，對應的頁面也不存在。SSJS 文件裡只有整個刪掉的 `remove()`。
- **section 的 remove 會連內容一起刪。** 官方原文：「Removes the section and everything in the section.」

---

## 走訪：把 item 裡的 doclink 一個個找出來

既有的 doclink，[`NotesRichTextDoclink`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink.html) 類別頁指定從 navigator 取。SSJS 的 `getFirstElement(type)` 和 `getNextElement(type)` 回傳型別是 `NotesBase`，找不到就回 `null`：

```javascript
var rt:NotesRichTextItem = doc.getFirstItem("Body");
var nav:NotesRichTextNavigator = rt.createNavigator();

var link:NotesRichTextDoclink = nav.getFirstElement(RichTextItem.RTELEM_TYPE_DOCLINK);
while (link != null) {
    print(link.getDBReplicaID() + " / " + link.getDocUnID());
    link = nav.getNextElement(RichTextItem.RTELEM_TYPE_DOCLINK);
}
```

`get` 系列只能取 doclink、section、表格、附件、OLE 這些物件型元素，拿文字段落會丟例外，這點在 [SSJS navigator 那篇](/domino-news/posts/ssjs-richtext-navigator/)講過。

## 判斷：這個 doclink 連到哪裡

doclink 可以連文件、view 或整個資料庫。類別上沒有一個「連結類型」屬性，但兩個 UNID 屬性的說明給了判斷依據：

- `DocUnID`：「If the doclink does not target a document, this property is 32 zeros.」
- `ViewUnID`：「If the doclink does not target a view, this property is 32 zeros.」

所以可以這樣分：

| DocUnID | ViewUnID | 判斷 |
|---|---|---|
| 不是全 0 | （不看） | 文件連結 |
| 全 0 | 不是全 0 | view 連結 |
| 全 0 | 全 0 | 資料庫連結 |

先看 `DocUnID` 是故意的。官方沒有說文件連結的 `ViewUnID` 會不會有值，先判斷文件就不用管這一點。這張表是從上面兩句推出來的，官方沒有整理成這種分類。

```javascript
var ZERO = "00000000000000000000000000000000";

function linkKind(link:NotesRichTextDoclink) {
    if (String(link.getDocUnID()) != ZERO) return "document";
    if (String(link.getViewUnID()) != ZERO) return "view";
    return "database";
}
```

（`String(...)` 是為了把回傳值轉成 JavaScript 字串再比較，不用去想它是不是 Java 字串。）

另外兩個常用的屬性：`ServerHint` 是目標資料庫所在的伺服器，官方說「This property is an empty string if the database is local.」；`DisplayComment` 是連結的說明文字（官方原文「Comment text of the doclink.」）。

## 改寫：目標屬性可以直接改

官方把這幾個屬性都標成「Read-write」，SSJS 的寫法是 get／set 成對：

| 屬性 | 讀 | 寫 |
|---|---|---|
| DBReplicaID | `getDBReplicaID()` | `setDBReplicaID(replicaid)` |
| ServerHint | `getServerHint()` | `setServerHint(server)` |
| DocUnID | `getDocUnID()` | `setDocUnID(unid)` |
| ViewUnID | `getViewUnID()` | `setViewUnID(unid)` |
| DisplayComment | `getDisplayComment()` | `setDisplayComment(comment)` |

回到開頭的情境，把指向舊資料庫的連結改指新的 replica ID：

```javascript
var OLD_REPLICA = "舊資料庫的 replica ID";
var NEW_REPLICA = "新資料庫的 replica ID";

var rt:NotesRichTextItem = doc.getFirstItem("Body");
var nav:NotesRichTextNavigator = rt.createNavigator();
var changed = 0;

var link:NotesRichTextDoclink = nav.getFirstElement(RichTextItem.RTELEM_TYPE_DOCLINK);
while (link != null) {
    if (String(link.getDBReplicaID()) == OLD_REPLICA) {
        link.setDBReplicaID(NEW_REPLICA);
        changed++;
    }
    link = nav.getNextElement(RichTextItem.RTELEM_TYPE_DOCLINK);
}

if (changed > 0) {
    doc.save();   // 後端改動要存文件才會寫回
}
```

這段只改了 replica ID。如果資料庫換了伺服器，`ServerHint` 也要一起改；文件連結帶著 `DocUnID`、view 連結帶著 `ViewUnID`，新資料庫裡對應的 UNID 如果跟舊的不一樣，連結還是開不到，要另外對照、一起改。官方只說這些屬性可寫，沒有示範整套搬家流程，所以批次跑之前先挑幾份文件試，改完在 Notes client 裡點點看。

## hotspot 文字：能讀，改的時候有限制

doclink 有兩種樣子：一種是 rich text 裡的小圖示，一種是一段可以點的文字，也就是 hotspot。[`HotSpotText`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextDoclink_HotSpotText.html) 頁的說明有三句：

- 「If this property is an empty string, the doclink is not a hotspot doclink.」
- 「You can set this property only for a hotspot doclink.」
- 「You cannot set this property to an empty string.」

所以 `getHotSpotText()` 回空字串就表示是普通的圖示連結。改字只能改已經是 hotspot 的連結；想把普通連結變成 hotspot，或把 hotspot 變回圖示，都不能靠這個屬性。hotspot 文字的格式用 `getHotSpotTextStyle()` 讀（唯讀），改用 `setHotSpotTextStyle(style)`。

讀 hotspot 文字還有一個小地方：類別頁說可以「navigating to the doclink, enclosing it in a RichTextRange, and retrieving the associated text with TextRun」，但 `TextRun` 屬性頁又寫它對 `RTELEM_TYPE_DOCLINK`「meaningless」。兩頁說法不一致，直接用 `getHotSpotText()` 比較單純。

## 刪除：SSJS 文件裡只有 remove

`remove()` 把整個 doclink 從 rich text item 拿掉。Java 另外有 `removeLinkage()`，Java 頁的說明是「Removes the doclink link from the rich text item while keeping hotspot text and formatting」，Release 8.5 起才有。

SSJS 的 `NotesRichTextDoclink` 類別頁沒有列這個方法，照 SSJS 頁的命名規則去找 `r_domino_RichTextDoclink_removeLinkage.html` 也是 404。SSJS 底下能不能呼叫到它，官方沒寫；要用的話，先在自己的環境試過再放進正式程式。

## section：建立和刪除各有一個要注意的地方

可折疊的 section 由 [`NotesRichTextSection`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextSection.html) 代表，一樣用 navigator 配 `RTELEM_TYPE_SECTION` 取得。建立方式是 `RichTextItem` 上的 `beginSection` 加 `endSection`，把中間寫的內容包起來，官方也寫明「You cannot create a section containing existing rich text.」（細節見 [Java 那篇](/domino-news/posts/java-richtext-doclink-section/)）。

SSJS 版 [`beginSection`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextItem_beginSection.html) 有三種多載：

```javascript
beginSection(title:string)
beginSection(title:string, titlestyle:NotesRichTextStyle)
beginSection(title:string, titlestyle:NotesRichTextStyle, barcolor:NotesColorObject, expand:boolean)
```

沒有只給標題和 bar color 的版本。想指定 bar color，就得連 title style 一起傳，`expand` 也要給（預設是 `false`，也就是收合）：

```javascript
var titleStyle:NotesRichTextStyle = session.createRichTextStyle();
titleStyle.setBold(RichTextStyle.YES);
var bar:NotesColorObject = session.createColorObject();
bar.setRGB(220, 230, 241);

rt.beginSection("明細", titleStyle, bar, true);   // 建立時就展開
rt.appendText("項目 A、項目 B、項目 C");
rt.endSection();
doc.save();
```

（`setBold` 為什麼收常數不收 `true`，見 [SSJS 給 rich text 上格式那篇](/domino-news/posts/ssjs-richtext-style/)。）

刪除時要注意：section 的 `remove()` 是「Removes the section and everything in the section.」，裡面的內容會一起刪掉，跟 doclink 的 `remove()` 只拿掉連結本身不同。

其他屬性：`getTitle()`／`setTitle()` 讀寫標題；`isExpanded()`／`setExpanded(flag)` 讀寫展開狀態。`IsExpanded` 頁有一段 Release 6 的備註：section 在程式執行的情境（預覽、閱讀、編輯或列印）設成「Don't auto expand or collapse」（預設值）時，讀到的值才可靠；設成「Auto-expand section」或「Auto-collapse section」就不準（官方沒說之後的版本是否仍是這樣）。`BarColor`、`TitleStyle` 標唯讀，但另有 `setBarColor`、`setTitleStyle` 可以改。

## 同類別在其他語言

- **LotusScript**：`NotesRichTextDocLink`／`NotesRichTextSection`，屬性名是 `DocUNID`／`ViewUNID`。兩個類別的完整介紹見 [NotesRichTextDocLink 與 NotesRichTextSection 那篇](/domino-news/posts/notes-rich-text-doclink/)。
- **Java**：`RichTextDoclink`／`RichTextSection`，`get*` 回 `Base` 要 cast，物件要 recycle；文件上有 `removeLinkage()`。見 [Java 那篇](/domino-news/posts/java-richtext-doclink-section/)。
- **SSJS 這端要記住的**：用 `null` 判斷走訪結束、用 32 個 0 判斷連結目標、目標屬性可寫但改完要 `doc.save()`、`HotSpotText` 不能設成空字串，以及文件上沒有 `removeLinkage`。
