---
slug: java-viewcolumn
title: "Java 改 view 的欄位設計：建欄、刪欄的位置從 1 數，getColumns 的 Vector 從 0 數"
lang: zh-TW · en
pubDate: 2026-12-29T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（12/25–1/4 排程，第 5 篇）
author_model: Opus 5.5
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 20 個官方頁）
review_result: ISSUES → 已修（2 BLOCKER / 2 minor / 4 nit，全部採納）
created: 2026-12-24
updated: 2026-12-24
---

# Research trail — java-viewcolumn (2026-12-29)

**Topic**: ViewColumn 的 Java 版。點亮 `/map/` NotesViewColumn 的 Java 旗。LS 版（06/26）與 SSJS 版（12/21）都講「讀」欄位設計
（IsField／Formula／ItemName 的對應）。Java 這篇改講「改」設計：View.createColumn／copyColumn／removeColumn 的 1-based 位置 vs
getColumns 的 0-based Vector、setFormula 寫入會改欄類型、哪些屬性沒有 setter、沒有 save 與模板覆寫。

## 研究來源

- **NotebookLM**：Java notebook `https://notebooklm.google.com/notebook/99039350-51ae-4d0c-b79b-8d922e29697b` ｜
  有無回答：⚠️ **未使用**——同日已確認 chat 汙染，清除需使用者同意。改走官方頁。
- **官方頁**（curl 抓取，全部確認 title 非「HCL Software 404 Page」）：
  - H_NOTESVIEWCOLUMN_CLASS_JAVA.html — 「Represents a column in a view or folder.」；屬性清單（IsCategory、IsField、IsFormula、IsResponse、ItemName 只有 getter；⚠️ Position 列為「getPosition and setPosition」，與 Position 屬性頁的 Read-only 不一致）；「Use getColumns or getColumn in View. Use createColumn and copyColumn in View to create a new column.」
  - H_CREATECOLUMN_METHOD_VIEW_JAVA.html — Release 6.5 新增；四種多載；position「Defaults to the last column」；formula「"@DocNumber" is the default」；
    「Positioning is 1-based. This differs from the vector returned by Columns, which is 0-based.」
  - H_COPYCOLUMN_METHOD_VIEW_JAVA.html — Release 6.5 新增；來源 String 標題／ViewColumn／int 位置；「It must be in the same view.」只寫在 String 與 int 參數，ViewColumn 參數沒有；同上 1-based 句
  - H_EXAMPLE_COPYCOLUMN_METHOD_VIEW_JAVA.html — `viewTopics.copyColumn(viewAll.getColumn(1), 1)`，從另一個 view 複製（審查補）
  - **Notes.jar 實查**：`javap -cp C:/HCL/NotesR1202/jvm/lib/ext/Notes.jar lotus.domino.ViewColumn` → 有 `public abstract void setPosition(int)`；無 setCategory、無 setItemName。View 無 save。
  - H_REMOVECOLUMN_METHOD_VIEW_JAVA.html — Release 6.5 新增；無參數／標題／位置，預設最後一欄；同上 1-based 句
  - H_GETCOLUMN_METHOD_JAVA.html — 「A column number where 1 is the first column.」
  - H_COLUMNS_PROPERTY_JAVA.html — java.util.Vector of ViewColumn；「from left to right」
  - H_POSITION_PROPERTY_JAVA.html — Read-only；「Remember to add one to the vector index to get the correct position value.」
  - H_FORMULA_PROPERTY_JAVA.html — Read-write（Release 6.5）；讀：field 欄回空字串、simple function 回等價公式；
    寫：「The replacement formula must be valid and cannot be an empty string.」「If the formula is simply the name of a field, the column basis changes to the value of that field,
    IsField becomes true, and IsFormula becomes false.」及反向規則、simple function 等價規則
  - H_ISCATEGORY_PROPERTY_JAVA.html — Read-only；「If isCategory returns true, isSorted also returns true, since columns that are categorized must also be sorted.」
  - H_ISFIELD / H_ISFORMULA_PROPERTY_JAVA.html — Read-only；「"Subject" is a field but "@Trim(Subject)" is a formula.」
  - H_ISRESPONSE_PROPERTY_COLUMN_JAVA.html — Read-only
  - H_ITEMNAME_PROPERTY_JAVA.html — Read-only；Advanced tab；$1、$2
  - H_ISSORTED_PROPERTY_COLUMN_JAVA.html / H_ISHIDDEN_PROPERTY_JAVA.html / H_TITLE_PROPERTY_COLUMN_JAVA.html / H_WIDTH_PROPERTY_COLUMN_JAVA.html — Read-write（Release 6.5）；Width 頁無單位
  - H_NOTESVIEW_CLASS_JAVA.html — 方法清單無 save
  - H_EXAMPLES_NOTESVIEWCOLUMN_CLASS_JAVA.html — 走 getColumns、cast、getTitle／getPosition
  - LS（data/ls_classes.json）：IsCategory「Read-only」、Position「Read-only」
  - SSJS r_domino_ViewColumn_Title.html／_IsCategory.html — getTitle()/setTitle()、isCategory() Read-only（佐證「SSJS 命名同 Java」）
