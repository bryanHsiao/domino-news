---
title: "XPages 批次改欄位:stampAll 直接寫進 storage、不用 save(),但記憶體裡的文件看不到"
description: "XPages 要把符合某 key 的五千份文件 Status 全設成 archived。用迴圈逐一 getDocument / replaceItemValue / save 又慢又重。ViewEntryCollection.stampAll 一次呼叫就搞定——但要看清楚小字:值是直接寫進 storage,所以你不用 save();可是它不碰你記憶體裡的 NotesDocument 物件(要重抓才看得到),而且你自己改過還沒存的文件,呼叫前要先存。這篇講怎麼拿 collection、stampAll 的三個眉角、FTSearch 原地窄化(依相關性排序、不是 view 順序)、intersect / merge / subtract 集合運算,以及 updateAll 在 SSJS 根本沒用。"
pubDate: 2026-12-05T07:30:00+08:00
lang: zh-TW
slug: ssjs-viewentrycollection
tags:
  - "XPages"
  - "SSJS"
sources:
  - title: "NotesViewEntryCollection (JavaScript)(view 順序的 document entry;FTSearch 會改集合內容)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection.html"
  - title: "stampAll (NotesViewEntryCollection - JavaScript)(立即寫進 storage、不用 save)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection_stampAll.html"
  - title: "FTSearch (NotesViewEntryCollection - JavaScript)(原地窄化集合、依相關性)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection_FTSearch.html"
relatedJava: []
relatedSsjs: []
coversClass: "ViewEntryCollection"
apiLang: "ssjs"
cover: "/covers/ssjs-viewentrycollection.webp"
coverStyle: "risograph"
---

你要把符合某個 key 的每一份文件 `Status` 設成 `"archived"` —— 五千份。直覺的迴圈(`getNextDocument` → `replaceItemValue` → `save` → 重複)能跑,但它是一份一份地開、改寫、存五千次。[`NotesViewEntryCollection`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection.html) 有一行搞定的答案:`stampAll`。

但 `stampAll` 有會咬人的小字,而且是那種事後讓你困惑「我明明設了、怎麼還是舊值」的。值是**直接寫進 storage** —— 所以你不用 `save()` —— 可是這方法「does not modify existing NotesDocument objects」,你手上記憶體裡的東西還是舊值。這篇講怎麼拿 collection、`stampAll` 的三個眉角、用 `FTSearch` 窄化、集合運算,還有一個看起來有用、但在 SSJS 其實沒用的方法。

---

## 拿一個 collection

`ViewEntryCollection` 是「a collection of view entries of type document sorted in view order.」。範圍先講清楚:「It does not include entries of type category and total.」—— 分類列和合計列不在裡面;那些要用 `ViewNavigator`。

你從 view 拿一個 —— `view.getAllEntries()`、`view.getAllEntriesByKey(key)`、`getAllReadEntries()` / `getAllUnreadEntries()`,或用 `createViewEntryCollection()` 拿一個空的。因為這些 entry 是 `NotesViewEntry` 物件,它們保有欄位值和 view 排序 —— 這正是它跟單純的 `NotesDocumentCollection` 的差別。

## stampAll:一次呼叫寫進 storage,三件要知道

[`stampAll(itemName, value)`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection_stampAll.html)「Replaces the value of a specified item in the documents of all the entries in a view entry collection.」。一次呼叫,把一個 item 設到整個 collection:

```javascript
var vc:NotesViewEntryCollection = view.getAllEntriesByKey("pending", true);
vc.stampAll("Status", "archived");   // 每一份符合的文件,一次呼叫
```

官方講明的三件事:

1. **不用 `save()`。**「The item values are immediately written to the documents in storage.」以及「You do not have to use the save method of NotesDocument after this method.」。呼叫回來時,值已經在磁碟上了。
2. **你記憶體裡的文件會變舊。**「This method does not modify existing NotesDocument objects. Documents must be retrieved again to see the changes.」。如果你有一份 `NotesDocument` 開著、`stampAll` 又動到同一份,你記憶體那份還是讀到舊值 —— 重抓它。
3. **先存你自己的改動。**「any documents modified by your program must be saved before calling this method.」。你在記憶體改了還沒存的,可能會輸給這個直接寫 storage 的動作,所以 stamp 之前先 commit。

