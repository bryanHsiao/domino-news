---
title: "SSJS 讀改 rich text:navigator 的 get 系列拿不到文字段落,得走 range"
description: "你要在 XPages 後端讀一份 rich text:把裡面的表格一個個抓出來、或把內文某個字串整批替換掉。會用到兩個類別——RichTextNavigator(在 item 裡移動的游標)和 RichTextRange(一段選取區)。這篇講 SSJS 這端幾個會咬人的點:navigator 的 find* 回 boolean、get* 回元素,兩者都會移動目前位置;但 getNextElement 只能拿 table / section / doclink / 附件 / OLE 這些「物件型」元素,拿文字段落(TEXTPARAGRAPH)、文字 run、表格 cell 會丟 exception——那些要改走 RichTextRange。還有 findandReplace:拼字是小寫 and、回傳是 int(替換次數、不是成功旗標)、而且官方明說「range 跑完會被 reset」。"
pubDate: 2026-12-15T07:30:00+08:00
lang: zh-TW
slug: ssjs-richtext-navigator
tags:
  - "XPages"
  - "SSJS"
sources:
  - title: "NotesRichTextNavigator (JavaScript)(createNavigator 取得、find* 回 boolean 且移位、get* 回元素)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextNavigator.html"
  - title: "getNextElement (RichTextNavigator - JavaScript)(get* 只給物件型元素、TABLECELL/TEXTPARAGRAPH/TEXTRUN 丟例外、要走 RichTextRange)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextNavigator_getNextElement.html"
  - title: "findandReplace (RichTextRange - JavaScript)(回 int 替換次數、range 跑完 reset)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextRange_findandReplace.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextNavigator"
  - "RichTextRange"
apiLang: "ssjs"
cover: "/covers/ssjs-richtext-navigator.webp"
coverStyle: "minimalist-mono"
---

你在 XPages 後端拿到一份文件的 rich text item,想對裡面動刀:把內嵌的表格一個個抓出來讀、或把內文某個字串整批換掉。你翻 `NotesRichTextItem` 的 member list,`appendText`、`embedObject`、`getUnformattedText` 都在,但那些是**往裡面加東西、或整塊讀出來**;要「在 item 裡定位到某個元素、選一段、只改那一段」,得換兩個類別:`RichTextNavigator` 和 `RichTextRange`。

這兩個名字很容易讓人以為是同一件事的兩種寫法。不是。**navigator 是一個會移動的游標**——它在 rich text 裡前進、回報「現在停在哪個元素」;**range 是一段選取區**——有起點有終點,你對這段做替換、改樣式、刪除。navigator 負責找位置,range 負責改內容,兩個搭著用。

這篇講 SSJS 這端實際會咬人的幾個點:游標怎麼移、`get` 系列有個拿不到文字段落的硬限制、以及 `findandReplace` 的拼字、回傳值和「跑完 range 會失效」那一刀。

---

## 重點摘要

- **從 item 取得**:[`RichTextNavigator`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextNavigator.html) 官方 Access 寫「use the createNavigator method in RichTextItem or the Navigator property in RichTextRange」;`RichTextRange` 則「use the createRange method in RichTextItem」。即 `rt.createNavigator()`、`rt.createRange()`。
- **游標模型**:navigator 維護一個「目前位置」。`findFirstElement(type)` 回 `boolean`,官方「true if the element exists and the current position is reset」:找到就把游標移過去、沒找到回 `false` 且不動。`findNextElement` 要先有 `findFirstElement` 奠基,否則回 `false`。
- **招牌坑 ①:`get` 系列拿不到文字。** [`getNextElement`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextNavigator_getNextElement.html) 只收 `TABLE`(1)、`DOCLINK`(5)、`SECTION`(6)、`FILEATTACHMENT`(8)、`OLE`(9) 這些**物件型**元素;傳 `TABLECELL`(7)、`TEXTPARAGRAPH`(4)、`TEXTRUN`(3) 會**丟 exception**,官方對這幾種的指示是「Access these elements through NotesRichTextRange.」。想讀/改文字段落,就是得走 range。
- **招牌坑 ②:方法叫 `findandReplace`,小寫 and。** 不是 `findAndReplace`(那個 URL 直接 404)。而且它回傳 `int`,[官方](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextRange_findandReplace.html)說是「The number of replacements made.」,是**替換次數**,不是成功 / 失敗旗標。預設只換下一個,要全換加 `RT_REPL_ALL`。
- **招牌坑 ③:`findandReplace` 跑完 range 會 reset。** 官方一句「The range is reset after a findAndReplace operation.」——你不能換完一個字串、拿同一個 range 接著做別的事,得重新 `setBegin` / `setEnd`。在迴圈裡尤其要小心。
- **這一切都是後端改動**:跟 [XPages 塞 rich text 那篇](/domino-news/posts/ssjs-richtextitem/)一樣,改完要父 `NotesDocument` 的 `save()` 才落地,而且要想清楚由誰負責 save(見 [XPages 後端 NotesDocument](/domino-news/posts/ssjs-backend-document/))。

