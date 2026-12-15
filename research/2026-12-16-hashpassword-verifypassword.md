---
slug: hashpassword-verifypassword
title: "@HashPassword 每次算出來都不同：正確的比對方式，和一個會存成明文的陷阱"
lang: zh-TW · en
pubDate: 2026-12-16T07:30:00+08:00
tags: ["Formula", "LotusScript", "Security"]
status: staged
requester: 使用者（要求與 OpenNTF 遊戲文同日發布並互相連結）
author_model: Opus 5.5
review_model: general-purpose (獨立 fact-check subagent)
review_result: "ISSUES→已修：0 BLOCKER、6 minor、4 nit，全數處理"
created: 2026-12-15
updated: 2026-12-15
---

# Research trail — hashpassword-verifypassword (2026-12-16)

**Topic**: HashPassword／VerifyPassword 在公式、LotusScript、Java、SSJS 的用法，加上 R12 實測的邊界行為。

## 研究來源

- **NotebookLM**：
  - Formula notebook（88a36413）｜ 完整問句見 openntf-25th-anniversary-game 的 sidecar ｜ ⚠️ 只有一行摘要，其餘 Missing Information
  - LotusScript notebook（bb543ae4）與 Java notebook（99039350）｜ 完整問句："Explain the HashPassword and VerifyPassword methods of the session class: purpose, exact syntax, parameters (and their order), return values, version introduced, usage notes about fields of type Password, and code examples. Do the sources say which hash algorithm is used, whether the result is salted, whether hashing the same string twice gives the same value, or whether hashes are interchangeable with the @HashPassword / @Password formula functions? Quote verbatim and mark anything absent as Missing Information." ｜ ⚠️ 聊天紀錄汙染，兩本都答成別的題目（陣列移除、rich text）→ 改抓官方頁。沒有清除聊天紀錄（需使用者同意）
- **直接抓取**（curl，200 且 title 非 404 頁）：
  - H_HASHPASSWORD.html、H_VERIFYPASSWORD.html、H_PASSWORD.html — 公式三函式；"Strings that begin with an open parenthesis "(" are not encoded." 只出現在 @Password 頁
  - H_HASHPASSWORD_METHOD_SESSION.html、H_VERIFYPASSWORD_METHOD_SESSION.html、H_EXAMPLES_HASHPASSWORD_METHOD_SESSION.html — LotusScript 語法、"is not secure"、Querysave 清明文欄位的範例
  - H_HASHPASSWORD_METHOD_SESSION_JAVA.html、H_VERIFYPASSWORD_METHOD_SESSION_JAVA.html — Java，R6.5
  - https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_hashPassword.html 與 r_domino_Session_verifyPassword.html — SSJS
  - https://help.hcl-software.com/domino/14.5.1/admin/secu_using_more_secure_password_format.html、https://help.hcl-software.com/domino/14.0.0/admin/wn_sha256internetpassword.html — Person document 的 SHA-256 升級（14.0 起）
  - https://www.ytria.com/blog/deep-dive-domino-security-part-1-understanding-ibm-domino-password-hashes — 第三方，格式長度／(G 開頭／加鹽
- **實測（2026-12-15，LDAT05，Domino 12.0.2FP8 Linux）**：由 LDAT05 session 執行。standalone Java（NotesThread + NotesFactory.createSession），公式走 session.evaluate，只用測試字串，沒有動現有 NSF。原始輸出：
  - 同字串兩次：@HashPassword `(G870WLaIlPEnIoVbgBE6)`／`(GNjbXa33peLkwdE+quzo)`；Java `(GGT7RKUmuyz7CxZqk+Jd)`／`(GYVGwENYPaEq7Y7KuP6y)`；@Password 兩次皆 `(5BEA8AE972F7A2CE25EF38672BD50196)`
  - 交叉驗證：@HashPassword、Java、@Password 三種雜湊 × @VerifyPassword、Java verifyPassword，全部 True
  - 大小寫不同 False；"abc " 對 hash("abc") False；16／32／64／128／256 字元只差最後一字皆 False
  - 空字串：Java hash 與 verify 皆丟 `You must supply a String`；@HashPassword("") 回 `(GcOQCOQCZ2yFNKkfHxaF)`，@VerifyPassword 回 False；@Password("") 回空字串
  - 左括號：`(abc)`、`(abc`、`(`、`(my secret phrase` 原樣返回且 verify 皆 False；` (abc)`、`abc)` 正常雜湊且 verify True（Java 與公式一致）；@Password("(abc)") 也原樣返回 `(abc)`
  - 對雜湊值再 hash（Java）：值不變，原明文仍 verify True
  - 「測試密碼」verify True；@HashPassword("a":"b") 回兩個值
  - **LotusScript 補測（2026-12-16，同環境）**：DXL 匯入 agent（DxlImporter.setCompileLotusScript(true)），SaveToken／CheckToken 逐字匯入、無警告。SaveToken("abc")=True，CheckToken("abc")=True、("abd")=False；SaveToken("")、SaveToken("(abc)")=False 且沒有 TokenHash；沒有 TokenHash 時 CheckToken=False；HashPassword("(abc)")=`(abc)`；HashPassword("")、VerifyPassword("","") → Err 4532 `You must supply a String`。前一天誤記「環境無法編譯 LotusScript」，已更正。
  - **沒測**：SSJS（需建 XPage），文章已註明
- **矛盾檢查**：
  - HCL 頁沒寫加鹽；Ytria 寫了，且實測格式與「每次不同」相符 → 加鹽的說法歸因給 Ytria
  - 測試方推論的底層 API 名稱與 MD5 家族無出處 → 不寫進文章

## 獨立審查 (review)

- reviewer 模型：general-purpose（獨立 fact-check subagent，重抓所有來源並逐筆比對實測輸出）
- VERDICT：ISSUES（已修）
- 抓到的問題：
  - minor：「用 = 永遠不會成立」不精確 → 改寫，並補上「拿到雜湊值的人貼進去反而成立」（由實測推得，沒有直接測 =）
  - minor：Trim 建議沒講順序 → 補上先 Trim、再檢查、最後雜湊
  - minor：SHA-256 缺少條件與 14.0 出處 → 補條件、加 14.0.0 頁到 sources
  - minor：@Password("(abc)") 在紀錄裡沒有輸出 → 第一輪有測，補進本檔
  - minor：遊戲文的左括號警告沒限定範圍、LotusScript 沒實測的說明太晚出現 → 皆已補
  - nit：四項用字與推論語氣 → 皆已改

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 缺資料／汙染，改抓官方頁）
- [x] 交叉驗證無矛盾
- [x] 所有 URL 非 404
- [x] inline-link diversity
- [x] build 通過（暫放 posts/ 驗證後移回）
- [x] humanizer-zh-tw（作者依規則自審，未評分）
- [x] 獨立審查

## 標題候選

- [汰除] 概念：`Domino 的密碼雜湊：HashPassword 與 VerifyPassword` — 正確但平淡，看不出讀了有什麼收穫
- [汰除] 好處先行：`四種語言都能用的 Domino 內建雜湊函式` — 沒點出最容易寫錯的地方
- [選定] 問題先行：`@HashPassword 每次算出來都不同：正確的比對方式，和一個會存成明文的陷阱` — 兩個重點都有實測支撐

## 異動日誌

- 2026-12-15 建檔、研究、雙語草稿（Opus 5.5）；R12 實測兩輪（LDAT05 session）
- 2026-12-15 獨立審查 ISSUES → 全數修正；標題自決；進 _pending
