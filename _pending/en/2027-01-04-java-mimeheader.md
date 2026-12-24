---
title: "Writing MIME headers in Java: use addValText with a charset for non-ASCII subjects, and getHeaderVal(false, true) to decode them"
description: "When you build a MIME message in Java, headers such as Subject and To are handled by MIMEHeader. This piece covers what to watch for when writing and reading them: a header from createHeader has only a name; setHeaderVal, setHeaderValAndParams and setParamVal each replace a different part; a non-ASCII subject should go through addValText(text, charset), the only method the docs say performs RFC 2047 encoding; when reading, getHeaderVal() doesn't decode by default, so use getHeaderVal(false, true), and note that decoding is turned off when folded is true. It ends with an example that sends a notification with a Chinese subject and reads the headers back."
pubDate: 2027-01-04T07:30:00+08:00
lang: en
tags:
  - "Java"
slug: java-mimeheader
sources:
  - title: "MIMEHeader class (Java) (Represents a header in a MIME document; Release 6; name/value/parameters per RFC-822 and RFC-2045) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MIMEHEADER_CLASS_JAVA.html"
  - title: "addValText (MIMEHeader - Java) (Appends encoded text; RFC-2047 encoding for non-US-ASCII text when a charset is given) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ADDVALTEXT_METHOD_MIMEHEADER_JAVA.html"
  - title: "getHeaderVal (MIMEHeader - Java) (folded / decoded parameters; false is enforced if folded is true; folding at 78 / 1024 characters) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETHEADERVAL_METHOD_MIMEHEADER_JAVA.html"
  - title: "createHeader (MIMEEntity - Java) (a new header has only a name; null past the limit for same-name headers; setContentFromText generates Content-Type) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATEHEADER_METHOD_MIMEENTITY_JAVA.html"
  - title: "RFC 2047: MIME Part Three: Message Header Extensions for Non-ASCII Text (IETF)"
    url: "https://www.rfc-editor.org/rfc/rfc2047.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "MIMEHeader"
apiLang: "java"
---

Your Java agent sends a notification every Monday morning with a Chinese subject meaning "this week's report is ready". The message is built with `MIMEEntity`, and the body's Chinese text is already handled with the right charset, but the subject was put in with `setHeaderVal` as a plain Chinese string, and the docs don't say whether that gets RFC 2047 encoding. Later, another agent that sorts incoming mail by subject calls `getHeaderVal()` and gets back a string like `=?UTF-8?B?...?=`.

Writing and reading headers both go through the `MIMEHeader` class. [The piece on reading MIME in Java](/domino-news/en/posts/java-mimeentity/) covers walking entities and getting headers; [the piece on sending HTML mail from XPages](/domino-news/en/posts/ssjs-mimeentity/) covers the body's charset. This one is only about headers: creating them, changing them, writing a non-ASCII subject, and decoding it when you read it back.

---

## TL;DR

- **A new header has only a name.** The header [`createHeader`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATEHEADER_METHOD_MIMEENTITY_JAVA.html) returns "has only a name. It has no value or parameters.", and the name can't be changed afterwards.
- **The three setters replace different parts.** `setHeaderVal` replaces the value and keeps the parameters; `setHeaderValAndParams` replaces both; `setParamVal` changes one parameter, and you supply its quotation marks yourself.
- **Non-ASCII text goes through addValText with a charset.** The [`addValText`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ADDVALTEXT_METHOD_MIMEHEADER_JAVA.html) page says text with non-US-ASCII characters is encoded per RFC 2047 when a charset is specified; it doesn't say what happens without one. The `setHeaderVal` page says nothing about encoding.
- **Ask for decoding when you read.** [`getHeaderVal()`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_GETHEADERVAL_METHOD_MIMEHEADER_JAVA.html) keeps encodings by default; use `getHeaderVal(false, true)`. When `folded` is true, `decoded` is forced to false.

---

## Getting a header: createHeader, getNthHeader, getHeaderObjects

[`MIMEHeader`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MIMEHEADER_CLASS_JAVA.html) represents one header on a MIME entity; the official definition is "A MIME header consists of a name, value, and parameters as defined in RFC-822 and RFC-2045." You get one from `MIMEEntity` in three ways:

- `createHeader(name)` creates a new one. A new header has only a name, no value or parameters. The docs add "This method returns null if creation of the header exceeds a known limit for headers of the same name.", so check for null.
- `getNthHeader(name)` or `getNthHeader(name, instance)` gets a header by name; `instance` starts at 1. There can be several headers of the same name, like `Received`, and the docs say they "exist in the order they were last written". The return value is documented as the header or null, so check for null.
- `getHeaderObjects()` returns all of the entity's headers as a `java.util.Vector` of `MIMEHeader`.

The name comes from `getHeaderName()`, a read-only property; the docs say "You cannot change the name of a header through the MIMEHeader class." To rename one, `remove()` it and `createHeader` a new one.

You usually don't create `Content-Type` and `Content-Transfer-Encoding` yourself. The `createHeader` page says "setContentFromBytes and setContentFromText generate Content-Type and Content-Transfer-Encoding headers.", so setting the content produces them. The official examples only create `Content-Type: multipart/mixed` by hand on a multipart parent entity.

## Writing values: three setters and addValText

| Method | What it does |
|---|---|
| `setHeaderVal(value)` | "replaces any existing value for the header leaving the parameters intact" |
| `setHeaderValAndParams(headerParamValue)` | "Any existing value for this header is replaced. Any existing parameters are replaced." |
| `setParamVal(name, value)` | sets one parameter; "The parameter value includes any delimiting quotation marks." |
| `addValText(valueText)` / `addValText(valueText, charSet)` | "Appends encoded text to a header value."; if the header has no value yet, the text becomes the complete value |