- **矛盾檢查**：
  - ⚠️ Position：屬性頁 Read-only、只列 getPosition；類別頁列 getPosition and setPosition → 以 Notes.jar（12.0.2）javap 查證 setPosition 存在；文中寫明文件不一致、方法存在但行為無說明、先在測試庫試。（初稿誤寫「沒有 setPosition」，審查 BLOCKER 2 抓出）
  - ⚠️ copyColumn same-view：只限 String/int 來源；ViewColumn 物件可跨 view（官方範例）。（初稿講過頭，審查 BLOCKER 1 抓出）
  - 搬欄（copyColumn 後原欄位置 +1）官方無範例 → 文中標為從位置定義推得，並建議刪前用 getColumn(6).getTitle() 確認。
  - createColumn 的 formula 參數是否套用 Formula 寫入規則（給欄名 → field 欄）官方未明說 → 文中用「應該」並建議印 isField() 確認。
  - 改設計後是否需存檔：View／ViewColumn 皆無 save、官方未提 → 文中只陳述這兩點、建議測試庫先跑；不宣稱「立即生效」。
  - 模板覆寫：依站上 10/18 模板繼承文（已審），文中以「可能」表述。

## 獨立審查 (review)

VERDICT：ISSUES（2 BLOCKER）→ 全部修正後 ship

- BLOCKER 1：copyColumn「只能在同一個 view 裡複製」講過頭——same-view 限制只寫在 String/int 參數，官方範例用 ViewColumn 物件從另一個 view 複製 → 改寫並引範例。
- BLOCKER 2：「沒有 setPosition」與類別頁（getPosition and setPosition）衝突 → 以 javap 查 Notes.jar 12.0.2，setPosition(int) 存在；改寫為「文件前後不一致、方法存在、行為無說明」，搬欄改列為「照文件寫好的方法」。
- minor 1：en description「repeat on every page」→「each of those three pages」。
- minor 2：sidecar 類別頁紀錄錯誤、矛盾檢查誤勾 → 已更正。
- nit 1：片段的 Vector 未 import、`added` 未用 → 改 `java.util.Vector`、去掉變數。
- nit 2：搬欄「+1」只在往左搬成立 → 補往右搬時位置不變。
- nit 3：createColumn 給欄名 → 補 IsField 頁原文當旁證。
- nit 4：模板段只給一種解法 → 補取消繼承、Prohibit + Propagate。
- 審查者確認：三頁 1-based 逐字引述、Formula 四條規則、各屬性 R/W 與 6.5 註記、View 無 save、完整範例可編譯、zh/en 一致、站內連結存在。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 汙染，改官方頁）
- [x] 交叉驗證（兩處矛盾已處理，見上）
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 4 條、4 個不重複 URL、各 25%）
- [x] build 通過（暫放 posts/ 建置 exit 0）
- [x] humanizer-zh-tw（作者依規則自審）
- [x] 獨立審查（VERDICT 見上）

## 標題候選

- [汰除] 並列：`Java 的 ViewColumn` — 只是類別名
- [汰除] 問題先行：`Java 加完 view 欄位，elementAt(2) 為什麼不是新欄？` — 只講一半
- [汰除] 概念 hook：`ViewColumn 能改的和不能改的` — 抽象
- [選定] 做法先行：`Java 改 view 的欄位設計：建欄、刪欄的位置從 1 數，getColumns 的 Vector 從 0 數`
  en 鏡像：`Changing view columns from Java: create and remove count from 1, the getColumns Vector counts from 0`

## 異動日誌

- 2026-12-24 建檔 / 研究（NotebookLM 汙染 → 官方 Java 頁 20 頁 + SSJS 2 頁 + LS catalogue）/ 雙語稿 / 自審 / 標題 —— 本 session
- 2026-12-24 獨立審查 ISSUES（2 BLOCKER）→ javap 查 Notes.jar 證實 setPosition 存在；8 項全修；status staged —— 本 session
