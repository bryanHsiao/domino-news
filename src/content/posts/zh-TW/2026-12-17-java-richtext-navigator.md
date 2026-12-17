---
title: "Java 走訪 rich text:getNextElement 回的是 Base 要自己 cast,navigator 和元素都得 recycle"
description: "在 Domino 後端 Java(agent、servlet、XPages managed bean)裡走訪一份 rich text:用 RichTextNavigator 當游標找元素、用 RichTextRange 選一段來改。這篇講 Java 這端的幾個點:getNextElement 回的是 lotus.domino.Base、你得自己 cast 成 RichTextTable 之類;整條鏈的方法都 throws NotesException;navigator、range 和取回的元素都是後端物件,要 recycle;還有跨語言共通的招牌坑——get 系列傳 TEXTPARAGRAPH / TEXTRUN / TABLECELL 會丟例外,文字要走 range,以及 findandReplace 的小寫拼字跟『回傳是替換次數』。"
pubDate: 2026-12-17T07:30:00+08:00
lang: zh-TW
slug: java-richtext-navigator
tags:
  - "Java"
sources:
  - title: "RichTextNavigator class (Java)(Represents a means of navigation in a rich text item、方法含 recycle)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTNAVIGATOR_CLASS_JAVA.html"
  - title: "getNextElement (RichTextNavigator - Java)(回 Base、throws NotesException、TABLECELL/TEXTPARAGRAPH/TEXTRUN 丟例外)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETNEXTELEMENT_METHOD_RTNAV_JAVA.html"
  - title: "findandReplace (RichTextRange - Java)(public int findandReplace…、回 number of replacements)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FINDANDREPLACE_METHOD_RTRANGE_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextNavigator"
  - "RichTextRange"
apiLang: "java"
cover: "/covers/java-richtext-navigator.webp"
coverStyle: "ink-wash"
---

你在 Domino 後端寫 Java——可能是一支 agent、一個 servlet、或 XPages 的 managed bean——手上拿到一份文件的 rich text item,想對裡面動刀:把內嵌的表格一個個抓出來、或把內文某個字串整批換掉。`RichTextItem` 本身的 `appendText`、`getUnformattedText` 是「往裡面加」或「整塊讀出來」;要「定位到某個元素、選一段、只改那段」,得換兩個類別:`RichTextNavigator`(游標)和 `RichTextRange`(選取區)。

這組類別三種語言共用,游標怎麼移、find / get 怎麼分工,在 [SSJS 那篇](/domino-news/posts/ssjs-richtext-navigator/)已經講過一輪。這篇聚焦 **Java 這端跟別的語言不一樣、會多咬你一口的地方**:回傳型別是 `lotus.domino.Base` 你得自己 cast、整條鏈 `throws NotesException`、以及 navigator / range / 取回的元素全是後端物件要 recycle。

---

## 重點摘要

- **回傳是 `Base`,要自己 cast。** [`getNextElement`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETNEXTELEMENT_METHOD_RTNAV_JAVA.html) 的簽名是 `public Base getNextElement()`(另有收 `int type`、`int type, int occurrence` 的多載),回的是 `lotus.domino.Base` 這個共同父介面;你拿到手得 cast 成 `RichTextTable`、`RichTextSection` 等具體型別才能用。
- **整條鏈 `throws NotesException`。** 三個 `getNextElement` 多載都標 `throws NotesException`,`findandReplace` 也是。Java 這端你得包 try / catch 或往上丟,SSJS 那端不用。
- **navigator、range、元素都要 recycle。** 它們都是後端 Domino 物件;class 頁的方法清單就列著 `recycle`。跟所有 `lotus.domino` 物件一樣,用完該回收,長迴圈裡尤其別堆。
- **招牌坑(跨語言共通)①:get 拿不到文字。** `getNextElement` 傳 `RTELEM_TYPE_TABLECELL`(7)、`TEXTPARAGRAPH`(4)、`TEXTRUN`(3) 會丟例外;官方原文「Access these elements through RichTextRange.」。文字要走 range。
- **招牌坑 ②:方法是 `findandReplace`,小寫 and,回的是次數。** [官方](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FINDANDREPLACE_METHOD_RTRANGE_JAVA.html) 簽名 `public int findandReplace(String target, String replacement, long options)`,回的 `int` 是「The number of replacements made.」,不是成功旗標。
- **這是後端改動**:跟 [Java 讀寫 rich text item 那篇](/domino-news/posts/java-richtextitem/)一樣,改完要父 `Document` 的 `save()` 才落地。

