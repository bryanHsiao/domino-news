---
slug: check-stored-formula
title: "公式存在文件裡，執行前怎麼檢查？@CheckFormulaSyntax 過了還不夠"
lang: zh-TW · en
pubDate: 2026-12-24T07:30:00+08:00
tags: ["Formula", "LotusScript"]
status: staged
requester: 使用者（看到 OpenNTF Discord 上 Lars Berntrop-Bos 的分享，問是否值得寫）
author_model: Opus 5.5
review_model: general-purpose (獨立 fact-check subagent)
review_result: "ISSUES→已修：0 BLOCKER、7 minor，nit 擇要處理；函式改版後重測通過"
created: 2026-12-16
updated: 2026-12-16
---

# Research trail — check-stored-formula (2026-12-24)

**Topic**: 公式當設定存在欄位裡時，執行前怎麼驗證：@CheckFormulaSyntax、@Eval、@Do 的差別，以及 Evaluate 不報錯的情況。

## 研究來源

- **起點**：Lars Berntrop-Bos 在 OpenNTF Discord 的貼文（2026-11-26、11-30，使用者提供截圖）與附件 Formula error check example.lss。文章只註明姓名與出處，沒有引用原文或原始碼；檢查函式另外重寫。附件用的是 @Eval 加欄位，他把重點放在「放進欄位」。貼文也提到執行檢查時會得到 LotusScript error，或 v 是空的。
- **NotebookLM**：Formula notebook https://notebook.google.com/notebook/88a36413-60b3-4884-b78d-726de79832d6 ｜ 完整問句："What do the sources say about @CheckFormulaSyntax, @Eval, @Do, @IsError and REM? Give syntax, return values and usage notes, quoting verbatim. Can REM be used as an argument of @Do? Does @Eval return an error for runtime errors? Mark anything absent as Missing Information." ｜ ⚠️ 腳本印出上一題的答案，改由網頁讀取：@Do、@IsError 有原文；@CheckFormulaSyntax、@Eval、REM 沒收錄；REM 能否放進 @Do 為 Missing Information。沒有清除對話紀錄。
- **直接抓取**（curl，14.5.1，全部 200 且 title 正確）：
  - H_CHECKFORMULASYNTAX.html — 回傳清單六元素、"reports compile errors, not run-time errors"、不要用 = "1"、從欄位讀取就沒有引號問題、建議搭配 @Eval
  - H_EVAL.html — "At run-time, compiles and runs each element in a text expression as a formula"
  - H_DO.html — "Any number of expressions"，沒有列出不能放的敘述
  - H_REM.html、H_ISERROR.html
  - H_USING_THE_EVALUATE_STATEMENT.html — 不支援的 @function 清單（含 @Prompt、@DbTitle）
- **實測（2026-12-16，LDAT05 session，Domino 12.0.2FP8 Linux）**：standalone Java session.evaluate；LotusScript 以 DXL 匯入 agent（setCompileLotusScript(true)）再 agent.run()，伺服器 ID 簽章。暫存 NSF 用完即刪，測試 doc 不存檔。測試時欄位名是 rekeningnr，文章改寫成 AccountNo（不影響錯誤位置）。重點輸出：
  - A2 @IsError(@Do(F)) → Java 4005 Formula Error；A3 → "Missing semicolon","1","14","14","3","REM"；A4 沒有 REM → 0
  - B1 @IsError(@Eval({F})) → 0，不必放欄位也能跑（推翻「關鍵是欄位」）；rekeningnr=abc → 1
  - @Do：x := 1; x + 1 → 2；FIELD …; 1 → 1；SELECT @All; 1 → 1；REM（開頭或中間）、DEFAULT、結尾分號 → 4005。放欄位用 @Eval 六種都正常
  - D1 {REM {brace comment}; 1 + 1} → @CheckFormulaSyntax 與 @Eval 都 4005；放欄位 → "1"／2
  - D2 {"C:\\temp"} → 語法 "1"，@Eval 得 C:temp；放欄位 → C:\temp
  - E1 1/0、@TextToNumber("abc")、空字串、REM "x";、@Prompt([Ok];"t";"m") → 全部 "1"
  - E2 三行公式 → "Unknown @Function","3","1","19","15","@NoSuchFunction"（LF 與 CRLF 相同）
  - E4 @IsError(@Eval(欄位=@NoSuchFunction(1))) → 1；Java 直接 @Eval(欄位) → 4077
  - F1/F2 FIELD、@SetField 在 @IsError(@Eval()) 後都改到記憶體中的 doc；@CheckFormulaSyntax 不會
  - J1 (...) = "1" → 1；J2 (...)[1] = "1" → 0
  - LotusScript：常數公式 Evaluate("@NoSuchFunction(1)", d) 編譯失敗 "Error in EVALUATE macro"；變數 → Err 221；1/0 不丟錯，CStr(v(0)) → Err 6 Overflow
  - CheckFormula 最終版逐字匯入、無警告。N1/N2：000 → 空字串；abc → "Syntax is fine, …"；@NoSuchFunction(1) → "Unknown @Function, line 1, column 1: @NoSuchFunction"；空字串 → "Formula is empty"。H 輪（少了 IsEmpty 檢查的前一版）：REM {brace comment}、FIELD tmpC、DEFAULT、REM "x";、@DbTitle → 通過；sample 沒有多出 zzFormula／tmpC
  - Evaluate 不報錯：T02（全新 process，2/2）`after: IsEmpty=True [RAISED 221] after: IsEmpty=True`。T01–T13、L、M 多種排法結果不一，找不到規則。N4 不報錯後取 v(0) → Err 184，文字是 Invalid formula (…)。T09 丟錯時 v 保留舊值
  - **最終版重測（第四輪，syntax／trial 兩個變數，逐字匯入、無警告，各跑 2 次）**：Q1 F/000、Q5 REM {brace comment}、Q6 FIELD tmpC、Q7 REM "x";、Q8 @DbTitle → 空字串；Q2 F/abc → "Syntax is fine, …"；Q3 → "Unknown @Function, line 1, column 1: @NoSuchFunction"；Q4 → "Formula is empty"。sample 都沒有多出欄位。Q9 x := @TextToNumber("abc"); 1、Q10 沒走到的 @If 分支、Q11 @Return(錯誤值) → 都是空字串（查不到，已寫進限制）。Q12 work 與 sample 的 @DocumentUniqueID 不同
  - R1 不報錯時 v 會變成 Empty（舊值被蓋掉）；R2 丟 221 時 v 保留舊值（印出確認）