That `setParamVal` sentence means you put the quotes in yourself. For a `Content-Disposition` `filename` with spaces, write `setParamVal("filename", "\"Report 2027.pdf\"")`. How to encode a non-ASCII filename, the page doesn't say.

All four methods return `boolean`, described the same way: "true if the header value can be saved as a MIME header upon Document.save". All of them need `Document.save` before the change is written. I check the return value and log it when it's false.

## A non-ASCII subject: addValText with a charset

The `addValText` usage is explicit:

> If valueText contains only US-ASCII characters, no encoding occurs.
>
> If valueText contains non-US-ASCII characters and a character set is specified, encoding occurs according to RFC-2047

[RFC 2047](https://www.rfc-editor.org/rfc/rfc2047.html) is the standard for putting non-ASCII text in headers; encoded, it looks like `=?UTF-8?B?...?=`. So a Chinese subject is written like this:

```java
MIMEHeader subject = body.createHeader("Subject");
subject.addValText("本週報表已產生", "UTF-8");
```

The header has no value yet, so the text from `addValText` becomes the complete value.

Two cases the docs don't cover: putting non-ASCII text in with `setHeaderVal`, and calling `addValText` without a charset. The `setHeaderVal` page doesn't mention encoding at all, and the `addValText` page only describes the "non-ASCII with a charset" case. I don't rely on either; any header with non-ASCII text goes through `addValText(text, "UTF-8")`.

## Reading values: getHeaderVal doesn't decode by default

`getHeaderVal` has three overloads, and the two boolean parameters mean:

- `folded`: true folds into multiple lines per RFC-822; false (the default) unfolds into one line.
- `decoded`: true decodes RFC-2047 encodings; false (the default) keeps them. The docs add "false is enforced if folded is true".

So to read a non-ASCII subject:

```java
String text = subject.getHeaderVal(false, true);   // one line, decoded
```

Both `getHeaderVal()` and `getHeaderVal(true, true)` return the encoded string. The official `getHeaderVal` example uses the version with no parameters; that's fine for an English subject, but a Chinese one shows up as `=?UTF-8?B?...?=`. That's what the sorting agent in the opening saw.

`getHeaderValAndParams` takes the same parameters and includes the parameters in its result. `getParamVal(name)` and `getParamVal(name, folded)` only have `folded`, no `decoded` parameter.

On folding, the docs say "Depending on length (1024 for X-Notes-Item headers and 78 for other headers), folding inserts CRLFs to break the header into multiple lines.", and it also breaks after semicolons and commas. For values you compare or store in a field, `folded=false` keeps things simple.

## The name Body gets special handling

If `createMIMEEntity` is called without a name, the item is named `Body`. The [`createMIMEEntity`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CREATEMIMEENTITY_METHOD_DOC_JAVA.html) page says:

> A MIME entity named "Body" gets special support as a Domino mail message. In particular, non-Content headers become items in the document.

So after saving, the `Subject` header also becomes a `Subject` item on the document. Whether that item holds the decoded text or the encoded string, the page doesn't say. If another program will read it with `doc.getItemValueString("Subject")`, I'd confirm with a test message first.

## Full example: send a notification with a Chinese subject and read the headers back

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
            session.setConvertMIME(false);            // don't convert MIME to rich text

            Document doc = db.createDocument();
            doc.replaceItemValue("Form", "Memo");
            MIMEEntity body = doc.createMIMEEntity();  // named Body by default

            MIMEHeader subject = body.createHeader("Subject");
            if (subject == null || !subject.addValText("本週報表已產生", "UTF-8")) {
                System.out.println("Failed to write the Subject header");
            }

            Stream stream = session.createStream();
            stream.writeText("The report is in the shared folder.");
            body.setContentFromText(stream, "text/plain;charset=UTF-8",
                                    MIMEEntity.ENC_IDENTITY_8BIT);

            // Read back: each header's decoded value (body is invalid after send, so do it before)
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
                if (session != null) session.setConvertMIME(oldConvert);   // restore the original value
            } catch (NotesException e) {
                // ignore
            }
        }
    }
}
```

A few notes:

- `setContentFromText` uses `ENC_IDENTITY_8BIT`, following its usage: "If Content-Type specifies "text" and the "charset" parameter specifies a known Internet encoding, and encoding is ENC_IDENTITY_8BIT or ENC_IDENTITY_BINARY, content storage is with the specified character set. Otherwise, content storage is attempted with US-ASCII."
- `send(false, "ops@example.com")`: when the document has no `SendTo` item, the recipient argument is required. The example sends without saving, like the official `createHeader` example; to keep a copy of the sent message, handle save separately (the `MIMEEntity` is invalid after save too).
- The read-back loop runs before `send`. As [the piece on reading MIME in Java](/domino-news/en/posts/java-mimeentity/) explains, once you `save` or `send` the document, the `MIMEEntity` you hold is no longer valid. To read a message you received, get it again with `getMIMEEntity()` from that document.
- The `IsConvertMIME` page says "In general, if you change this setting, you should restore it before exiting.", so the example records the original value first and restores it in `finally`.

## What about LotusScript and SSJS?

- **LotusScript**: `NotesMIMEHeader`, with matching methods such as `AddValText` and `GetHeaderVal`; for reading the MIME structure, see [the LotusScript piece](/domino-news/en/posts/notes-mime-entity/).
- **SSJS**: `NotesMIMEHeader`; for building mail in XPages, see [the XPages HTML mail piece](/domino-news/en/posts/ssjs-mimeentity/).
- **On the Java side, remember**: non-ASCII headers go through `addValText(text, "UTF-8")`; read them back with `getHeaderVal(false, true)`; supply `setParamVal`'s quotes yourself; `createHeader` and `getNthHeader` can both return null.
