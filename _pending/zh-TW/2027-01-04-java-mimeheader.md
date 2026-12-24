---
title: "Java 寫 MIME header：中文主旨用 addValText 帶 charset，讀回來要 getHeaderVal(false, true) 才會解碼"
description: "用 Java 組 MIME 郵件時，Subject、To 這些 header 由 MIMEHeader 處理。這篇講寫和讀 header 時要注意的地方：createHeader 建出來的 header 只有名稱；setHeaderVal、setHeaderValAndParams、setParamVal 各自取代哪一部分；中文主旨要用 addValText(text, charset)，官方只寫了這個方法會做 RFC 2047 編碼；讀回來時 getHeaderVal() 預設不解碼，要用 getHeaderVal(false, true)，而且 folded 給 true 時解碼會被關掉。最後是一段寄出中文主旨通知信、再把 header 讀回來的範例。"
pubDate: 2027-01-04T07:30:00+08:00
lang: zh-TW
tags:
  - "Java"
slug: java-mimeheader
sources:
  - title: "MIMEHeader class (Java)（Represents a header in a MIME document、Release 6、name/value/parameters per RFC-822 and RFC-2045）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MIMEHEADER_CLASS_JAVA.html"
  - title: "addValText (MIMEHeader - Java)（Appends encoded text、non-US-ASCII 且指定 charset 時依 RFC-2047 編碼）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ADDVALTEXT_METHOD_MIMEHEADER_JAVA.html"
  - title: "getHeaderVal (MIMEHeader - Java)（folded／decoded 參數、false is enforced if folded is true、78／1024 字元折行）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETHEADERVAL_METHOD_MIMEHEADER_JAVA.html"
  - title: "createHeader (MIMEEntity - Java)（新 header 只有名稱、超過同名上限回 null、setContentFromText 會自己產生 Content-Type）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATEHEADER_METHOD_MIMEENTITY_JAVA.html"
  - title: "RFC 2047: MIME Part Three: Message Header Extensions for Non-ASCII Text（IETF）"
    url: "https://www.rfc-editor.org/rfc/rfc2047.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "MIMEHeader"
apiLang: "java"
---

你的 Java agent 每週一早上寄一封通知信，主旨是「本週報表已產生」。信是用 `MIMEEntity` 組的，內文的中文已經照 charset 的規則處理好了，但主旨你用 `setHeaderVal` 直接塞中文字串，這樣寫會不會照 RFC 2047 編碼，官方頁沒寫。之後另一支 agent 要依主旨分類收到的信，用 `getHeaderVal()` 讀出來的卻是一串 `=?UTF-8?B?...?=`。

header 的寫和讀都在 `MIMEHeader` 這個類別。[Java 讀 MIME 那篇](/domino-news/posts/java-mimeentity/)講過怎麼走訪 entity、拿到 header；[XPages 寄 HTML mail 那篇](/domino-news/posts/ssjs-mimeentity/)講過內文的 charset。這篇只講 header：怎麼建、怎麼改、中文主旨怎麼寫，以及讀回來時怎麼解碼。

---

## 重點摘要

- **新建的 header 只有名稱。** [`createHeader`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATEHEADER_METHOD_MIMEENTITY_JAVA.html) 回的 header「has only a name. It has no value or parameters.」，名稱建立後就不能改。
- **三個 setter 取代的範圍不同。** `setHeaderVal` 換值、保留參數；`setHeaderValAndParams` 值和參數一起換；`setParamVal` 只改一個參數，值要自己包含引號。
- **非 ASCII 文字用 addValText 加 charset。** [`addValText`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ADDVALTEXT_METHOD_MIMEHEADER_JAVA.html) 頁寫，文字含非 US-ASCII 字元而且指定了 charset 時，會依 RFC 2047 編碼；沒給 charset 會怎樣，頁面沒寫。`setHeaderVal` 頁沒有提到編碼。
- **讀回來要指定解碼。** [`getHeaderVal()`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETHEADERVAL_METHOD_MIMEHEADER_JAVA.html) 預設保留編碼，要用 `getHeaderVal(false, true)`。`folded` 給 true 時，`decoded` 會被強制成 false。

---

## 取得 header：createHeader、getNthHeader、getHeaderObjects

[`MIMEHeader`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MIMEHEADER_CLASS_JAVA.html) 代表 MIME entity 上的一個 header，官方定義是「A MIME header consists of a name, value, and parameters as defined in RFC-822 and RFC-2045.」。它從 `MIMEEntity` 來，有三種拿法：

