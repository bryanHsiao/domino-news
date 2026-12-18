---
title: "SSJS 給 rich text 上格式:setBold 吃的是常數不是 true,顏色是 240 色盤不是 RGB"
description: "在 XPages 後端用 SSJS 給 rich text 套格式(粗體、字級、顏色),靠 RichTextStyle 這個類別,顏色再配 ColorObject。這篇講幾個會絆人的點:setBold 收的是 int 常數 RichTextStyle.YES / NO,不是 boolean true;一個新建的 style 每個屬性都是 STYLE_NO_CHANGE,appendStyle 只動你明寫的那幾項、是個往後套用的『模式』不是選取區;rich text 的顏色是 0–240 的 Domino 色盤索引、不是 RGB,要從 RGB 來得用 ColorObject.setRGB 去就近對應;還有 SSJS 的屬性名是 Color / Font / StrikeThrough,跟 LotusScript 的 NotesColor / NotesFont 不同。"
pubDate: 2026-12-18T07:30:00+08:00
lang: zh-TW
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-richtext-style
sources:
  - title: "NotesRichTextStyle (JavaScript)(Represents rich-text attributes、createRichTextStyle 取得、屬性以 STYLE_NO_CHANGE 為預設態、IsDefault)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextStyle.html"
  - title: "Bold property (RichTextStyle - JavaScript)(getBold():int / setBold(value:int)、常數 YES / NO / STYLE_NO_CHANGE / MAYBE)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextStyle_Bold.html"
  - title: "NotesColorObject (JavaScript)(createColorObject 取得、setRGB 就近對應到 Domino 色盤、colors numbered 0 through 240)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ColorObject.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "RichTextStyle"
  - "ColorObject"
apiLang: "ssjs"
cover: "/covers/ssjs-richtext-style.webp"
coverStyle: "embroidery"
---

你在 XPages 後端用 SSJS 組一段 rich text,想讓某幾個字變粗、換個字級、上個紅色。你找到 `NotesRichTextItem` 有 `appendStyle`,猜它收一個「樣式物件」,於是去建一個 `RichTextStyle`,呼叫 `style.setBold(true)`——然後發現 `true` 不對,或顏色怎麼設都對不到你要的那個紅。

問題不在你,在於 rich text 的樣式模型跟 CSS 很不一樣:粗體是個三態常數、顏色是一張 240 格的色盤、而 `appendStyle` 是個「從現在起套用」的模式,不是你想像中「套在某段字上」。這篇把 `RichTextStyle` 和搭檔 `ColorObject` 在 SSJS 這端會絆人的點講清楚。

---

## 重點摘要

- **取得**:[`RichTextStyle`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextStyle.html) 官方定義「Represents rich-text attributes.」,用 `session.createRichTextStyle()` 建;顏色物件用 `session.createColorObject()`。
- **招牌坑 ①:`setBold` 吃 int 常數,不是 boolean。** [Bold 屬性](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_RichTextStyle_Bold.html)的簽名是 `setBold(value:int)`,合法值是 `RichTextStyle.YES`(粗)、`RichTextStyle.NO`(不粗)、`RichTextStyle.STYLE_NO_CHANGE`(維持原狀)。`setBold(true)` 不是官方的用法。
- **招牌坑 ②:新建的 style,每個屬性都是 `STYLE_NO_CHANGE`。** `Bold`、`Color`、`FontSize` 各屬性頁都把 `RichTextStyle.STYLE_NO_CHANGE`「to maintain the previous state」列為合法值,只讀屬性 `IsDefault` 也反映這個初始態。所以 `appendStyle` 只會動你明確設過的那幾項,其餘維持「不改變」——它是個往後套用的**模式**,不是套在某段選取文字上。
- **招牌坑 ③:顏色是 0–240 的 Domino 色盤索引,不是 RGB。** [`ColorObject`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ColorObject.html) 官方「Domino defines colors numbered 0 through 240.」;要從 RGB 設色得用 `setRGB(red, green, blue)`(各 0–255),它回傳**就近對應**到的 Domino 色號——不是真彩,會被吸到最近的色盤色。
- **SSJS 屬性名跟 LotusScript 不同**:SSJS / Java 是 `Color`、`Font`、`StrikeThrough`;LotusScript 才是 `NotesColor`、`NotesFont`、`Strikethrough`。照 SSJS 的名字寫。
- **這是後端改動**:跟 [XPages 塞 rich text 那篇](/domino-news/posts/ssjs-richtextitem/)一樣,改完要父 `NotesDocument` 的 `save()` 才落地。

---

## 取得與套用:appendStyle 是個「模式」

`RichTextStyle` 不是從 item 長出來的,是從 session 建的;建好之後,透過 rich text item 的 `appendStyle` 把它「打開」,之後 `appendText` 進去的文字就帶這個樣式:

```javascript
var rt:NotesRichTextItem = doc.getFirstItem("Body");
var style:NotesRichTextStyle = session.createRichTextStyle();
style.setBold(RichTextStyle.YES);
style.setFontSize(14);

rt.appendStyle(style);      // 從這裡開始套用
rt.appendText("這段是粗體 14 級");
```

