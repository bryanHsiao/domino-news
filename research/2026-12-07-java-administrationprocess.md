---
slug: java-administrationprocess
title: "Java 的 AdministrationProcess:deleteUser 回來時使用者還沒被刪——它只是排了一筆請求"
lang: zh-TW · en
pubDate: 2026-12-07T07:30:00+08:00
tags: ["Java"]
status: staged
requester: 使用者（排 12/1-12/7 Java/SSJS 續寫）
author_model: Opus 4.8
review_model: general-purpose (獨立 fact-check subagent)
review_result: "ISSUES→已修;7 頁全 200(_ADMINP_JAVA 後綴)。修 2 minor(回傳 CA 空字串子句改歸 move/rename 頁、deleteUser 只回前半;renameNotesUser 引用標點移出引號)+ 1 nit(「same shape」軟化)。admin4.nsf/asynchronous 非官方引述、處理誠實確認。"
created: 2026-12-01
updated: 2026-12-01
---

# Research trail — java-administrationprocess (2026-12-07)

**Topic**: `lotus.domino.AdministrationProcess`（Java,發 adminp 管理請求）。招牌坑:
方法**不執行動作**、只「Enters a request in the Administration Requests database」、回傳
是 **request 的 note ID**(非結果);moveUserInHierarchy 兩段式(Complete 吃 Request 回的
note ID)證明之。插旗 `coversClass: AdministrationProcess` ＋ `apiLang: java`。排程 #7
（12/7,收尾,接 11/30 java-registration 的管理自動化)。

## 為什麼是這題

- map 缺口:AdministrationProcess 在 Java gap 清單、無對應文。
- Java 側實用:後端批次入職/離職/directory 維護的正解;與 Registration 成對。

## 研究來源

- **NotebookLM**：未用,走官方 Java reference（web-fetch agent)。
- **WebFetch（web-fetch agent;AdminP 成員頁要 `_ADMINP_JAVA` 後綴,原 `_METHOD_JAVA` 全 404）**:
  - `H_NOTESADMINISTRATIONPROCESS_CLASS_JAVA.html` →「Represents the administration process.」;
    session.createAdministrationProcess 取得;**每個方法摘要都是「Enters a request in the
    Administration Requests database to ...」**;「All AdministrationProcess methods require
    unrestricted server access.」。
  - 方法回傳(rename/delete/move 皆同):**「The note ID of an entry created in the Administration
    Requests database, or an empty string if the certificate authority processes the request.」**。
  - `H_DELETEUSER_METHOD_ADMINP_JAVA.html` → deleteUser(username, immediate, mailfileaction,
    denygroup);MAILFILE_DELETE_ALL/HOME/NONE;immediate「delete all references...before issuing
    an administration process request」;**無 ownership 參數**(轉交 mail 是 delegateMailFile)。
  - `H_MOVEUSERINHIERARCHYREQUEST/COMPLETE_METHOD_ADMINP_JAVA.html` → phase 1 / phase 2;Complete
    參數「The note ID of the previous request...」;「Do not duplicate the targetcertifier...」。
  - renameNotesUser(username,lastname,firstname,middleinitial,orgunit)「An empty string means just
    that. An asterisk (*) means no change.」「You must specify at least one of these parameters.」。
  - `H_CERTIFIERFILE_PROPERTY_ADMINP_JAVA.html` →「The file specification of the certifier ID
    file.」「applies when IsUseCertificateAuthority is false and a certifier is required.」;rename/move
    Usage「The AdministrationProcess properties must specify a certifier.」。
- **矛盾/假設修正**:(1) 官方寫「Administration Requests database」但**無 "admin4.nsf"/"asynchronous"/
    "AdminP task" 字樣** → admin4.nsf 與 AdminP 非同步當**背景脈絡**陳述、不當官方引述;(2) 回傳非
    UNID 而是 note ID、CA 處理時回空字串;(3) createAdministrationProcess 專屬頁 404 → 引 class 頁
    「call createAdministrationProcess in Session」;(4) deleteUser **無** ownership 參數(是
    delegateMailFile);(5) createReplica 要用 ADMINP 版、別引到 Database.createReplica;(6) 官方
    Examples 全 "Not available." → 範例為自構(標準流程)。

## 獨立審查 (review)

2026-12-01 補跑管線第 6 步:獨立 fact-check subagent(general-purpose,重抓官方頁逐條核對)。

VERDICT：ISSUES(已修)

7 個官方頁(_ADMINP_JAVA 後綴)全 HTTP 200。核心論點全站得住:每個方法「Enters a request...」、回傳 note ID、兩段式 move、certifier 先設、unrestricted access 皆逐字確認。抓到 2 minor + 1 nit,皆已修:
- minor:回傳值那句「...or an empty string if the certificate authority processes the request」在 move/rename 頁逐字正確,但 deleteUser 頁回傳只有前半句(不認證,無 CA 空字串情境)→ 把完整 CA 子句改歸會認證的 move/rename 方法,並註明 deleteUser 只回前半。
- minor:renameNotesUser 引的「You must specify at least one of these parameters」官方是冒號接參數清單、非句號 → 標點移出引號,引用收在自然邊界。
- nit:「they're all the same shape / 形狀全都一樣」對 class 頁略為一般化(delegateMailFile 措辭不同)→ 軟化為「大同小異 / mostly the same shape」。
關鍵歸屬檢查:`admin4.nsf` / `asynchronous` 確認不在官方頁、文章也沒用引號冒充官方,處理誠實。

## 查證 checklist

- [x] map 缺口（AdministrationProcess 無 Java 旗）、不重疊
- [x] 官方逐字（web-fetch agent;_ADMINP_JAVA 後綴已校正)
- [x] 佇列模型(enters a request)、回傳 note ID 非結果、兩段式 move、certifier 先設、unrestricted access
- [x] 矛盾檢查:admin4.nsf/asynchronous 當脈絡不當引述、ownership 非 deleteUser 參數、createReplica 類別
- [x] coversClass: AdministrationProcess + apiLang java（map-lang-report）
- [x] inline-link diversity
- [x] astro sync schema

## 標題候選

- [汰除] 純功能：`Java 的 AdministrationProcess:管理自動化` — 目錄。
- [汰除] 概念：`Java 的 AdministrationProcess:方法只是排請求、回 note ID` — 對,但不夠痛。
- [選定] 招牌坑：`Java 的 AdministrationProcess:deleteUser 回來時使用者還沒被刪——它只是排了一筆請求`
  — 用最具體的誤解場景點題(回來了卻沒做),好搜(deleteUser),不過度承諾。
  en 鏡像：`AdministrationProcess in Java: When deleteUser Returns, the User Isn't Deleted Yet — It Just Queued a Request`

## 異動日誌

- 2026-12-01 建檔 / web-fetch agent 研究官方 Java reference（_ADMINP 後綴校正、admin4.nsf 脈絡界定）/ 寫雙語草稿 / 進 _pending
- 2026-12-01 補跑獨立 fact-check(general-purpose subagent,重抓 7 官方頁)→ ISSUES,2 minor(deleteUser 回傳句過度一般化、renameNotesUser 標點)+ 1 nit 已修