- `createHeader(name)`：建一個新的。新 header 只有名稱，沒有值和參數。官方另外寫「This method returns null if creation of the header exceeds a known limit for headers of the same name.」，所以拿到之後先判斷 null。
- `getNthHeader(name)` 或 `getNthHeader(name, instance)`：拿指定名稱的 header，`instance` 從 1 開始。同名 header 可以有好幾個，像 `Received`，官方說它們「exist in the order they were last written」。回傳值寫的是 MIME header 或 null，拿到後先判斷。
- `getHeaderObjects()`：這個 entity 的全部 header，回 `java.util.Vector`，元素是 `MIMEHeader`。

名稱用 `getHeaderName()` 讀，這是唯讀屬性，官方寫「You cannot change the name of a header through the MIMEHeader class.」。要改名，只能 `remove()` 舊的，再 `createHeader` 一個新的。

`Content-Type` 和 `Content-Transfer-Encoding` 通常不用自己建。`createHeader` 頁寫「setContentFromBytes and setContentFromText generate Content-Type and Content-Transfer-Encoding headers.」，設定內容時就產生了。官方範例只有在 multipart 的父 entity 上自己建 `Content-Type: multipart/mixed`。

## 寫值：三個 setter 加一個 addValText

| 方法 | 做什麼 |
|---|---|
| `setHeaderVal(value)` | 「replaces any existing value for the header leaving the parameters intact」 |
| `setHeaderValAndParams(headerParamValue)` | 「Any existing value for this header is replaced. Any existing parameters are replaced.」 |
| `setParamVal(name, value)` | 設一個參數；「The parameter value includes any delimiting quotation marks.」 |
| `addValText(valueText)` / `addValText(valueText, charSet)` | 「Appends encoded text to a header value.」；header 還沒有值時，這段文字就是完整的值 |

`setParamVal` 那句的意思是引號要自己放進去。例如 `Content-Disposition` 的 `filename` 參數，檔名有空白時要寫成 `setParamVal("filename", "\"月報 2027.pdf\"")`。檔名含中文時要怎麼編碼，這個頁面沒有寫。

這四個方法都回 `boolean`，說明一樣是「true if the header value can be saved as a MIME header upon Document.save」，都要再 `Document.save` 才會寫進文件。我會檢查回傳值，是 false 就記一筆 log。

## 中文主旨：用 addValText 帶 charset

`addValText` 的 Usage 寫得很明確：

> If valueText contains only US-ASCII characters, no encoding occurs.
>
> If valueText contains non-US-ASCII characters and a character set is specified, encoding occurs according to RFC-2047