---

## 取得:createNavigator / createRange,然後面對 Base

兩個都從你手上那份 rich text item 長出來:

```java
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");
RichTextNavigator nav = rt.createNavigator();
RichTextRange range   = rt.createRange();
```

`getFirstItem` 本身回的也是 `Item`,所以上面那行就已經先 cast 過一次——這是 Java 後端 Domino 的常態:API 很多地方回共同父型別,你照文件標的具體型別 cast。[`RichTextNavigator`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTNAVIGATOR_CLASS_JAVA.html) 官方定義是「Represents a means of navigation in a rich text item.」,class 頁的方法清單裡也列著 `recycle`(只列名、沒有獨立說明頁,但它就是所有後端物件共有的那個回收方法)。

## 游標模型:find 回 boolean、get 回 Base

跟其他語言一樣,navigator 是一支游標、不是清單:核心是一個「目前位置」。`find*` 在 item 裡搜尋某型別、回 `boolean`、找到就移游標;`get*` 取回游標附近的元素、**同時也移游標**。差別在 Java 這端 `get*` 回的是 `Base`:

```java
RichTextNavigator nav = rt.createNavigator();
int tables = 0;
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {   // 值 1
    tables = 1;
    while (nav.findNextElement()) {   // type 省略 = 沿用上次 find 指定的型別
        tables++;
    }
}
```

`findNextElement()` 省略 `type` 時沿用上次 find 給的型別;而且它**必須先有 `findFirstElement`(或 `findNthElement`)奠基**,否則沒有目前位置、永遠回 `false`。這部分語意三語言一致。

真正要抓元素物件時,`get` 回的 `Base` 要 cast:

```java
if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
    RichTextTable tbl = (RichTextTable) nav.getFirstElement();   // 回 Base,cast
    int rows = tbl.getRowCount();
    // …用完記得 tbl.recycle();
}
```

cast 到錯的型別會在 runtime 炸 `ClassCastException`,所以型別參數(你 find / get 的那個 `RTELEM_TYPE_*`)跟你 cast 的目標型別要對得上:`TABLE` → `RichTextTable`、`SECTION` → `RichTextSection`、`DOCLINK` → `RichTextDoclink`、`FILEATTACHMENT` / `OLE` → `EmbeddedObject`。

## 招牌坑:get 系列拿不到文字段落——那是 range 的事

這條跨語言共通,但在 Java 這端它是以 `NotesException` 的形式炸出來。`getNextElement` 的型別參數**不收文字類**:官方列它能回的只有 `EmbeddedObject`、`RichTextDocLink`、`RichTextSection`、`RichTextTable`(對應 `TABLE`/`DOCLINK`/`SECTION`/`FILEATTACHMENT`/`OLE`)。傳 `RTELEM_TYPE_TABLECELL`(7)、`TEXTPARAGRAPH`(4)、`TEXTRUN`(3) 想拿一段文字,它不回 `null`,而是丟例外——官方的原文(連那個重複了 "occurs" 的排版小瑕都照搬):「An exception occurs occurs if you try to get an element of type RTELEM_TYPE_TABLECELL, RTELEM_TYPE_TEXTPARAGRAPH, or RTELEM_TYPE_TEXTRUN. Access these elements through RichTextRange.」

所以分工是:navigator 的 `get` 只負責把整塊物件(表格、區段、附件…)cast 給你;**文字本身透過 range 讀 / 改**。`find*` 的型別清單比 `get*` 寬(八種都收),所以你可以 `findFirstElement(RTELEM_TYPE_TEXTPARAGRAPH)` 走到一段文字,但要取出 / 修改它,還是交給 range。

