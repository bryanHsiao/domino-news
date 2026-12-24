---
slug: java-mimeheader
title: "Java 寫 MIME header：中文主旨用 addValText 帶 charset，讀回來要 getHeaderVal(false, true) 才會解碼"
lang: zh-TW · en
pubDate: 2027-01-04T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（12/25–1/4 排程，第 11 篇）
author_model: Opus 5.5
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 23 個頁面＋讀 3 篇站內文）
review_result: ISSUES → 已修（0 BLOCKER / 2 minor / 5 nit，全部採納）
created: 2026-12-24
updated: 2026-12-24
---

# Research trail — java-mimeheader (2027-01-04)

**Topic**: Java `MIMEHeader`，點亮 `/map/` NotesMIMEHeader 節點的 Java 旗。
避開 06/04 notes-mime-entity（LS 解析＋讀 header 基本）、11/13 java-mimeentity（setConvertMIME、走訪、getNthHeader 帶過、失效規則）、11/27 ssjs-mimeentity（寄 HTML mail、body charset、Body 名稱）。
Java 切角：**header 的寫與讀**——setter 各自取代範圍、中文主旨用 addValText+charset（RFC 2047）、getHeaderVal 預設不解碼、folded 會關掉 decoded。

## 研究來源

- **NotebookLM**：Java notebook `https://notebooklm.google.com/notebook/99039350-51ae-4d0c-b79b-8d922e29697b` ｜ 有無回答：⚠️ **未使用**——chat 汙染，清除需使用者同意。改走官方頁。
- **官方 Java 頁**（curl 抓取，全部 title 非 404）：
  - H_MIMEHEADER_CLASS_JAVA.html — 定義、Release 6、Access（getHeaderObjects／getNthHeader／createHeader）、RFC-822／RFC-2045 句
  - H_ADDVALTEXT_METHOD_MIMEHEADER_JAVA.html — 「Appends encoded text」、「If the header has no value, this text becomes the complete value」、charSet「acceptable to RFC-2047」、Usage 兩句（只 ASCII 不編碼；非 ASCII＋指定 charset 才 RFC-2047）、回傳 boolean、must save
  - H_GETHEADERVAL_METHOD_MIMEHEADER_JAVA.html — 三多載、folded／decoded 說明、「false is enforced if folded is true」、78／1024 折行
  - H_GETHEADERVALANDPARAMS_METHOD_MIMEHEADER_JAVA.html — 同參數
  - H_GETPARAMVAL_METHOD_MIMEHEADER_JAVA.html — 只有 folded，無 decoded
  - H_HEADERNAME_PROPERTY_MIMEHEADER_JAVA.html — 唯讀、「You cannot change the name of a header through the MIMEHeader class.」
  - H_REMOVE_METHOD_MIMEHEADER_JAVA.html — must save
  - H_SETHEADERVAL／SETHEADERVALANDPARAMS／SETPARAMVAL_METHOD_MIMEHEADER_JAVA.html — 各自取代範圍、「The parameter value includes any delimiting quotation marks.」、回傳 boolean 說明；setHeaderVal 頁未提編碼
  - H_CREATEHEADER_METHOD_MIMEENTITY_JAVA.html — 「has only a name」、超過同名上限回 null、setContentFromText 產生 Content-Type／CTE
  - H_GETNTHHEADER_METHOD_MIMEENTITY_JAVA.html — instance 從 1、「exist in the order they were last written」、回 null
  - H_HEADEROBJECTS_PROPERTY_MIMEENTITY_JAVA.html — Vector of MIMEHeader
  - H_CREATEMIMEENTITY_METHOD_DOC_JAVA.html — Body 預設、「non-Content headers become items in the document」
  - H_SETCONTENTFROMTEXT_METHOD_MIMEENTITY_JAVA.html — ENC_IDENTITY_8BIT／BINARY 才以指定 charset 儲存
  - H_ISCONVERTMIME_PROPERTY_JAVA.html — 「you should restore it before exiting」
  - H_SEND_METHOD_DOC_JAVA.html — 無 SendTo 時收件人參數必填
  - 範例頁：H_EXAMPLES_MIMEHEADER_CLASS_JAVA、H_EXAMPLES_ADDVALTEXT…（iso-8859-1 加「Æ」）、H_EXAMPLES_GETHEADERVAL…（用無參數 getHeaderVal()）、H_EXAMPLES_SETHEADERVAL／SETPARAMVAL／CREATEHEADER…（父 entity 自建 Content-Type multipart/mixed）
