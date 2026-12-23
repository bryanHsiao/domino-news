---
slug: java-outline
title: "Java 改 outline 的結構：entry 放哪裡看 after 和 asChild，Level 只能讀"
lang: zh-TW · en
pubDate: 2026-12-31T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（12/25–1/4 排程，第 7 篇）
author_model: Opus 5.5
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 22 個官方頁）
review_result: ISSUES → 已修（0 BLOCKER / 2 minor / 5 nit，全部採納）
created: 2026-12-24
updated: 2026-12-24
---

# Research trail — java-outline (2026-12-31)

**Topic**: Outline／OutlineEntry 的 Java 版，點亮 `/map/` NotesOutline、NotesOutlineEntry 的 Java 旗。LS 05/20 已寫屬性／常數／走訪與
五個踩雷點（Save、SetNamedElement 取代 SetView、UseHideFormula、GetNext depth-first、legacy）。Java 這篇切角：**樹狀位置只能靠參數**
（referenceEntry／after／asChild 的預設值差異、官方範例自相矛盾）、setNoteLink 多載、文件與 Notes.jar 的兩處不一致（setLevel、save 回傳型別）。

## 研究來源

- **NotebookLM**：Java notebook `https://notebooklm.google.com/notebook/99039350-51ae-4d0c-b79b-8d922e29697b` ｜
  有無回答：⚠️ **未使用**——同日已確認 chat 汙染，清除需使用者同意。改走官方頁。
- **官方頁**（curl 抓取，全部確認 title 非 404）：
  - H_NOTESOUTLINE_CLASS_JAVA.html — 「Represents an outline in a database.」；方法清單；createOutline／getOutline
  - H_NOTESOUTLINEENTRY_CLASS_JAVA.html — 屬性清單 ⚠️「Level through getLevel and setLevel」
  - H_LEVEL_PROPERTY_OUTLINEENTRY_JAVA.html — 「Read-only. The level of this entry.」「Level 0 is the top level.」語法只列 getLevel
  - H_CREATEENTRY_METHOD_OUTLINE_JAVA.html — 八個多載；「All the methods except createEntry(String entryName) are new in Release 5.0.2」；after「true (default)」；asChild「The default is false.」；fromEntry 複製；must save
  - H_ADDENTRY_METHOD_OUTLINE_JAVA.html — 「obsolete as of Release 5.0.2」；asChild「true (default)」；after false + asChild true → exception
  - H_MOVEENTRY_METHOD_OUTLINE_JAVA.html — 「The parameter default changed to false in Release 5.0.2.」；after false + asChild true → exception；「Moving an entry to the beginning of the outline makes it a top-level (level 0) entry.」
  - H_REMOVEENTRY_METHOD_OUTLINE_JAVA.html — 「Deletes an entry and its subentries」；「An attempt to access entries removed with this method throws an exception.」
  - H_SAVE_METHOD_OUTLINE_JAVA.html — 語法 `public void save()`；must save
  - H_SETNOTELINK／SETNAMEDELEMENT／SETURL／SETACTION_METHOD_OUTLINEENTRY_JAVA.html — 簽章、回傳 boolean「true if … set successfully」、設定的 type／class
  - H_DOCUMENT／VIEW／DATABASE_PROPERTY_OUTLINEENTRY_JAVA.html — 適用的 type／class，否則 null
  - H_EXAMPLES_CREATEENTRY_METHOD_OUTLINE_JAVA.html — ⚠️ 說明「creates an entry as a subentry to the first entry」但程式 `createEntry("Some Documents", outline.getFirst(), true, false)`；之後 setLabel；複製範例
  - H_EXAMPLES_MOVEENTRY_METHOD_OUTLINE_JAVA.html — `moveEntry(entry, outline.getFirst(), false)`；走訪時 recycle
  - SSJS r_domino_Outline.html／r_domino_OutlineEntry.html — 方法名同 Java（佐證「SSJS 同名」）
  - LS（data/ls_classes.json）：Level「Read-only」；SetNoteLink 語法欄有兩種寫法（三參數 / Obj）→ 不在文中比較 LS 參數個數
