---
slug: ssjs-richtext-doclink-section
title: "SSJS 盤點 rich text 裡的 doclink：DocUnID 全是 0 就不是連文件，目標屬性都能改寫"
lang: zh-TW · en
pubDate: 2026-12-26T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（12/25–1/4 排程，第 2 篇）
author_model: Opus 5.5
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 21 個官方頁）
review_result: ISSUES → 已修（0 BLOCKER / 2 minor / 3 nit，全部採納）
created: 2026-12-24
updated: 2026-12-24
---

# Research trail — ssjs-richtext-doclink-section (2026-12-26)

**Topic**: RichTextDoclink + RichTextSection 的 SSJS 版。點亮 `/map/` 兩個節點的 SSJS 旗。Java 版（12/23）已講建立方式、
remove vs removeLinkage、BarColor 唯讀卻有 setter。為避免重複，SSJS 這篇的主軸改成「盤點與改寫既有 doclink」：
走訪 → 用 32 個 0 判斷目標類型 → 改寫可寫的目標屬性；section 只補 SSJS 多載與 remove 連內容刪的差別。

## 研究來源

- **NotebookLM**：SSJS notebook `https://notebooklm.google.com/notebook/0c88f101-7fb7-4ce2-b35e-37a87d3547ec` ｜
  有無回答：⚠️ **未使用**——同日（2026-12-24）已確認此 notebook chat 汙染（問 NotesOutline 答 RichTextNavigator／Range），
  清除需使用者同意（不可逆）。改走官方頁，待使用者決定是否清除。
- **官方頁**（curl 抓取，全部確認 title 非「HCL Software 404 Page」，除另註明者）：
  - r_domino_RichTextDoclink.html — 「To access a RichTextDoclink object, use the RichTextNavigator methods in conjunction with the type
    RTELEM_TYPE_DOCLINK.」；Usage「Hotspot text representing a doclink can be retrieved by navigating to the doclink, enclosing it in a
    RichTextRange, and retrieving the associated text with TextRun. If the doclink is not a hotspot, no text is present.」；
    成員：DBReplicaID / DisplayComment / DocUnID / HotSpotText (RW)、HotSpotTextStyle (RO)、ServerHint / ViewUnID (RW)、remove、setHotSpotTextStyle。**無 removeLinkage**。
  - r_domino_RichTextDoclink_DocUnID.html — Read-write；getDocUnID():string / setDocUnID(unid:string)；「If the doclink does not target a document, this property is 32 zeros.」
  - r_domino_RichTextDoclink_ViewUnID.html — Read-write；「If the doclink does not target a view, this property is 32 zeros.」
  - r_domino_RichTextDoclink_DBReplicaID.html — Read-write；getDBReplicaID()/setDBReplicaID(replicaid:string)
  - r_domino_RichTextDoclink_ServerHint.html — Read-write；「This property is an empty string if the database is local.」
  - r_domino_RichTextDoclink_DisplayComment.html — Read-write；get/setDisplayComment
  - r_domino_RichTextDoclink_HotSpotText.html — Read-write；「If this property is an empty string, the doclink is not a hotspot doclink.」
    「You can set this property only for a hotspot doclink.」「You cannot set this property to an empty string.」
  - r_domino_RichTextDoclink_HotSpotTextStyle.html — Read-only，回 NotesRichTextStyle；「To set the style, use setHotSpotTextStyle.」
  - r_domino_RichTextDoclink_remove.html — 「Removes the doclink from the rich text item.」
  - r_domino_RichTextDoclink_removeLinkage.html、..._RemoveLinkage.html — **404**（SSJS 無此頁）
  - H_REMOVELINKAGE_METHOD_RTDOCLINK_JAVA.html（Java）— 「Removes the doclink link from the rich text item while keeping hotspot text and formatting.」「This method is new with Release 8.5」
  - r_domino_RichTextRange_TextRun.html — 「This property is meaningless for elements of type RTELEM_TYPE_DOCLINK, …」
  - r_domino_RichTextNavigator_getFirstElement.html / getNextElement.html — 回 NotesBase；「Returns null if there is no element.」；
    文字型別丟例外；getNextElement 無參數「Defaults to the type last specified by a get method.」
  - r_domino_RichTextSection.html — 「Represents a collapsible section in a rich text item.」；用 navigator + RTELEM_TYPE_SECTION；
    成員 BarColor (RO) / IsExpanded (RW) / Title (RW) / TitleStyle (RO) / remove / setBarColor / setTitleStyle
  - r_domino_RichTextSection_remove.html — 「Removes the section and everything in the section.」
  - r_domino_RichTextSection_IsExpanded.html — isExpanded()/setExpanded(flag)；Release 6 備註：只在「Don't auto expand or collapse」（預設）下可靠，
    「Auto-expand section」「Auto-collapse section」下不可靠；情境 Previewed / Opened for reading / Opened for editing / Printed。
  - r_domino_RichTextItem_beginSection.html — 三種多載（title／title,titlestyle／title,titlestyle,barcolor,expand）；expand「false (default) collapses」；
    「You cannot create a section containing existing rich text.」
  - r_domino_RichTextItem_appendDocLink.html — 9 種多載（doc/db/vw × 1/2/3 參數）（本文未展開，指回 Java 篇）
