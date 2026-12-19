---
title: "Java 給 rich text 上格式:getBold 回的是 int 常數不是 boolean,style 和 colorObject 都要 recycle"
description: "在 Domino 後端 Java(agent、servlet、managed bean)裡給 rich text 套格式:RichTextStyle 管粗體 / 字級 / 顏色,ColorObject 管色。這篇講 Java 這端的點:createRichTextStyle 與 setBold 都 throws NotesException;getBold() 回的是 int、要拿 RichTextStyle.YES / NO / STYLE_NO_CHANGE 去比,不能當 boolean;style 和 colorObject 是後端物件要 recycle;以及跨語言共通的——新建 style 全屬性是 STYLE_NO_CHANGE、appendStyle 是往後套用的模式、顏色是 0–240 色盤索引不是 RGB。"
pubDate: 2026-12-19T07:30:00+08:00
lang: zh-TW
tags:
  - "Java"
slug: java-richtext-style
sources:
  - title: "RichTextStyle class (Java)(Represents rich-text attributes、建立時全為 STYLE_NO_CHANGE、含 recycle)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTSTYLE_CLASS_JAVA.html"
  - title: "Bold (RichTextStyle - Java)(public int getBold() / setBold(int value)、常數 YES / NO / STYLE_NO_CHANGE / MAYBE、throws NotesException)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_BOLD_PROPERTY_JAVA.html"
  - title: "ColorObject class (Java)(Represents a color、setRGB / setHSL 就近對應 Domino 色盤、new with Release 6.5)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESCOLOROBJECT_CLASS_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextStyle"
  - "ColorObject"
apiLang: "java"
cover: "/covers/java-richtext-style.webp"
coverStyle: "art-deco"
---

你在 Domino 後端寫 Java,要組一段帶格式的 rich text:標題粗體、換色、放大字級。管格式的是 `RichTextStyle`,管顏色的是 `ColorObject`。這組類別三語言共用,「appendStyle 是模式不是選取區」「顏色是色盤不是 RGB」這些在 [SSJS 版那篇](/domino-news/posts/ssjs-richtext-style/)已經講過。這篇聚焦 **Java 這端跟別人不一樣的地方**:每個呼叫都 `throws NotesException`、`getBold()` 回的是 `int`(不是 boolean)、以及 style 和 colorObject 都是後端物件要 recycle。

---

## 重點摘要

- **取得**:[`createRichTextStyle`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESRICHTEXTSTYLE_CLASS_JAVA.html) 在 `Session` 上、簽名 `public RichTextStyle createRichTextStyle() throws NotesException`;顏色用 `session.createColorObject()`。兩個都 `throws NotesException`。
- **招牌坑 ①:`getBold` / `setBold` 都是 `int`,不是 boolean。** [Bold 屬性](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_BOLD_PROPERTY_JAVA.html) 官方 `public int getBold()` / `public void setBold(int value)`,合法值是 `RichTextStyle.YES`(-1)、`RichTextStyle.NO`(0)、`RichTextStyle.STYLE_NO_CHANGE`(255)。讀回來要拿常數比,不能 `if (style.getBold())`。
- **招牌坑 ②:新建 style 全屬性 = `STYLE_NO_CHANGE`。** 官方「At creation, all the RichTextStyle properties are STYLE_NO_CHANGE.」,所以只設你要改的那幾項、其餘維持不變;`appendStyle` 是個往後套用的模式,不是套在某段選取文字上。
- **招牌坑 ③:顏色是 0–240 Domino 色盤索引,不是 RGB。** [`ColorObject`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESCOLOROBJECT_CLASS_JAVA.html) 的 `setRGB(red, green, blue)`(各 0–255)回傳**就近對應**的色號,不是真彩。SSJS / Java 的顏色屬性叫 `Color`(LotusScript 才叫 `NotesColor`)。
- **Java 專屬:recycle。** `style`、`colorObject` 是後端物件,用完該回收,長迴圈裡尤其別堆。

---

## 取得:兩個都 throws NotesException

`RichTextStyle` 從 `Session` 建、不是從 item 長出來;`ColorObject` 也是。Java 這端的分別是:這兩個 create 方法、以及後續每個 setter / getter,都宣告 `throws NotesException`,你得包在 try 裡或往上丟。

```java
RichTextStyle style = session.createRichTextStyle();   // throws NotesException
style.setBold(RichTextStyle.YES);
style.setFontSize(14);

RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");
rt.appendStyle(style);          // 從這裡開始套用
rt.appendText("這段是粗體 14 級");
```

`appendStyle` 跟其他語言一樣是**往後套用的模式**:它設定接下來 `appendText` 進去的文字樣式,不是套在某段既有文字上。要改既有文字的樣式,走 `RichTextRange.setStyle`(見 [Java navigator / range 那篇](/domino-news/posts/java-richtext-navigator/))。