## 用 range 改:findandReplace 回次數、跑完 range 會 reset

最常見的需求,把內文某字串換掉,用 `RichTextRange.findandReplace`:

```java
RichTextRange range = rt.createRange();
int n = range.findandReplace("草稿", "正式版",
            RichTextItem.RT_REPL_ALL | RichTextItem.RT_FIND_CASEINSENSITIVE);
System.out.println("換了 " + n + " 處");
doc.save();   // 後端改動不 save 不落地
```

三個點:**拼字**是 `findandReplace`,小寫 and——不是 LotusScript 那個 PascalCase 的 `FindAndReplace`。**回傳**是 `int`、官方「The number of replacements made.」,別當 boolean 用。**旗標**:預設只換下一個,全換加 `RT_REPL_ALL`,其餘 `RT_FIND_CASEINSENSITIVE` 等用 `|` 串(Java 這端用位元 OR 比字面相加清楚)。

然後那一刀跟其他語言一樣:官方「The range is reset after a findAndReplace operation.」——換完同一個 range 就失效了,要繼續得重新 `createRange()` 或 `setBegin` / `setEnd`。迴圈裡最容易踩。

## recycle:這是 Java 後端跟 SSJS 最不一樣的一條

SSJS / XPages 這端的物件生命週期由 runtime 管;**Java 後端這端得自己回收**。navigator、range、以及你從 `get*` cast 出來的每個元素都是 `lotus.domino` 物件,class 頁的方法清單也列著 `recycle`。短程式無所謂,但在掃很多文件、或一份 item 裡 `findNext` 跑很多元素的迴圈裡,不回收會讓後端記憶體(尤其 agent 的 C-side handle)一路漲。原則:取出來用完就 `recycle`,順序上先收子物件(元素)再收父物件(navigator / range)。

```java
RichTextNavigator nav = rt.createNavigator();
try {
    if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
        do {
            RichTextTable tbl = (RichTextTable) nav.getElement();
            // …處理 tbl…
            tbl.recycle();
        } while (nav.findNextElement());
    }
} finally {
    nav.recycle();
}
```

## 一段完整範例

```java
Document doc = database.getDocumentByUNID(unid);
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");
if (rt != null) {
    // 1) 數表格(物件型 → get 系列 OK)
    RichTextNavigator nav = rt.createNavigator();
    int tables = 0;
    if (nav.findFirstElement(RichTextItem.RTELEM_TYPE_TABLE)) {
        tables = 1;
        while (nav.findNextElement()) { tables++; }
    }
    // 2) 替換文字(文字 → 一定走 range)
    RichTextRange range = rt.createRange();
    int replaced = range.findandReplace("草稿", "正式版", RichTextItem.RT_REPL_ALL);

    doc.save();   // 父 doc save 才落地
    System.out.println("表格 " + tables + " 個、替換 " + replaced + " 處");
    nav.recycle(); range.recycle();
}
```

如果你把 `nav.getNextElement(RichTextItem.RTELEM_TYPE_TEXTPARAGRAPH)` 塞進去想「順便讀段落文字」,那行會丟 `NotesException`——文字別用 navigator 的 get 拿。

## 同類別在其他語言

同一組 `RichTextNavigator` / `RichTextRange`(後端類別,三語言共用):

- **SSJS / XPages**:方法名跟 Java 一樣是 camelCase(`findandReplace` 同樣小寫 and),但不用 cast(`get*` 直接回具體型別)、也不用自己 recycle。細節見 [SSJS 版那篇](/domino-news/posts/ssjs-richtext-navigator/)。
- **LotusScript**:方法名是 PascalCase 的 `FindFirstElement` / `FindAndReplace`(大寫 A)。`FindAndReplace` 的 LotusScript 頁有一句更強的說法:跑完「all navigation markers in the RTitem, including ranges, are invalidated」,比 Java / SSJS 頁的「the range is reset」講得更廣——寫 LS 時以 LS 頁為準。
- **Java 這端要多操心的**:`get*` 回 `Base` 的 cast、`throws NotesException`、以及 recycle。API 的形狀共用,但這三件是 Java 後端自己的功課。