- **用戶端實測（2026-12-16，使用者本人，Notes 12.0.2FP5 64-bit，修訂版 20241010.1123-FP5，動作功能表執行，截圖）**：
  - T02 → `[RAISED 221] after: IsEmpty=True [RAISED 221] after: IsEmpty=True`（沒有重現）
  - N5 → `Trapped 1000: User-defined error`、`Trapped 221: Operation failed`（沒有重現；Error$ 與伺服器的 Invalid formula (…) 不同）
  - → 使用者決定以用戶端結果為準：該節改寫成 Evaluate 出錯時的一般行為，伺服器的例外只留一句，重現程式碼拿掉
- **矛盾檢查**：
  - 測試方兩度提出觸發規則（Err 殘留；先攔過其他錯誤、只影響一次），都被後續對照推翻 → 文章不寫規則，只說在外部 Java 啟動 agent 時遇過
  - 作者原先推論「敘述都不能放進 @Do」也不成立（:=、FIELD、SELECT 可以）→ 以實測表格呈現
  - 官方把 @DbTitle 列為 Evaluate 不支援，實測可取得標題 → 文章寫明兩者不同
- **未查證**：HCL 對 Lars 回報的答覆；排程／web agent、其他版本、SSJS

## 獨立審查 (review)

- reviewer 模型：general-purpose（獨立 fact-check subagent，重抓 6 個官方頁並逐筆比對原始輸出與 .lss）
- VERDICT：ISSUES（已修）
- 抓到的問題：
  - minor：伺服器的例外沒寫排程／web agent 未測 → 補回範圍說明，重點摘要改「通常」
  - minor：用戶端「每次」其實是三次呼叫 → 寫明次數
  - minor：「不報錯的情況」出現在說明之前 → 改寫並指向下一節，並提醒呼叫端要有錯誤處理
  - minor：函式重複使用 v → 改成 syntax／trial 兩個變數並重測
  - minor：部分結果來自前一版函式 → 用最終版全部重測
  - minor：函式抓不到中間錯誤、沒走到的分支、@Return → 實測後寫進限制
  - minor：@DbTitle 其實有回傳正確標題 → 補上
  - nit：測試方式說明、跳脫字元、REM 連結、中文用字 → 皆已改

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完
- [x] 交叉驗證無矛盾（差異已記錄）
- [x] 所有 URL 非 404
- [x] inline-link diversity
- [x] build 通過
- [x] humanizer-zh-tw（作者依規則自審，未評分）
- [x] 獨立審查

## 標題候選

- [汰除] 概念：`@CheckFormulaSyntax 與 @Eval：檢查動態公式的兩道關卡` — 沒看過這兩個函式的人不知道跟自己有什麼關係
- [汰除] 症狀：`公式裡加了一行 REM，@Do 就壞掉` — 好記，但只涵蓋文章的一小段
- [選定] 問題先行：`公式存在文件裡，執行前怎麼檢查？@CheckFormulaSyntax 過了還不夠` — 說出情境，也好搜，沒有過度承諾

## 異動日誌

- 2026-12-16 建檔、研究、雙語草稿（Opus 5.5）；R12 實測三輪（LDAT05 session）
- 2026-12-16 使用者在 Notes 用戶端實測，決定以用戶端結果為準；獨立審查 ISSUES → 已修；函式最終版重測；標題自決；進 _pending