## 招牌坑:getBold 回 int,拿常數比

這是 Java 這端最容易寫錯的。`Bold` 的 Java 簽名是 `public int getBold()` / `public void setBold(int value)`——**回傳和參數都是 `int`**,不是 boolean。合法值是常數:

| 常數 | 底層值 | 意思 |
|---|---|---|
| `RichTextStyle.YES` | -1 | 粗體 |
| `RichTextStyle.NO` | 0 | 非粗體 |
| `RichTextStyle.STYLE_NO_CHANGE` | 255 | 維持原狀(預設) |

所以設值要 `style.setBold(RichTextStyle.YES)`,不能 `setBold(true)`——Java 這裡 `true` 根本型別不合、編不過。讀值要 `if (style.getBold() == RichTextStyle.YES)`,不能 `if (style.getBold())`——那也編不過,因為 `int` 不是 `boolean`。

這個 int 三態直接連到招牌坑 ②:新建的 style,每個屬性初始都是 `STYLE_NO_CHANGE`(官方「At creation, all the RichTextStyle properties are STYLE_NO_CHANGE.」)。所以你只需設想改的那幾項,其餘留在「不改變」。`Italic` / `Underline` / `StrikeThrough` 跟 `Bold` 同組;`Effects`(上標 1 / 下標 2 / 陰影 3 / emboss 4 / extrude 5 / none 0)和 `FontSize`(1–250)是另外的 int 屬性。

## 招牌坑:顏色是色盤索引,配 ColorObject

Domino rich text 顏色是一張固定色盤(0–240)。`RichTextStyle` 的顏色屬性在 Java 叫 `Color`(不是 LotusScript 的 `NotesColor`),收 0–240 的索引。常見色有具名常數 `RichTextStyle.COLOR_RED` 等。要從 RGB 來,透過 `ColorObject`:

```java
ColorObject color = session.createColorObject();
int idx = color.setRGB(220, 20, 60);   // 各 0–255,回就近對應的 Domino 色號
style.setColor(idx);
color.recycle();
```

`setRGB` 回的是色盤裡**最接近**的那個色號,不是精確 RGB——rich text 顏色是量化的。另有 `setHSL`(各 0–240)同理。

## recycle:Java 後端的功課

SSJS 那端 runtime 幫你管物件生命週期;Java 後端得自己來。`style`、`colorObject` 都是 `lotus.domino` 物件;`RichTextStyle` class 頁的方法清單列著 `recycle`,`ColorObject` 頁只列 `setHSL` / `setRGB`、它的 `recycle` 是從共同父介面 `Base` 繼承而來。單次套用無所謂,但在「掃很多文件、每份都建 style / colorObject」的迴圈裡,不回收會讓 agent 的 C-side handle 一路漲。能重用的 style 就拉到迴圈外建一次;colorObject 轉完色號就可以 recycle(你要的是回傳的那個 `int`,不是物件本身)。

## 一段完整範例

```java
Document doc = database.getDocumentByUNID(unid);
RichTextItem rt = (RichTextItem) doc.getFirstItem("Body");

ColorObject color = session.createColorObject();
int red = color.setRGB(200, 0, 0);
color.recycle();                          // 色號拿到了,物件可收

RichTextStyle head = session.createRichTextStyle();
head.setBold(RichTextStyle.YES);          // 常數,不是 true
head.setFontSize(16);
head.setColor(red);
rt.appendStyle(head);
rt.appendText("季度報告");
rt.addNewLine(1);

RichTextStyle body = session.createRichTextStyle();
body.setBold(RichTextStyle.NO);           // 明確切回,不會「自動恢復」
body.setFontSize(10);
rt.appendStyle(body);
rt.appendText("以下是本季摘要……");

doc.save();                               // 後端改動不 save 不落地
head.recycle(); body.recycle();
```

切回內文那段要明確 `setBold(RichTextStyle.NO)`:因為 `appendStyle` 是往後套用的模式,抬頭的粗體會延續,不會自己恢復。

## 同類別在其他語言

- **SSJS / XPages**:方法名與 Java 一致(camelCase)、`setBold` 同樣吃 int 常數、顏色同走色盤;差別是不用自己 recycle、呼叫也不用處理 `NotesException`。見 [SSJS 版那篇](/domino-news/posts/ssjs-richtext-style/)。
- **LotusScript**:屬性名是 `NotesColor`、`NotesFont`、`Strikethrough`(Java / SSJS 則是 `Color`、`Font`、`StrikeThrough`)。`Bold` 可收 Boolean 或常數,True 底層是 -1、False 是 0。
- **Java 這端要多操心的**:每個呼叫 `throws NotesException`、`getBold()` 回 `int` 要拿常數比、以及 `style` / `colorObject` 的 recycle。
