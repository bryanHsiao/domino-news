---
slug: ssjs-embeddedobject
title: "XPages 讀附件:document.getEmbeddedObjects() 不含附件,要用 getAttachment"
lang: zh-TW · en
pubDate: 2026-12-03T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（排 12/1-12/7 Java/SSJS 續寫）
author_model: Opus 4.8
review_model: general-purpose (獨立 fact-check subagent)
review_result: "ISSUES→已修;13 頁全 200。修 2 minor(doVerb 官方頁未載 throw→從清單移除、code 常數對齊 EmbeddedObject.EMBED_ATTACHMENT)+ 2 nit(補 Notes®、三項 list 不以斜線串當逐字)。getEmbeddedObjects 不含附件為官方原話、Type 常數官方無數值皆確認。"
created: 2026-12-01
updated: 2026-12-01
---

# Research trail — ssjs-embeddedobject (2026-12-03)

**Topic**: SSJS `NotesEmbeddedObject`（XPages,處理附件）。招牌坑:
`document.getEmbeddedObjects()` **不含 file attachment**(只含 OLE),附件走
`document.getAttachment(name)` 或 `richTextItem.getEmbeddedObjects()`;真檔名是
`Source`(Name 遇重複附件變內部名)。插旗 `coversClass: EmbeddedObject` ＋
`apiLang: ssjs`。排程 #3（12/3,配對 11/10 java-embeddedobject）。

## 為什麼是這題

- map 缺口:EmbeddedObject 有 Java 文（java-embeddedobject, 11/10）缺 SSJS 旗。
- SSJS 側實用:XPages 讀/抽附件是日常,getEmbeddedObjects 空手而回是頭號困惑。

## 研究來源

- **NotebookLM**：未用,走官方 SSJS reference（web-fetch agent,13 頁）。
- **WebFetch（web-fetch agent）**:
  - `r_domino_EmbeddedObject.html`（class）→「An embedded object / An object link / A file
    attachment」;OLE 在 UNIX/Mac 不支援、附件支援。SSJS 無 `Class`、只有 `ClassName`。
  - `r_domino_Document_EmbeddedObjects.html`（getEmbeddedObjects():Vector)→「this property
    does not include file attachments, nor OLE/1 objects created in Notes Release 3.」
  - `r_domino_RichTextItem_EmbeddedObjects.html` →「includes OLE/1 and OLE/2 embedded objects
    and object links as well as file attachments.」
  - `r_domino_Document_getAttachment.html` →「find file attachments that are not contained in a
    rich text item (such as an attachment in a Release 2 database)...」;找不到回 null;回傳物件
    Parent 為 null。
  - `r_domino_EmbeddedObject_Name.html` →「returns the name of the file unless the attachment is
    a duplicate...returns an internal name. (The Source property returns the file name in all
    cases.)」
  - `r_domino_EmbeddedObject_Source.html` →「returns the file name of the original file.」
  - `r_domino_EmbeddedObject_extractFile.html` →「Writes a file attachment to storage.」;參數
    是 path+filename;「For embedded objects and object links, this method throws an exception.」
  - `r_domino_EmbeddedObject_Type.html` → EMBED_ATTACHMENT/EMBED_OBJECT/EMBED_OBJECTLINK，**無數值**。
  - FileSize「bytes」/「Returns 0 for embedded objects and links.」;ClassName 附件回空字串;
    activate/doVerb/Verbs 對附件丟例外。
- **矛盾/假設修正**:(1) Type 常數官方**無數值** → 不寫 1454/1453/1452;(2) 經典坑**不是** V4.6,
  而是 Document.getEmbeddedObjects 不含附件;(3) XPages 直接串 response 下載**官方未提**(extractFile
  的 Nomad vfs 不算)→ 文章只述 extractFile 寫 server 儲存、不斷言 response streaming。

## 獨立審查 (review)

2026-12-01 補跑管線第 6 步:獨立 fact-check subagent(general-purpose,重抓官方頁逐條核對)。

VERDICT：ISSUES(已修)

13 頁官方全 HTTP 200。抓到 2 minor + 2 nit,皆已修:
- minor:`doVerb` 官方頁並未記載對 file attachment 會 throw(只 `activate` / `getVerbs` 有)→ 從「會 throw」清單移除 doVerb、改引 activate 官方句。
- minor:code sample 的常數 `NotesEmbeddedObject.EMBED_ATTACHMENT` → 對齊官方頁與內文的 `EmbeddedObject.EMBED_ATTACHMENT`。
- nit:引用補回 `Notes®` 的 ®;class 定義三項改以「any one of the following」+ 項目列舉呈現,不以斜線串當逐字引用。
正面確認:`document.getEmbeddedObjects()` 不含附件為官方原話(非過度宣稱)、Type 常數官方頁確實無數值。

## 查證 checklist

- [x] map 缺口（EmbeddedObject 缺 SSJS 旗）、不與 java-embeddedobject 重疊
- [x] 官方逐字（web-fetch agent 13 URL,主幹全 200）
- [x] 三 handle 差異(Document 不含附件/RichTextItem 含/getAttachment by name)、Source vs Name、extractFile 丟例外、Type/FileSize/ClassName 分辨
- [x] 矛盾檢查:Type 無數值、非 V4.6、response streaming 不斷言
- [x] coversClass: EmbeddedObject + apiLang ssjs（map-lang-report）
- [x] inline-link diversity
- [x] astro sync schema

## 標題候選

- [汰除] 純功能：`XPages 的 EmbeddedObject:處理附件` — 目錄。
- [汰除] 好處先行：`XPages 處理附件:getAttachment 與 Source` — 沒點出會踩的空手坑。
- [選定] 招牌坑：`XPages 讀附件:document.getEmbeddedObjects() 不含附件,要用 getAttachment`
  — 直接點出頭號困惑(方法回空不是 bug),好搜,不過度承諾。
  en 鏡像：`Reading Attachments in XPages: document.getEmbeddedObjects() Doesn't Include Attachments — Use getAttachment`

## 異動日誌

- 2026-12-01 建檔 / web-fetch agent 研究官方 SSJS reference（修正 Type 數值、V4.6、streaming 三處假設）/ 寫雙語草稿 / 進 _pending
- 2026-12-01 補跑獨立 fact-check(general-purpose subagent,重抓 13 官方頁)→ ISSUES,2 minor(doVerb throw 過度宣稱、code 常數命名空間)+ 2 nit 已修