重點在那句順序:`appendStyle` 不是「把樣式套在某段已存在的文字上」,而是**設定接下來要 append 的文字的樣式**。它像一個開關狀態,不是一個選取區操作。想讓某段字變樣式,就先 `appendStyle` 再 `appendText`;想改既有文字的樣式,那是 `RichTextRange.setStyle` 的事(見 [navigator / range 那篇](/domino-news/posts/ssjs-richtext-navigator/))。

## 招牌坑:setBold 吃常數、而且屬性是三態

這是最反直覺的一點。你會很自然寫 `style.setBold(true)`,但官方的 `Bold` 是 `setBold(value:int)`,合法值是三個(嚴格說四個)常數:

| 常數 | 意思 |
|---|---|
| `RichTextStyle.YES` | 設為粗體 |
| `RichTextStyle.NO` | 設為非粗體 |
| `RichTextStyle.STYLE_NO_CHANGE` | 維持原狀(預設) |

為什麼不是單純的 true / false?因為 rich text 樣式是**三態**,不是開 / 關兩態:除了「要粗」「不要粗」,還有第三個「不要動它」。這跟招牌坑 ② 直接相關——一個新建的 style,每個屬性的初始值都是 `STYLE_NO_CHANGE`:`Bold`、`Color`、`FontSize` 各屬性頁都把它列為「維持原狀」的合法值。

這帶出一個實用結論:**你只需要設你想改的那幾項。** 想讓文字變粗、其餘(字級、顏色、斜體)照舊,就只 `setBold(RichTextStyle.YES)`,別的別碰,它們會留在 `STYLE_NO_CHANGE`、不干擾。這跟 CSS「沒設的屬性落回預設」相反:這裡沒設的屬性是「不改變現狀」。

`Italic`、`Underline`、`StrikeThrough` 與 `Bold` 同一組開關型屬性;`Effects`(上標 / 下標 / 陰影…)和 `FontSize`(1–250)則是另外的 int 屬性,一樣以 `STYLE_NO_CHANGE` 為預設。

## 招牌坑:顏色是色盤索引,不是 RGB

想把字變紅,你可能找 `setColor` 期待塞一個 `#FF0000`。rich text 不是這樣運作的。Domino 的 rich text 顏色是一張**固定色盤**:官方「Domino defines colors numbered 0 through 240.」——0 到 240 共 241 個預定義色號。`RichTextStyle` 的顏色屬性在 SSJS 叫 `Color`(不是 LotusScript 的 `NotesColor`),收的是這個 0–240 的索引。

常見色有具名常數,如 `RichTextStyle.COLOR_BLACK`、`COLOR_RED` 等,可以直接用。但如果你手上是一個 RGB 值,得透過 `ColorObject` 轉:

```javascript
var color:NotesColorObject = session.createColorObject();
var idx = color.setRGB(220, 20, 60);   // 各 0–255;回傳就近對應的 Domino 色號
style.setColor(idx);
```

`setRGB(red, green, blue)` 三個參數各 0–255,但它回傳的是**就近對應**到 241 色色盤裡最接近的那一個色號——不是你給的那個精確 RGB。所以 rich text 的顏色本質上是量化的、有限的;指望像 CSS 那樣任意真彩,會對不上。(另有 `setHSL(hue, saturation, luminance)`,三個參數各 0–240,同樣回最近色號。)

## 一段完整範例

把一段抬頭做成粗體、紅色、16 級:

```javascript
var doc:NotesDocument = database.getDocumentByUNID(unid);
var rt:NotesRichTextItem = doc.getFirstItem("Body");

var color:NotesColorObject = session.createColorObject();
var red = color.setRGB(200, 0, 0);        // 對應到最近的 Domino 紅

var head:NotesRichTextStyle = session.createRichTextStyle();
head.setBold(RichTextStyle.YES);          // 常數,不是 true
head.setFontSize(16);
head.setColor(red);

rt.appendStyle(head);
rt.appendText("季度報告");
rt.addNewLine(1);

// 切回正常內文:明確把會干擾的屬性設回 NO / 一般字級
var body:NotesRichTextStyle = session.createRichTextStyle();
body.setBold(RichTextStyle.NO);
body.setFontSize(10);
body.setColor(RichTextStyle.COLOR_BLACK);
rt.appendStyle(body);
rt.appendText("以下是本季摘要……");

doc.save();   // 後端改動不 save 不落地
```

注意切回內文那段:因為 `appendStyle` 是往後套用的模式,抬頭設過的粗體 / 顏色會一直延續,所以要明確用第二個 style 把它們設回來,而不是期待「自動恢復」。

## 同類別在其他語言

`RichTextStyle` / `ColorObject` 是後端類別,三語言共用:

- **Java**:方法名與 SSJS 一致(camelCase),`setBold` 同樣吃 int 常數、顏色同樣走色盤;差別是後端 Java 要自己 recycle、且方法 `throws NotesException`。[Java 版那篇](/domino-news/posts/java-richtext-style/)細講。
- **LotusScript**:屬性名不同——是 `NotesColor`、`NotesFont`、`Strikethrough`(SSJS / Java 則是 `Color`、`Font`、`StrikeThrough`)。`Bold` 在 LotusScript 可收 Boolean 或常數,True 的底層值是 -1、False 是 0、`STYLE_NO_CHANGE` 是 255。
- **SSJS 這端要記住的**:`setBold` 用常數不是 `true`、屬性名用 `Color` / `Font`、顏色是色盤索引要時走 `ColorObject.setRGB` 就近對應。
