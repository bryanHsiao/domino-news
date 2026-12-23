---
slug: java-viewentry
title: "Java 讀 ViewEntry 的欄值：數字是 Double，日期是要自己回收的 DateTime"
lang: zh-TW · en
pubDate: 2026-12-30T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（12/25–1/4 排程，第 6 篇）
author_model: Opus 5.5
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 15 個官方頁）
review_result: ISSUES → 已修（0 BLOCKER / 6 minor / 5 nit，全部採納）
created: 2026-12-24
updated: 2026-12-24
---

# Research trail — java-viewentry (2026-12-30)

**Topic**: ViewEntry 的 Java 版，點亮 `/map/` NotesViewEntry 的 Java 旗。避開已寫角度：LS 06/22（ColumnValues 不開文件、StampAll）、
Java ViewNavigator 11/14（autoupdate／CacheSize／走訪 recycle）、SSJS 11/15（typeahead／集合只含 document 列）。
本篇切角：**欄值在 Java 裡的型別**——Double／DateTime／String、多值 Vector、拿不到的值，以及 entry 本身的型別細節。

## 研究來源

- **NotebookLM**：Java notebook `https://notebooklm.google.com/notebook/99039350-51ae-4d0c-b79b-8d922e29697b` ｜
  有無回答：⚠️ **未使用**——同日已確認 chat 汙染，清除需使用者同意。改走官方頁。
- **官方頁**（curl 抓取，全部確認 title 非 404）：
  - H_NOTESVIEWENTRY_CLASS_JAVA.html — 「Represents a view entry. A view entry describes a row in a view.」；「The three types of view entries are document, category, and total.」；
    「Documents retrieved from view entries do not have ColumnValues, FTSearchScore, or ParentView set.」；方法 getPosition／getRead／recycle
  - H_COLUMNVALUES_PROPERTY_ENTRY_JAVA.html — 「java.util.Vector; elements are Double, DateTime, or String」；「A column value is not returned if it is determined by: A formula containing a UI-only function such as @IsExpandable or @DocNumber. A constant.」
  - H_EXAMPLES_COLUMNVALUES_PROPERTY_VEC_JAVA.html — `if (v.elementAt(i) != null)`；印 `"Column " + (i+1)`；`getClass().getName()`
  - H_COLUMNVALUES_PROPERTY_JAVA.html（Document）— 「Take care to treat a column with multiple values as type java.util.Vector.」；同樣的不回傳兩條
  - H_RECYCLE_METHOD_JAVA.html — `recycle()`／`recycle(java.util.Vector objects)`「the vector contains the Domino Objects to be recycled」；「Garbage collection has no effect on Domino Objects unless you first explicitly recycle them.」；「Recycling a parent recycles all the children.」
  - H_DOCUMENT_PROPERTY_ENTRY_JAVA.html — 「Returns null if the view entry is not a document. Returns null if the document is deleted after the ViewEntry object is created.」
  - H_NOTEID_PROPERTY_ENTRY_JAVA.html／H_UNIVERSALID_PROPERTY_ENTRY_JAVA.html — category／total 回空字串
  - H_ISVALID_PROPERTY_ENTRY_JAVA.html — 刪除 stub；「you should check isValid before attempting to access the document」
  - H_GETPOSITION_METHOD_ENTRY_JAVA.html — `getPosition(char separator)`；「"2.3" for the third document of the second category」
  - H_GETREAD_METHOD_ENTRY_JAVA.html — 「new with Release 8.5」；文件寫 `public Boolean getRead()`
  - H_TOJAVADATE_METHOD_JAVA.html — `public java.util.Date toJavaDate()`
- **Notes.jar 實查**（`javap -cp C:/HCL/NotesR1202/jvm/lib/ext/Notes.jar`，Notes 12.0.2）：
  - `lotus.domino.ViewEntry`：`boolean getRead()`、`boolean getRead(String)`（文件寫 Boolean）；另有 `getNoteIDAsInt()`、`isPreferJavaDates()`／`setPreferJavaDates(boolean)`——
    猜測的官方頁網址皆 404，文中標「官方 Java 頁沒有說明，這篇不用」
  - `lotus.domino.DateTime extends lotus.domino.Base`；有 `toJavaDate()`
- **矛盾檢查**：
  - getRead 回傳型別：文件 Boolean vs jar boolean → 文中照實寫兩者，說明編譯上無差別。
  - 多值欄：ViewEntry 頁沒提、Document 頁有提 → 文中明寫是把 Document 頁的處理套用過來（推論）。
  - 「不回傳」是 null 還是少一格：兩頁都沒寫 → 文中寫明官方沒說，建議印 size() 比對。
  - recycle(Vector) 處理混合型別 Vector、欄值 DateTime 是否算 entry 的 child：官方都沒寫 → 文中不宣稱，改逐個 recycle。

## 獨立審查 (review)

VERDICT：ISSUES（0 BLOCKER）→ 全部修正後 ship

- minor 1：「元素只有三種型別」與文中多值 Vector 自相矛盾 → 改「官方只列三種」。
- minor 2：「數字一律是 Double」是推論 → 改「官方列的型別裡數字只有 Double 一種，所以…」。
- minor 3：null 或少一格——漏了 Document 頁「each element … corresponds to a column value」「Some elements … might have no value」線索 → 補上並標明是 Document 頁說法。
- minor 4：Document 頁元素型別寫 Object → 補為「ViewEntry 清單不一定完整」的旁證。
- minor 5：表格 category/total 的 getColumnValues 格無依據 → 改「官方沒有分型別說明」。
- minor 6：「常被拿來省事」是無出處的通行描述 → 改「看起來可以拿來省事」。
- nit 7：用 entry 的 getParent 的建議出自 Document（ViewEntry）頁；getParent 回 Object → 補。
- nit 8：getRead javap 補「14.5 的 jar 沒查」。
- nit 9：setPreferJavaDates 補「不建議依賴」。
- nit 10：SSJS 生命週期改為指向 XPages 那篇，不再斷言。
- nit 11：LS 段收斂為「型別由 Variant 承接、沒有 recycle 概念」（ColumnValues 是 Variant 陣列有依據：H_COLUMNVALUES_PROPERTY_5887.html）。
- 審查者確認：所有逐字引述相符、完整範例可編譯且 recycle 順序正確、zh/en 一致、站內連結存在。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 汙染，改官方頁 + javap）
- [x] 交叉驗證（矛盾見上，皆在文中照實呈現）
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 5 條、5 個不重複 URL、各 20%）
- [x] build 通過（暫放 posts/ 建置 exit 0）
- [x] humanizer-zh-tw（作者依規則自審）
- [x] 獨立審查（VERDICT 見上）

## 標題候選

- [汰除] 並列：`Java 的 ViewEntry` — 只是類別名
- [汰除] 問題先行：`Java 讀 view 欄值為什麼丟 ClassCastException？` — 只講一半
- [汰除] 概念 hook：`ViewEntry 欄值的三種型別` — 抽象
- [選定] 做法先行：`Java 讀 ViewEntry 的欄值：數字是 Double，日期是要自己回收的 DateTime`
  en 鏡像：`Reading ViewEntry column values in Java: numbers are Double, dates are DateTime objects you recycle`

## 異動日誌

- 2026-12-24 建檔 / 研究（NotebookLM 汙染 → 官方 Java 頁 + javap Notes.jar 12.0.2）/ 雙語稿 / 自審 / 標題 —— 本 session
- 2026-12-24 獨立審查 ISSUES（0 BLOCKER）→ 11 項全修；status staged —— 本 session