---

## 取得:createNavigator 與 createRange

兩個都從你手上那份 rich text item 長出來。先拿到後端 item(從後端 doc 的 `getFirstItem`,或資料源的 `getDocument().getFirstItem`),再:

```javascript
var rt:NotesRichTextItem = doc.getFirstItem("Body");
var nav:NotesRichTextNavigator = rt.createNavigator();
var range:NotesRichTextRange   = rt.createRange();
```

`RichTextNavigator` 的官方定義就一句「Represents a means of navigation in a rich text item.」,`RichTextRange` 是「Represents a range of elements in a rich text item.」。一個新建的 range 預設涵蓋整個 item 的頭到尾、`Type` 是 0(no type),還沒指到任何特定元素。

## navigator 的游標模型:find 回 boolean、get 回元素,兩者都會移位

navigator 最容易誤解的地方:它不是一個清單讓你 `for` 迴圈跑,而是**一支游標**。核心是一個「目前位置」,所有操作都圍著它轉。

分成兩組動詞:

- **`find*`**:在 item 裡**搜尋**某型別的元素。回 `boolean`。找到的話把游標移過去(官方:「true if the element exists and the current position is reset」),沒找到回 `false`、游標不動。
- **`get*`**:**取回**游標附近某型別的元素物件。回那個元素(或 `null`)。`get` 也會**移動游標**到取回的元素上。

所以典型寫法是 find 當「迴圈條件」、get 當「取值」,或直接用 `findFirst` + `findNext` 搭配:

```javascript
// 數一份 rich text 裡有幾個表格
var nav:NotesRichTextNavigator = rt.createNavigator();
var count = 0;
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {   // 值 1
    count = 1;
    while (nav.findNextElement()) {   // type 省略 = 沿用上次指定的型別
        count++;
    }
}
```

兩個細節別漏:`findNextElement()` 的 `type` 省略時,官方說「Defaults to the type last specified by a find method.」,會沿用 `findFirstElement` 給的型別,所以上面不用再傳一次。另外 `findNextElement` **必須先有 `findFirstElement`(或 `findNthElement`)奠基**,否則「returns false if a current position does not exist」:沒先定位就 `findNext`,永遠回 `false`。

要在前進的同時保住某個位置,用 `clone()`:它「Creates another RichTextNavigator object with the same position as the current one.」:複製一支停在原地的游標,一支繼續跑、一支留著當書籤。

## 招牌坑:get 系列拿不到文字段落——那是 range 的事

這是最容易中、而且 compile 不會擋、跑下去才炸的一個。

`getNextElement` 的型別參數**不收文字類**。官方列它能回的只有 `EmbeddedObject`、`RichTextDocLink`、`RichTextSection`、`RichTextTable`,對應 `TABLE`(1)、`DOCLINK`(5)、`SECTION`(6)、`FILEATTACHMENT`(8)、`OLE`(9) 這些**物件型**元素。你要是傳 `RTELEM_TYPE_TEXTPARAGRAPH`(4)、`RTELEM_TYPE_TEXTRUN`(3) 或 `RTELEM_TYPE_TABLECELL`(7) 想拿一段文字,它不是回 `null`,而是**丟 exception**。官方對這三種的指示是一句話:「Access these elements through NotesRichTextRange.」。

換句話說,navigator 的 `get` 只負責「把整塊物件(表格、區段、附件…)交給你」;**文字本身要透過 range 去讀 / 改**。這條界線把兩個類別的分工講得很清楚:

- 要抓「一個表格物件」「一個可折疊 section」→ `nav.getNextElement(型別)`。
- 要讀 / 改「一段文字」→ `rt.createRange()`,搭 navigator 定出起訖,再操作 range。

`find*` 系列的型別清單比 `get*` 寬(八種型別都收,包含 TEXTPARAGRAPH / TEXTRUN),所以你**可以** `findFirstElement(RTELEM_TYPE_TEXTPARAGRAPH)` 去定位到某段文字——但定位到之後,要「取出 / 修改那段文字」還是得把它交給 range。find 能走到,get 不能取出,是這裡的關鍵差別。

## 用 range 改東西:findandReplace 回的是次數,且跑完 range 會 reset

最常見的需求——把內文某個字串換掉——用 `RichTextRange.findandReplace`。三個點一次講完:

**拼字。** 是 `findandReplace`,小寫的 and。不是 LotusScript 那個 `FindAndReplace`。在 SSJS 裡打成 camelCase 的 `findAndReplace` 會找不到方法(連官方那個拼法的 doc URL 都是 404)。

**回傳值。** 簽名是 `findandReplace(target:string, replacement:string, options:long) : int`,回的 `int` 是「The number of replacements made.」,也就是替換**次數**。別把它當 boolean 判斷成功失敗;回 0 就是沒換到,回 3 就是換了三處。

**預設只換一個;旗標控制行為。** 官方:預設「Replaces the next occurrence」。要全換得加 `RichTextItem.RT_REPL_ALL`。其他旗標:`RT_FIND_CASEINSENSITIVE`(不分大小寫)、`RT_FIND_PITCHINSENSITIVE`、`RT_FIND_ACCENTINSENSITIVE`、`RT_REPL_PRESERVECASE`(保留原大小寫)。多個用加號或 OR 串。

```javascript
var range:NotesRichTextRange = rt.createRange();
// 全部換、不分大小寫
var n = range.findandReplace("草稿", "正式版",
            RichTextItem.RT_REPL_ALL + RichTextItem.RT_FIND_CASEINSENSITIVE);
print("換了 " + n + " 處");
doc.save();   // 一樣:不 save 不落地
```

**然後是那一刀:range 跑完會失效。** 官方寫得很直:「The range is reset after a findAndReplace operation.」你不能換完字串、拿**同一個 range** 接著改樣式或再 replace——它已經被 reset,起訖點不再是你設的那段。要繼續操作,得重新 `createRange()` 或 `setBegin` / `setEnd` 定一段新的。這在迴圈裡最容易踩:上一圈 replace 完,這一圈還拿舊 range 當有效狀態用,行為就不對了。

(順帶一提,官方對 `findandReplace` 的導覽語意另有一句:它「finds an element of type RTELEM_TYPE_TEXTRUN」,且替換後「The current position becomes the first character of the search string within the element」:它定位的是文字 run、游標停在搜尋字串的第一個字,不是整個元素的開頭。)

## 一段完整範例

把上面兜起來:讀出一份文件 body 裡所有表格的數量,再把內文的「草稿」全換成「正式版」。

```javascript
var doc:NotesDocument = database.getDocumentByUNID(unid);
var rt:NotesRichTextItem = doc.getFirstItem("Body");
if (rt != null && rt.getType() == 1) {   // 1 = RICHTEXT
    // 1) 用 navigator 數表格(物件型 → get 系列 OK)
    var nav:NotesRichTextNavigator = rt.createNavigator();
    var tables = 0;
    if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
        tables = 1;
        while (nav.findNextElement()) { tables++; }
    }

    // 2) 用 range 替換文字(文字 → 一定走 range)
    var range:NotesRichTextRange = rt.createRange();
    var replaced = range.findandReplace("草稿", "正式版", RichTextItem.RT_REPL_ALL);

    doc.save();   // 後端改動要父 doc save 才落地
    print("表格 " + tables + " 個、替換 " + replaced + " 處");
}
```

注意兩個類別的使用時機:表格是物件型,navigator 的 `findFirst` / `findNext` 數得乾淨;文字替換則整段交給 range。如果你把 `getNextElement(RichTextItem.RTELEM_TYPE_TEXTPARAGRAPH)` 寫進去想「順便讀段落文字」,那行就會丟 exception,別混用。

## 同類別在其他語言

同一組 `RichTextNavigator` / `RichTextRange`(都是後端類別,三語言共用):

- **LotusScript**:`NotesRichTextNavigator` / `NotesRichTextRange`,方法名是 PascalCase 的 `FindFirstElement` / `FindAndReplace`(注意大寫 A,跟 SSJS 的 `findandReplace` 不同)。`FindAndReplace` 的官方 LotusScript 頁還多一句更強的說法:跑完「all navigation markers in the RTitem, including ranges, are invalidated」,比 SSJS 頁「the range is reset」講得更廣,寫 LS 時要以 LS 頁為準。
- **Java**:同樣的 `RichTextNavigator` / `RichTextRange`,camelCase、配 recycle。cursor 模型和 get 系列的型別限制一致。
- **SSJS 專屬要操心的**不是 API(方法共用),而是:方法名的大小寫(`findandReplace`)、constant 怎麼在 SSJS 寫(用 `RichTextItem.RTELEM_TYPE_*` 或直接給值)、以及改完由誰 `save`——那是 XPages 資料源和後端 doc 要協調的事,不是這兩個類別本身的事。