- **Notes.jar 實查**（`javap -cp C:/HCL/NotesR1202/jvm/lib/ext/Notes.jar`，Notes 12.0.2）：
  - `lotus.domino.OutlineEntry`：只有 `int getLevel()`，**無 setLevel**；setNoteLink(Database/View/Document)、setURL、setNamedElement、setAction 皆回 boolean
  - `lotus.domino.Outline`：`public abstract int save() throws NotesException`（文件寫 void）；createEntry 八個多載
- **矛盾檢查**：
  - Level：類別頁列 setLevel vs 屬性頁 Read-only → jar 無 setLevel，文中寫明。與 12/29 ViewColumn setPosition（jar 有）對照。
  - save 回傳：文件 void vs jar int → 文中照實寫、不依賴回傳值。
  - 官方 createEntry 範例：說明「subentry」vs 程式 asChild=false → 文中指出並依參數說明解讀。
  - after false + asChild true 例外：只寫在 addEntry／moveEntry 頁，createEntry 頁沒寫 → 文中寫明出處、不推到 createEntry。
  - 已有子項目時新子項目的順位：官方沒寫 → 建議建完走一遍確認。

## 獨立審查 (review)

VERDICT：ISSUES（0 BLOCKER）→ 全部修正後 ship

- minor 1：zh 複製段「很多 outline」與「同一個 outline」兜不起來 → 改為同一 outline 內多處。
- minor 2：「其他情況回 null」是推論 → 改為官方「or null」＋「applies if」，補 getDatabase 含 NAMEDELEMENT。
- nit 1：after/asChild 例外句引述出自 moveEntry 頁，addEntry 頁措辭略異 → 改寫出處。
- nit 2：moveEntry 的 asChild 是「child of the preceding entry」→ 補一句。
- nit 3：description／TL;DR 的 jar 補版本（Notes 12.0.2）。
- nit 4：範例註解改「getNext 不限同層」。
- nit 5：SSJS 頁沒列 recycle → 補。
- 審查者確認：預設值表與引述、官方範例 subentry 矛盾成立且措辭公允、Level／save 描述節制、與 12/29 setPosition 對照屬實、set 方法回 boolean、完整範例可編譯、失敗不 save 有官方依據、站內連結存在。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 汙染，改官方頁 + javap）
- [x] 交叉驗證（矛盾見上，皆在文中照實呈現）
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 5 條、5 個不重複 URL、各 20%）
- [x] build 通過（暫放 posts/ 建置 exit 0）
- [x] humanizer-zh-tw（作者依規則自審）
- [x] 獨立審查（VERDICT 見上）

## 標題候選

- [汰除] 並列：`Java 的 Outline 與 OutlineEntry` — 只是類別名
- [汰除] 問題先行：`Java 的 OutlineEntry 為什麼沒有 setLevel？` — 只講一半
- [汰除] 概念 hook：`用 Java 程式化建導覽` — 抽象
- [選定] 做法先行：`Java 改 outline 的結構：entry 放哪裡看 after 和 asChild，Level 只能讀`
  en 鏡像：`Changing an outline's structure from Java: where an entry goes is set by after and asChild, and Level is read-only`

## 異動日誌

- 2026-12-24 依 1/1 ssjs-outline 審查 minor 1：moveEntry「after true 時 preceding = referenceEntry」改標為推論、補 getParent 確認 —— 本 session

- 2026-12-24 建檔 / 研究（NotebookLM 汙染 → 官方 Java 頁 + 範例頁 + javap Notes.jar 12.0.2）/ 雙語稿 / 自審（拿掉無依據的 LS SetNoteLink 參數比較）/ 標題 —— 本 session
- 2026-12-24 獨立審查 ISSUES（0 BLOCKER）→ 7 項全修；status staged —— 本 session