[RFC 2047](https://www.rfc-editor.org/rfc/rfc2047.html) 是讓 header 能放非 ASCII 文字的標準，編碼後就是 `=?UTF-8?B?...?=` 這種格式。所以中文主旨要這樣寫：

```java
MIMEHeader subject = body.createHeader("Subject");
subject.addValText("本週報表已產生", "UTF-8");
```

header 剛建好還沒有值，`addValText` 的文字就成為完整的值。

官方沒寫的有兩種情況：用 `setHeaderVal` 塞中文，以及呼叫 `addValText` 時不給 charset。`setHeaderVal` 頁完全沒提編碼，`addValText` 頁只講了「非 ASCII 加 charset」這一種。我不依賴這兩種情況，header 裡有中文就一律用 `addValText(text, "UTF-8")`。

## 讀值：getHeaderVal 預設不解碼

`getHeaderVal` 有三個多載，兩個 boolean 參數的意思是：

- `folded`：true 依 RFC-822 折成多行，false（預設）攤成一行。
- `decoded`：true 解開 RFC-2047 編碼，false（預設）保留編碼。官方加註「false is enforced if folded is true」。

所以讀中文主旨要用：

```java
String text = subject.getHeaderVal(false, true);   // 一行、解碼
```

用 `getHeaderVal()` 或 `getHeaderVal(true, true)` 都會拿到編碼過的字串。官方的 `getHeaderVal` 範例用的是不帶參數的版本，主旨是英文時沒差，中文就會看到 `=?UTF-8?B?...?=`。開頭那支分類 agent 讀到的就是這個。

`getHeaderValAndParams` 的參數一樣，回傳值包含參數。`getParamVal(name)` 和 `getParamVal(name, folded)` 只有 `folded`，沒有 `decoded` 參數。

折行規則：官方寫「Depending on length (1024 for X-Notes-Item headers and 78 for other headers), folding inserts CRLFs to break the header into multiple lines.」，也會在分號和逗號後面斷行。拿來比對或存進欄位的值，用 `folded=false` 比較單純。

## Body 這個名稱有特別處理

`createMIMEEntity` 不給名稱時，item 名稱是 `Body`。[`createMIMEEntity`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATEMIMEENTITY_METHOD_DOC_JAVA.html) 頁寫：

> A MIME entity named "Body" gets special support as a Domino mail message. In particular, non-Content headers become items in the document.

所以 `Subject` header 存檔後也會變成文件上的 `Subject` item。這個 item 的值是解碼後的中文、還是編碼過的字串，頁面沒有寫。如果另一支程式要用 `doc.getItemValueString("Subject")` 讀，我會先用一封測試信確認。

## 完整範例：寄一封中文主旨的通知信，再把 header 讀回來

```java
import lotus.domino.*;
import java.util.Vector;

public class JavaAgent extends AgentBase {
    public void NotesMain() {
        Session session = null;
        boolean oldConvert = true;
        try {
            session = getSession();
            oldConvert = session.isConvertMIME();
            Database db = session.getAgentContext().getCurrentDatabase();
            session.setConvertMIME(false);            // 不把 MIME 轉成 rich text

            Document doc = db.createDocument();
            doc.replaceItemValue("Form", "Memo");
            MIMEEntity body = doc.createMIMEEntity();  // 名稱預設 Body

            MIMEHeader subject = body.createHeader("Subject");
            if (subject == null || !subject.addValText("本週報表已產生", "UTF-8")) {
                System.out.println("Subject header 寫入失敗");
            }

            Stream stream = session.createStream();
            stream.writeText("報表已放在共用資料夾。");
            body.setContentFromText(stream, "text/plain;charset=UTF-8",
                                    MIMEEntity.ENC_IDENTITY_8BIT);

            // 讀回來：列出每個 header 解碼後的值（send 之後 body 就失效，所以放在 send 之前）
            Vector headers = body.getHeaderObjects();
            for (int i = 0; i < headers.size(); i++) {
                MIMEHeader h = (MIMEHeader) headers.elementAt(i);
                System.out.println(h.getHeaderName() + ": " + h.getHeaderVal(false, true));
            }

            doc.send(false, "ops@example.com");
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            try {
                if (session != null) session.setConvertMIME(oldConvert);   // 還原成原本的值
            } catch (NotesException e) {
                // 忽略
            }
        }
    }
}
```

幾個說明：

- `setContentFromText` 用 `ENC_IDENTITY_8BIT`，是照它的 Usage：「If Content-Type specifies "text" and the "charset" parameter specifies a known Internet encoding, and encoding is ENC_IDENTITY_8BIT or ENC_IDENTITY_BINARY, content storage is with the specified character set. Otherwise, content storage is attempted with US-ASCII.」
- `send(false, "ops@example.com")`：文件沒有 `SendTo` item 時，收件人參數是必填的。範例只 send 不 save，跟官方 `createHeader` 範例一樣；要留存寄出的信，另外處理 save（save 之後 `MIMEEntity` 也會失效）。
- 讀回的迴圈放在 `send` 之前。[Java 讀 MIME 那篇](/domino-news/posts/java-mimeentity/)整理過，對文件做 `save`、`send` 等操作後，手上的 `MIMEEntity` 就失效了。讀收到的信時，從那份文件 `getMIMEEntity()` 重新拿。
- `IsConvertMIME` 頁寫「In general, if you change this setting, you should restore it before exiting.」，所以開頭先記下原本的值，在 `finally` 還原。

## 同類別在其他語言

- **LotusScript**：`NotesMIMEHeader`，有對應的 `AddValText`、`GetHeaderVal` 等方法；讀 MIME 結構見 [LotusScript 那篇](/domino-news/posts/notes-mime-entity/)。
- **SSJS**：`NotesMIMEHeader`，在 XPages 組信的流程見 [XPages 寄 HTML mail 那篇](/domino-news/posts/ssjs-mimeentity/)。
- **Java 這端要記住的**：中文 header 用 `addValText(text, "UTF-8")`；讀回用 `getHeaderVal(false, true)`；`setParamVal` 的引號要自己放；`createHeader` 和 `getNthHeader` 都可能回 null。