- **矛盾檢查**：
  - 類別頁說 hotspot 文字可用 range + TextRun 取，TextRun 頁說對 DOCLINK 無意義 → 文中照實並列，建議用 getHotSpotText。
  - 連結類型表（文件／view／資料庫）由兩句「32 zeros」推得，文中標為推論；文件連結的 ViewUnID 是否有值官方未說 → 判斷順序先看 DocUnID 規避。
  - removeLinkage：SSJS 文件無、Java 有 → 文中只寫「文件沒列、頁面 404、能否呼叫官方沒寫」，不宣稱可用或不可用。
  - 改寫 DBReplicaID 後連結是否可用：官方只標 Read-write，無遷移範例 → 文中明說「沒示範整套流程，先試幾份」；未實測。
  - `String(...)` 轉換：為避免 Java/JS 字串比較差異的保守寫法，不宣稱 == 一定失敗。

## 獨立審查 (review)

VERDICT：ISSUES（0 BLOCKER）→ 全部修正後 ship

- minor 1：DisplayComment「滑鼠停在連結上時顯示」官方沒寫（只有「Comment text of the doclink.」）→ 改用官方原文。
- minor 2：搬家情境只提 DocUnID，漏了同樣可寫、也可能要改的 ServerHint 與 ViewUnID → 補上。
- nit 3：zh 註解「預設展開」與「expand 預設 false」打架 → 改「建立時就展開」。
- nit 4：「沒有建構子」SSJS 頁沒明寫 → 改為「類別頁指定從 navigator 取」。
- nit 5：IsExpanded 的 Release 6 備註補「官方沒說之後的版本是否仍是這樣」。
- 審查者確認：判斷表有標推論、判斷順序合理；removeLinkage 只陳述文件事實；SSJS 常數寫法與 12/15 一致；beginSection 參數順序正確；
  ZERO 恰 32 個 0；removeLinkage 頁確為 404；zh/en 一致；站內連結皆存在；其餘 21 頁非 404。

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 汙染，改官方頁）
- [x] 交叉驗證無矛盾（官方自身不一致已照實寫）
- [x] 所有 URL 非 404（removeLinkage 的 404 是文中要說的事實，未當 source）
- [x] inline-link diversity（zh/en 各 5 條、5 個不重複 URL、各 20%）
- [x] build 通過（暫放 posts/ 建置 exit 0）
- [x] humanizer-zh-tw（作者依規則自審：無宣傳語、無驚嚇語言）
- [x] 獨立審查（pipeline 第 6 步；VERDICT 見上）

## 標題候選

- [汰除] 並列：`SSJS 的 RichTextDoclink 與 RichTextSection` — 只是類別名，跟 Java 篇重複感重
- [汰除] 問題先行：`資料庫搬家後，舊文件裡的 doclink 怎麼用 SSJS 改？` — 情境好但窄，section 部分沒交代
- [汰除] 概念 hook：`doclink 不是死的：它的目標屬性都能改` — 有點口號
- [選定] 做法先行：`SSJS 盤點 rich text 裡的 doclink：DocUnID 全是 0 就不是連文件，目標屬性都能改寫`
  — 兩個具體事實都有官方出處；section 在 description 裡交代。
  en 鏡像：`Auditing rich text doclinks in SSJS: a DocUnID of all zeros means it doesn't link to a document, and the target properties are writable`

## 異動日誌

- 2026-12-24 建檔 / 研究（NotebookLM 汙染 → 官方 SSJS 頁 22 頁 + Java removeLinkage 頁）/ 雙語稿 / 自審 / 標題 —— 本 session
- 2026-12-24 獨立審查 ISSUES（0 BLOCKER）→ 5 項全修；status staged —— 本 session
