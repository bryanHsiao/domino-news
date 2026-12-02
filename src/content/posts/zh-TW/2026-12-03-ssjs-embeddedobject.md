---
title: "XPages 讀附件:document.getEmbeddedObjects() 不含附件,要用 getAttachment"
description: "XPages 要處理一份文件的附件——列出來、看大小、把某個抽出來。直覺會呼叫 document.getEmbeddedObjects(),結果回來沒有你的附件。這不是 bug,是官方明訂的行為:那個方法回的是 OLE 物件,不含 file attachment。附件要走 document.getAttachment(name)(按名字拿一個,而且連不在 rich text item 裡的附件都找得到)或 richTextItem.getEmbeddedObjects()(這個才含附件)。而真正的原始檔名是 Source,不是 Name——Name 遇到重複附件會變成內部字串。這篇講三個 handle、Source vs Name、extractFile,以及用 Type / FileSize / ClassName 分辨附件和 OLE 物件。"
pubDate: 2026-12-03T07:30:00+08:00
lang: zh-TW
slug: ssjs-embeddedobject
tags:
  - "XPages"
  - "SSJS"
sources:
  - title: "NotesEmbeddedObject (JavaScript)(OLE 物件 / object link / file attachment)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_EmbeddedObject.html"
  - title: "getAttachment (NotesDocument - JavaScript)(連不在 rich text item 裡的附件也找得到)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_getAttachment.html"
  - title: "EmbeddedObjects (NotesDocument - JavaScript)(不含 file attachment)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_EmbeddedObjects.html"
relatedJava: []
relatedSsjs: []
coversClass: "EmbeddedObject"
apiLang: "ssjs"
cover: "/covers/ssjs-embeddedobject.webp"
coverStyle: "art-deco"
---

XPages 要處理一份文件的附件 —— 列出來、看大小、把某一個抽出來。直覺會呼叫 `document.getEmbeddedObjects()`,結果回來**沒有你的附件**。看起來像 bug,其實不是 —— 這是官方明訂的行為,也是大家最常搞錯的一點。

[`NotesEmbeddedObject`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_EmbeddedObject.html) 類別代表「any one of the following」三種東西之一:embedded object、object link、或 file attachment。三種不同的東西共用一個類別 —— 而你直覺拿來列舉它們的那個方法,只看得到其中一部分。這篇講哪個 handle 才看得到附件、怎麼拿到真正的檔名(不是那個直覺的屬性)、`extractFile`,以及怎麼分辨附件和 OLE 物件。

---

## 三個 handle,只有兩個看得到附件

從一份文件拿 embedded object 有三條路,而它們回傳的東西**不一樣**:

| Handle | 回傳 | 含 file attachment? |
|---|---|---|
| `document.getEmbeddedObjects()` | `Vector` | **不含** —— 只有 OLE 物件 |
| `richTextItem.getEmbeddedObjects()` | `Vector` | **含** |
| `document.getAttachment(name)` | 單一 `NotesEmbeddedObject` | **含**(按名字) |