- **LS／SSJS 對照**：H_NOTESMIMEHEADER_CLASS.html（AddValText、GetHeaderVal…）、r_domino_MIMEHeader.html（addValText、getHeaderVal…）
- **RFC 2047**：https://www.rfc-editor.org/rfc/rfc2047.html（200；/rfc/rfc2047 會 301 到 info 頁，改用 .html）
- **javap**（Notes 12.0.2）：MIMEHeader 方法簽章與官方一致（addValText/setHeaderVal/setHeaderValAndParams/setParamVal 回 boolean）；MIMEEntity.ENC_IDENTITY_8BIT 存在；Document.send(boolean, String) 存在
- **站內**：11/13 java-mimeentity「很會咬人的失效規則」（save/send 後 MIMEEntity 失效）→ 範例的讀回迴圈放在 send 之前
- **矛盾／推論**：
  - setHeaderVal 放非 ASCII、addValText 不給 charset：官方都沒寫行為 → 文中照實寫、不依賴。
  - Body 的 Subject header 轉成 item 後值是否解碼：官方沒寫 → 建議先測。
  - setParamVal 非 ASCII 檔名編碼：官方沒寫 → 照實寫。
  - 11/27 ssjs-mimeentity 用 ENC_NONE + charset=UTF-8；setContentFromText Usage 寫要 ENC_IDENTITY_8BIT／BINARY 才以指定 charset 儲存 → 本文範例照官方用 8BIT；11/27 是否需更正另報使用者（不在本文範圍）。

## 獨立審查 (review)

VERDICT：ISSUES（0 BLOCKER）→ 全部修正後 ship

- minor 1：開頭把 `=?UTF-8?B?` 歸因給 setHeaderVal（官方沒寫）且與正文「讀取端沒解碼」矛盾 → 改為「setHeaderVal 會不會編碼官方沒寫」＋讀取端用 getHeaderVal()。
- minor 2：「才會／only when」把充分條件講成唯一條件 → TL;DR 與 sources 標題改「指定 charset 時會編碼；沒給 charset 頁面沒寫」。
- nit 3：addValText blockquote 拆回兩段。
- nit 4：getNthHeader「找不到回 null」→ 改「回傳值寫 header 或 null」。
- nit 5：表格參數名改官方的 headerParamValue／valueText。
- nit 6：範例只 send 不 save → 說明補一句（同官方 createHeader 範例；save 後 entity 也失效）。
- nit 7：finally 改還原成開頭記下的 isConvertMIME() 原值。
- 審查者確認：所有引述逐字、setter 表格忠實、只有 addValText 頁提 RFC-2047、getHeaderVal 預設與強制規則、getParamVal 無 decoded、官方 getHeaderVal 範例用無參數版、Body 特別處理、ENC_IDENTITY_8BIT 理由、send 收件人規則、讀回迴圈在 send 前符合失效規則、Form item 與 MIME 混用同官方範例、站內連結與描述相符、zh/en 一致。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 汙染，改官方頁＋javap）
- [x] 交叉驗證（見上）
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 6 條、6 個不重複 URL、各 16.7%）
- [x] build 通過（暫放 posts/ 建置 exit 0）
- [x] humanizer-zh-tw（作者依規則自審）
- [x] 獨立審查（VERDICT 見上）

## 標題候選

- [汰除] 並列：`Java 的 MIMEHeader` — 只是類別名
- [汰除] 問題先行：`為什麼讀回來的主旨是 =?UTF-8?B?...?=` — 只講讀的一半
- [汰除] 概念 hook：`MIME header 的中文編碼` — 沒點出方法
- [選定] 做法先行：`Java 寫 MIME header：中文主旨用 addValText 帶 charset，讀回來要 getHeaderVal(false, true) 才會解碼`
  en 鏡像：`Writing MIME headers in Java: use addValText with a charset for non-ASCII subjects, and getHeaderVal(false, true) to decode them`

## 異動日誌

- 2026-12-24 建檔 / 研究（NotebookLM 汙染 → Java 官方頁 22 頁＋LS/SSJS 類別頁＋RFC＋javap）/ 雙語稿 / 自審 / 標題 —— 本 session
- 2026-12-24 獨立審查 ISSUES（0 BLOCKER）→ 7 項全修；status staged —— 本 session