還有一個方便處:「If the item does not exist, it is created.」—— 所以 `stampAll` 能設也能加。這是這個類別存在的理由;其餘的批次操作都繞著它轉。

## 窄化與合併 collection

拿到 collection 後,你可以原地重塑它 —— 以下全部回 `void`、就地改 collection 本身:

- [`FTSearch(query[, maxdocs])`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_ViewEntryCollection_FTSearch.html) 把 collection 窄化到全文命中的那些。有兩點跟 view 的 `FTSearch` 不同:結果是「sorted by relevance with highest relevance first」——**不是** view 順序 —— 而且「The current pointer is reset to the first document.」。`maxdocs` 給 0 回全部;而且跟別處一樣,「If the database is not full-text indexed, this method works, but less efficiently」(不強制要索引)。
- `intersect` / `merge` / `subtract` 是集合運算。各吃一個 noteid(string 或 int)或一個 Notes 物件(`NotesDocument`、`NotesDocumentCollection`、`NotesViewEntry`、`NotesViewEntryCollection`),而且對方「must be in the same database.」。`merge` 加入「documents not already in the collection」(聯集)、`subtract` 移除指定的、`intersect` 只留「also contained in the parameter」的 entry。這個以 entry 為本的類別有個但書:「View entries must point to documents.」。

所以你可以 `getAllEntriesByKey`、再 `FTSearch` 進一步窄化、再 `stampAll` 剩下的那些 —— 一次精準的批次編輯,自己完全不用開任何一份文件。

## 批次動作 —— 以及一個在 SSJS 沒有用途的

其他整批動作:

- `removeAll(force)`「Permanently removes the documents associated with the entries in a view entry collection from a database.」—— `force` 為 true 會「even if another user modifies the document after it is retrieved」也刪。永久刪除,當成任何 hard delete 一樣小心對待。
- `putAllInFolder(folderName[, createOnFail])` 把每份文件加進某資料夾;`createOnFail` 預設 true(資料夾不存在就建),而且文件已在該資料夾時「does nothing for that document」。
- `markAllRead()` / `markAllRead(username)` —— 但「If the database does not track unread marks, all documents are considered read, and this method has no effect.」。
- `updateAll()` —— **在 XPages 跳過它。** 官方寫得很明:「As of Release 8.5.3, this method is not useful because JavaScript does not run in the context of an agent.」。它本來是標記 collection 被 agent 處理過;從 SSJS 呼叫沒有用。

## 迭代,以及 AutoUpdate 這道防呆

真的需要走過 entry 而不是整批處理時:`getFirstEntry()` 空集合回 null,`getNextEntry()` / `getNextEntry(entry)` 回「The entry following the current or specified entry. If there is no next entry, returns null.」。(官方範例每走一個就 recycle 它。)別拿 `getNthEntry(n)` 來迭代 —— 它雖是 1-based,但「Using this method to iterate through a loop is strongly discouraged for performance reasons.」,而且「View collections are renumbered when deletions occur.」。

AutoUpdate 這道防呆在父 view 上、不在 collection 上:class 頁說「Avoid automatically updating the parent view by explicitly setting IsAutoUpdate to false.」。如果你批次處理時 view 自動更新,entry 可能在你腳下失效(`Entry not found in index`)—— 建 collection 前先 `view.setAutoUpdate(false)`。

## 同類別在其他語言

同一個 `NotesViewEntryCollection`:

- **LotusScript**:`NotesViewEntryCollection`,一樣的 `StampAll`、`FTSearch`、`Intersect` / `Merge` / `Subtract`、`RemoveAll`。`StampAll` 一樣是「立即寫進 storage、不用 Save」。
- **Java**:`ViewEntryCollection`,一樣的 API —— 完整版在 [Java ViewEntryCollection 那篇](/domino-news/posts/java-viewentrycollection/),也講了 entry 的 recycle。
- **SSJS 專屬的**不是 API(方法共用),而是場景:XPages 裡你用 [`getAllEntriesByKey`](/domino-news/posts/ssjs-view/) 建 collection、stamp 或折疊它,再搭 [`ViewEntry`](/domino-news/posts/ssjs-viewentry/) 讀欄位。記得 `stampAll` 直接寫 storage(重抓才看得到、先存自己的改動)、`FTSearch` 會依相關性重排、`updateAll` 在這裡沒用。