- [`document.getEmbeddedObjects()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_EmbeddedObjects.html) 是那個坑。官方原句:「Unlike the EmbeddedObjects property in NotesRichTextItem, this property does not include file attachments, nor OLE/1 objects created in Notes® Release 3.」。所以一份只夾了幾個 PDF 的文件,這個方法回的是空 Vector —— 完全照設計走。
- `richTextItem.getEmbeddedObjects()` 才是**含**附件的那個:「This property includes OLE/1 and OLE/2 embedded objects and object links as well as file attachments.」。你手上有存附件的那個 rich text item(通常是 Body)的話,迭代這個。
- [`document.getAttachment(name)`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Document_getAttachment.html) 按檔名拿一個附件,而且是最穩的一條路:「You can use this method to find file attachments that are not contained in a rich text item (such as an attachment in a Release 2 database) as well as file attachments that are contained in a rich text item.」。找不到該名字回 null。(一個小特性:回傳物件的 `Parent` 是 null,「since it was not accessed through a NotesRichTextItem.」。)

所以規則是:**要拿 file attachment,知道名字就用 `getAttachment(name)`,要列舉就用 `richTextItem.getEmbeddedObjects()` —— 絕不是 `document.getEmbeddedObjects()`。** 最後那個是給 OLE 物件用的。

## 真正的檔名是 Source,不是 Name

拿到 `EmbeddedObject` 後,你會想用 `Name` 拿檔名。多半對 —— 但有個情況會咬你。官方說 `Name`「returns the name of the file unless the attachment is a duplicate. If the attachment is a duplicate, this property returns an internal name.」—— 同一份文件夾兩個都叫 `report.pdf` 的檔,第二個的 `Name` 會是某個內部字串,不是 `report.pdf`。

`Source` 沒這個問題:「For a file attachment, returns the file name of the original file.」。`Name` 那頁自己也點出來:「(The Source property returns the file name in all cases.)」。所以要顯示、或要用真正檔名存檔時,讀 `Source`;`Name` 留給其他方法要的那個內部引用名。

## extractFile:把附件寫到儲存

`extractFile(path)`「Writes a file attachment to storage.」。參數是「The path and file name where you want to store the extracted file」—— 完整路徑**含檔名**,不是只給目錄。沒有回傳值。

```javascript
var body:NotesRichTextItem = doc.getFirstItem("Body");
var objs:java.util.Vector = body.getEmbeddedObjects();
var it = objs.iterator();
while (it.hasNext()) {
  var eo:NotesEmbeddedObject = it.next();
  if (eo.getType() == EmbeddedObject.EMBED_ATTACHMENT) {
    eo.extractFile("C:\\temp\\" + eo.getSource());   // Source = 真正檔名
  }
}
```

一個防呆:`extractFile` 只給附件 ——「For embedded objects and object links, this method throws an exception.」。所以如果那個 item 可能含 OLE 內容,先檢查 `Type`(見下)。在 XPages 裡讓使用者下載附件通常是用綁定的 File Download 控制項;`extractFile` 是給「伺服器端程式需要把 bytes 寫到磁碟」用的 —— 注意它寫到的是 **server** 的儲存,不是瀏覽器。

## 分辨附件和 OLE 物件:Type、FileSize、ClassName

因為一個類別涵蓋三種東西,呼叫「只給附件」或「只給 OLE」的方法前,要先確認手上這個是哪種:

- `getType()` 回一個 `int` —— `EmbeddedObject.EMBED_ATTACHMENT`、`EmbeddedObject.EMBED_OBJECT`、`EmbeddedObject.EMBED_OBJECTLINK` 其中之一。(拿那幾個具名常數去比,別寫字面數值 —— 官方只列名稱、沒給數值。)
- `getFileSize()` 是「The size of a file attachment, in bytes.」,而且「Returns 0 for embedded objects and links.」—— 所以非零的大小也等於告訴你它是附件。
- `getClassName()`「For file attachments, this property returns an empty string.」—— 只有 OLE 物件才帶 OLE class name。

而「只給 OLE」的方法裡,`activate` 和 `getVerbs` 對 file attachment 呼叫會丟例外(`activate` 那頁明寫「throws an exception if you invoke it on an EmbeddedObject that is a file attachment」)—— 跟 `extractFile` 對 OLE 物件丟例外對稱。先檢查 `Type`,兩邊都避得開。

## 同類別在其他語言

同一個 `NotesEmbeddedObject`:

- **LotusScript**:`NotesEmbeddedObject`,一樣的 `ExtractFile`、`Source` / `Name`、`Type`,一樣的分裂 —— `NotesDocument.EmbeddedObjects` 不含附件、`NotesRichTextItem.EmbeddedObjects` 含附件、`GetAttachment` 按名字拿一個。
- **Java**:`EmbeddedObject`,一樣的 API 加上 recycle —— 完整版在 [Java EmbeddedObject 那篇](/domino-news/posts/java-embeddedobject/)。Java 會給你要 recycle 的物件;XPages / SSJS 不用。
- **SSJS 專屬的**不是 API(方法共用),而是場景:XPages 裡你通常用綁定的 File Upload / Download 控制項呈現附件,只有伺服器端程式要讀或抽出 bytes 時才下降到這些方法。真要用時,記得大家第一個會踩的:`document.getEmbeddedObjects()` 不會給你附件 —— 走 rich text item 或 `getAttachment`、讀 `Source` 拿真正檔名。
