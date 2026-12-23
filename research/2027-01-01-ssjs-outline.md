---
slug: ssjs-outline
title: "SSJS 把 Notes outline 搬到 XPages 導覽：getOutline 找不到會丟例外，隱藏設定要分開讀"
lang: zh-TW · en
pubDate: 2027-01-01T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（12/25–1/4 排程，第 8 篇）
author_model: Opus 5.5
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 22 個官方頁）
review_result: ISSUES → 已修（0 BLOCKER / 3 minor / 3 nit，全部採納）
created: 2026-12-24
updated: 2026-12-24
---

# Research trail — ssjs-outline (2027-01-01)

**Topic**: NotesOutline／NotesOutlineEntry 的 SSJS 版，點亮 `/map/` 兩個節點的 SSJS 旗（Java 旗由 12/31 java-outline 點亮）。
避開 LS 05/20（屬性、常數、五個踩雷點）與 Java 12/31（參數決定位置、setLevel／save 文件與 jar 不一致）。
SSJS 切角：**在 XPages 把現有 Notes outline 讀出來當網頁導覽**——getOutline 丟例外、三套隱藏設定、getType 決定連結、
隱藏父項目要連子項目一起略過；外加 SSJS createEntry 文件少列字串多載。

## 研究來源

- **NotebookLM**：SSJS notebook `https://notebooklm.google.com/notebook/0c88f101-7fb7-4ce2-b35e-37a87d3547ec` ｜
  有無回答：⚠️ **未使用**——同日已確認 chat 汙染，清除需使用者同意。改走官方頁。
- **官方 SSJS 頁**（curl 抓取，46 個成員頁全部確認 title 非 404）：
  - r_domino_Outline.html／r_domino_OutlineEntry.html — 類別概述與成員清單（OutlineEntry 頁只列 setAction／setNamedElement／setNoteLink／setURL 四個方法、未列 recycle）
  - r_domino_Database_getOutline.html — 「An exception occurs if the outline does not exist.」；官方範例 try/catch
  - r_domino_Database_createOutline.html — 兩個多載
  - r_domino_OutlineEntry_IsHidden.html — 「hidden in the current user context (read) or hides the entry in all contexts (write)」；「The current user context can be the Notes client or a Web browser.」；「To read and write the hide properties with precision, see IsHiddenFromNotes, IsHiddenFromWeb, HideFormula, and UseHideFormula.」
  - r_domino_OutlineEntry_IsHiddenFromWeb／HideFormula／UseHideFormula.html — 各自定義
  - r_domino_OutlineEntry_Type.html／EntryClass.html — 常數列為 `OutlineEntry.OUTLINE_TYPE_*`／`OutlineEntry.OUTLINE_CLASS_*`
  - r_domino_OutlineEntry_URL／NamedElement／Formula.html — 「applies if the outline entry type is …」
  - r_domino_OutlineEntry_Level.html — Read-only、getLevel() : int、「Level 0 is the top level.」
  - r_domino_Outline_getNext／getNextSibling.html — 「immediately following」vs「at the same level」
  - r_domino_Outline_createEntry.html — ⚠️ 語法只列六個多載：fromEntry ×4、entryName、entryName+referenceEntry；參數表仍列 after／asChild
  - r_domino_Outline_moveEntry.html — asChild「child of the preceding entry」；default false（5.0.2）；after false + asChild true → exception；must save
  - r_domino_Outline_save.html — save() : void；must save
- **對照**：Java H_CREATEENTRY_METHOD_OUTLINE_JAVA.html 有八個多載（含 String, OutlineEntry, boolean, boolean）；LS 05/20 文說 GetNext depth-first
- **矛盾檢查**：
  - SSJS createEntry 少列兩個字串多載：Java 有、SSJS 頁沒列 → 文中只說「SSJS 頁沒列」，不宣稱能或不能呼叫；給照文件的兩步寫法。
  - isHidden 讀取會不會算 hide formula：官方沒寫 → 文中寫明，改分開讀三套設定。
  - 略過隱藏父項目的子項目：依 getNext depth-first（getNext/getNextSibling 對照 + LS 文）推得 → 文中標為推論，建議先印 label/level 確認。
  - hide formula 無法用這組 API 求值：OutlineEntry 頁方法清單無 evaluate 類方法 → 文中照實寫，範例保守略過。

## 獨立審查 (review)

VERDICT：ISSUES（0 BLOCKER）→ 全部修正後 ship

- minor 1：moveEntry「after 為 true 時前一個就是 sales」是推論，sales 已有子項目時官方沒寫位置 → 標為我的理解，範例搬完用 getParent 確認父項目再 save。同一推論也出現在已 staged 的 12/31 java-outline（前一輪審查 nit 2 建議加的），一併軟化。
- minor 2：TL;DR「子項目會掛到別的父項目」依 depth-first 推論 → 標「這是推論」。
- minor 3：isHidden 列為三套之一但範例不讀、TL;DR「不會替你算」與內文「官方沒寫」有張力 → TL;DR 改寫，內文補「伺服器端情境官方沒定義，範例不靠它」。
- nit 4：「參數表是給 fromEntry 用」→ 改「照語法列，帶這兩個參數的只有 fromEntry 多載」。
- nit 5：Java 多出的字串多載有兩個 → 補 `(String, OutlineEntry, boolean)`；en 改單數。
- nit 6：XSP 補「Resources 加入 script library」，`#{item.label}` 改 `#{javascript:item.label}`。
- 審查者確認：getOutline 丟例外、隱藏設定引述、getType 常數前綴 OutlineEntry.、各 getter 適用條件、Level、SSJS createEntry 只列六個且措辭只說「頁沒列」、save 引述、skipBelow 演算法在前序走訪下正確（getNext 若只走同層也不會錯）、zh/en 一致、站內連結存在。另：官方 getOutline 範例自身判的是 `database == null`（變數其實是 db），文中未引用該段。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 汙染，改官方頁）
- [x] 交叉驗證（矛盾見上，皆在文中照實呈現）
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 7 條、5 個不重複 URL、最高 28.6%）
- [x] build 通過（暫放 posts/ 建置 exit 0）
- [x] humanizer-zh-tw（作者依規則自審）
- [x] 獨立審查（VERDICT 見上）

## 標題候選

- [汰除] 並列：`SSJS 的 NotesOutline` — 只是類別名
- [汰除] 問題先行：`XPages 能沿用 Notes 的 outline 嗎？` — 問句太空
- [汰除] 概念 hook：`把 Notes 導覽搬上網頁` — 沒點出坑
- [選定] 做法先行：`SSJS 把 Notes outline 搬到 XPages 導覽：getOutline 找不到會丟例外，隱藏設定要分開讀`
  en 鏡像：`Moving a Notes outline into XPages navigation with SSJS: getOutline throws when it's missing, and hide settings are read separately`

## 異動日誌

- 2026-12-24 建檔 / 研究（NotebookLM 汙染 → SSJS 官方頁 46 頁 + Java createEntry 對照）/ 雙語稿 / 自審 / 標題 —— 本 session
- 2026-12-24 獨立審查 ISSUES（0 BLOCKER）→ 6 項全修（含軟化 12/31 同一推論）；status staged —— 本 session
