---
title: "公式存在文件裡，執行前怎麼檢查？@CheckFormulaSyntax 過了還不夠"
description: "把公式當設定存在文件裡，執行前想先確認它沒寫錯。@CheckFormulaSyntax 只查語法，再用 @Do 試跑又會被一行 REM 弄壞。這篇用 Domino 12.0.2 FP8 的實測，說明為什麼要改用 @Eval、公式為什麼要放欄位，並附上一個可以直接用的 LotusScript 檢查函式。"
pubDate: 2026-12-24T07:30:00+08:00
lang: zh-TW
slug: check-stored-formula
tags:
  - "Formula"
  - "LotusScript"
sources:
  - title: "@CheckFormulaSyntax (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CHECKFORMULASYNTAX.html"
  - title: "@Eval (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EVAL.html"
  - title: "@Do (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DO.html"
  - title: "REM (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REM.html"
  - title: "@IsError (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISERROR.html"
  - title: "Using the Evaluate statement — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_USING_THE_EVALUATE_STATEMENT.html"
relatedJava: ["Session"]
relatedSsjs: ["session"]
cover: "/covers/check-stored-formula.webp"
coverStyle: "pixel-art"
---

有些系統會把公式當成設定，存在文件的欄位裡：計算規則、收件人條件、編號格式。管理者改一改欄位就生效，不用動設計。

麻煩在於公式可能寫錯。你希望在存檔或執行之前先檢查一次，而不是等排程半夜跑壞。

Lars Berntrop-Bos 在 OpenNTF 的 Discord 分享過他碰到的狀況：一段帶有 `REM` 註解的公式，語法檢查會過，實際試跑卻失敗。我們在 Domino 12.0.2 FP8 上重現了這個問題，順著查下去，發現要注意的不只 `REM`。

---

## 重點摘要

- [`@CheckFormulaSyntax`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CHECKFORMULASYNTAX.html) **只查語法**。空字串、只有一行註解、`1/0`，它都說沒問題。
- 想試跑一段公式，用 **`@Eval`**，不要用 `@Do`。`@Do` 遇到 `REM`、`DEFAULT` 或結尾多一個分號就會失敗。
- 把公式**放進欄位**再檢查，不要自己用 `{}` 包起來，否則 `}` 和反斜線會出事。
- 試跑是**真的執行**。`FIELD` 和 `@SetField` 會改到文件，所以要在複製出來的文件上跑。
- `Evaluate` 碰到錯的公式，通常會丟出錯誤 221，但訊息可能只有 `Operation failed`。想知道錯在哪一行，要靠 `@CheckFormulaSyntax`。

## 第一關：檢查語法

`@CheckFormulaSyntax` 收一段文字。沒問題就回傳 `"1"`，有問題則回傳六個元素的清單。拿這段公式來試，第三行的函式不存在：

```text
a1 := 1;
b1 := 2;
@NoSuchFunction(1)
```

| 元素 | 意義 | 實測結果 |
|---|---|---|
| 1 | 錯誤訊息 | `Unknown @Function` |
| 2 | 行號 | `3` |
| 3 | 該行第幾個字元 | `1` |
| 4 | 從整段開頭算起第幾個字元 | `19` |
| 5 | 出錯文字的長度 | `15` |
| 6 | 出錯的文字 | `@NoSuchFunction` |

有了行號和出錯的文字，就能給管理者一句看得懂的訊息。

### 不要寫成 `= "1"`

官方說明特別提醒這一點。公式語言拿清單跟單一值比較時，只要有一個元素符合就成立，而錯誤剛好在第 1 行時，清單裡也有一個 `"1"`。實測：

| 寫法 | 結果 |
|---|---|
| `@CheckFormulaSyntax({@NoSuchFunction(1)}) = "1"` | 1（誤判成沒有錯） |
| `@CheckFormulaSyntax({@NoSuchFunction(1)})[1] = "1"` | 0（正確） |

在 LotusScript 裡比對回傳陣列的第一個元素，就沒有這個問題。

### 它查不到的東西

官方寫得很清楚：「This @function reports compile errors, not run-time errors.」下面這些公式，實測全部回傳 `"1"`：

- 空字串
- 只有一句 `REM "x";`
- `1/0`
- `@TextToNumber("abc")`
- `@Prompt([Ok];"t";"m")`，它在 [`Evaluate` 裡不能用](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_USING_THE_EVALUATE_STATEMENT.html)，但語法是對的

所以還需要第二關：真的跑跑看。

## 第二關：試跑，用 @Eval 不用 @Do

直覺的寫法，是把公式接進 `@IsError(@Do(...))` 再丟給 `Evaluate`。大部分公式都能過，直到有人在公式裡用 [`REM`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REM.html) 寫了註解：

```text
REM "with comment";
@TextToNumber(@Right(AccountNo; 10))
```

接進去之後，實際執行的公式是這樣：

```text
@IsError(@Do(REM "with comment";
@TextToNumber(@Right(AccountNo; 10))))
```

一跑就出錯。把這整段再交給 `@CheckFormulaSyntax`，它會指出原因：`Missing semicolon`，第 1 行第 14 個字元，出錯的文字是 `REM`。`@IsError(@Do(` 剛好 13 個字元，所以問題就出在 `REM` 放到了 `@Do` 的括號裡。

[`@Do` 的說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DO.html)只寫可以放任意多個運算式（expressions），沒有說哪些不行。我們試了幾種：

| 公式 | 放進 `@Do(...)` | 用 `@Eval` 跑 |
|---|---|---|
| `x := 1; x + 1` | 可以 | 可以 |
| `FIELD a := "changed"; 1` | 可以 | 可以 |
| `SELECT @All; 1` | 可以 | 可以 |
| `REM "x"; ...` | **出錯** | 可以 |
| `DEFAULT b := "d"; b` | **出錯** | 可以 |
| `1 + 1;`（結尾有分號） | **出錯** | 可以 |

`REM` 放在中間也一樣會出錯，例如 `@Do(1; REM "x"; 2)`。

[`@Eval`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EVAL.html) 沒有這個問題，因為它收的是一段文字，執行時才把整段當成公式編譯。公式怎麼寫，就怎麼跑，不會被外面的括號影響。`@CheckFormulaSyntax` 的說明也建議這樣搭配：交給 `@Eval` 之前，先用它查語法。

`@IsError(@Eval(...))` 連語法錯誤也會接住，一樣回傳 1。但它只告訴你「有錯」，不說錯在哪，所以還是要先過第一關，才有行號可以給使用者看。

## 公式放欄位，不要自己包大括號

要把一段公式交給這兩個函式，常見寫法是在 LotusScript 裡用 `{` 和 `}` 包起來接字串。遇到下面兩種公式就會出事：

| 公式原文 | 用 `{}` 包起來 | 放進欄位 |
|---|---|---|
| `REM {brace comment}; 1 + 1` | 直接出錯，註解裡的 `}` 提早結束了字串 | 正常，結果 2 |
| `"C:\\temp"` | 語法檢查**會過**，但 `@Eval` 的結果是 `C:temp` | 正常，結果 `C:\temp` |

第二種比較難發現。反斜線在 `{}` 裡是跳脫字元，公式送到 `@Eval` 之前就先少了一層。檢查說沒事，跑出來的值卻不對。

自己補跳脫字元也行，但很容易漏。放進欄位就沒有這一層，官方說明也提到，公式如果是從欄位讀出來的，就不必處理引號。

## 試跑會真的改到文件

[`@Eval` 會編譯並執行](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EVAL.html)你給的公式，外面包一層 `@IsError` 不會讓它變成模擬。我們在記憶體裡的文件上試：

| 公式 | 跑 `@CheckFormulaSyntax` 之後 | 跑 `@IsError(@Eval(...))` 之後 |
|---|---|---|
| `FIELD tmpC := "changed"; 1` | 沒有 `tmpC` | 多了 `tmpC`，值是 `changed` |
| `@SetField("tmpD"; "changed")`，`tmpD` 原本是空字串 | 還是空字串 | 變成 `changed` |

之後如果有程式存了這份文件，改動就會留下來。比較安全的做法，是先複製一份，在副本上試跑，跑完不存檔。

副本只保護得了這份文件。公式裡如果有寄信，或寫到其他文件的動作，試跑時還是可能發生，這類公式不適合自動試跑。

## 可以直接用的檢查函式

把上面幾點放在一起。`formulaText` 是要檢查的公式，`sample` 是拿來試跑的文件；沒問題就回傳空字串，有問題則回傳說明：

```lotusscript
Function CheckFormula(formulaText As String, sample As NotesDocument) As String
    Dim work As NotesDocument
    Dim syntax As Variant
    Dim trial As Variant

    CheckFormula = ""
    If Trim$(formulaText) = "" Then
        CheckFormula = "Formula is empty"
        Exit Function
    End If

    Set work = sample.ParentDatabase.CreateDocument
    Call sample.CopyAllItems(work, True)
    Call work.ReplaceItemValue("zzFormula", formulaText)

    syntax = Evaluate("@CheckFormulaSyntax(zzFormula)", work)
    If IsEmpty(syntax) Then
        CheckFormula = "The syntax check returned nothing"
        Exit Function
    End If
    If syntax(0) <> "1" Then
        CheckFormula = syntax(0) & ", line " & syntax(1) & ", column " & syntax(2) & ": " & syntax(5)
        Exit Function
    End If

    trial = Evaluate("@IsError(@Eval(zzFormula))", work)
    If IsEmpty(trial) Then
        CheckFormula = "The test run returned nothing"
        Exit Function
    End If
    If trial(0) = 1 Then CheckFormula = "Syntax is fine, but the formula returns an error for this document"
End Function
```

在 LotusScript 裡這樣呼叫：

```lotusscript
msg = CheckFormula(config.GetItemValue("Rule")(0), sampleDoc)
If msg <> "" Then Print "Rule not accepted: " & msg
```

函式本身已經在 12.0.2 FP8 上編譯並執行過，結果如下：

| 公式 | 回傳 |
|---|---|
| 前面那段帶 `REM` 的公式，`AccountNo` 是 `000` | 空字串（通過） |
| 同一段公式，`AccountNo` 是 `abc` | `Syntax is fine, but the formula returns an error for this document` |
| `@NoSuchFunction(1)` | `Unknown @Function, line 1, column 1: @NoSuchFunction` |
| 空字串 | `Formula is empty` |
| `REM {brace comment}; 1 + 1` | 空字串（通過） |
| `FIELD tmpC := "changed"; 1` | 空字串（通過），`sample` 沒有多出 `tmpC` |

使用時留意幾點：

- **函式裡沒有 `On Error`。** `Evaluate` 如果丟錯，錯誤會往上傳，由呼叫它的程式處理，所以呼叫端要有自己的錯誤處理。`IsEmpty` 檢查的是另一種情況，下一節會說明。
- **第二關的結果跟樣本文件有關。** 同一段公式，欄位是 `000` 會過，是 `abc` 就不過。挑一份內容正常的文件當樣本，也可以多挑幾份。
- **只有註解的公式也會通過。** 如果你的設定一定要算出值，請另外檢查。
- **副本不是原文件。** 公式如果用到 `@DocumentUniqueID` 這類跟文件本身有關的函式，拿到的會是副本的值。
- **通過不代表公式完全沒錯。** 函式只看最後的結果，下面三種公式實測都會通過：
  - `x := @TextToNumber("abc"); 1`：中間算錯，但最後的值正常。
  - `@If(AccountNo = "zzz"; @TextToNumber("abc"); 1)`：有錯的分支這次沒走到。
  - `@Return(@TextToNumber("abc")); 1`：用 `@Return` 提早傳回錯誤值。
- **官方說不支援的函式不一定會被擋下。** `@DbTitle` 列在 `Evaluate` 不支援的清單上，在我們的伺服器上卻通過檢查，也回傳了正確的標題。

## Evaluate 出錯時會看到什麼

公式不合法時，`Evaluate` 會丟出錯誤 221，`On Error` 接得到。我們在 Notes 12.0.2 FP5 用戶端上試了三次，都是如此。寫錯誤處理時有幾點要知道：

- **錯誤訊息不一定有用。** 同樣是 221，用戶端的 `Error$` 只寫 `Operation failed`，伺服器上則會附上整段公式。兩種都不會告訴你錯在哪一行。
- **丟錯時，變數會保留舊值。** 以 `v = Evaluate(f, doc)` 來說，`v` 不會變成空的，還是上一次 `Evaluate` 的結果。重複使用同一個變數時，別把舊值當成這次的結果。
- **公式直接寫成字串常數時，編譯就會檢查。** `Evaluate("@NoSuchFunction(1)", doc)` 編譯就不會過，錯誤是 `Error in EVALUATE macro`。從變數傳進去的公式，要到執行時才知道對錯。
- **算不出來不等於報錯。** `Evaluate` 跑 `1/0` 沒有丟錯誤，`v(0)` 是一個 Double，用 `CStr` 轉成字串時才出現 `Overflow`。想知道公式的結果是不是錯誤值，要用 [`@IsError`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISERROR.html) 判斷。

函式裡另外檢查 `IsEmpty`，是多一層保險。Lars 提過他碰到 `Evaluate` 沒報錯、結果是空的。我們在 Notes 用戶端沒有重現，只在伺服器上遇過，而那些測試 agent 都是由外部 Java 程式啟動的，這種跑法不常見。排程 agent 和 web agent 還沒測。

除了註明用戶端的地方，本文的結果都是在 Domino 12.0.2 FP8（Linux）伺服器上測的：公式的比較表用 Java 的 `session.evaluate` 跑，檢查函式和 `Evaluate` 的行為用 LotusScript agent 跑。

## 同類別在其他語言

| 語言 | 怎麼跑 | 公式寫錯時 |
|---|---|---|
| Java | `session.evaluate(formula, doc)` | 丟 `NotesException`。直接跑是 4005；包在 `@Eval(欄位)` 裡是 4077 |
| SSJS | `session.evaluate(formula, doc)` | 這次沒有實測 |

Java 這邊一樣用 `@CheckFormulaSyntax(欄位)` 加 `@IsError(@Eval(欄位))`，公式的部分完全相同。

想多了解這幾個函式，可以看 [LotusScript 的 Evaluate](/domino-news/posts/lotusscript-evaluate/)、[公式的錯誤處理與 @Eval](/domino-news/posts/formula-errors-evaluation/)，以及 [SSJS 的 session.evaluate](/domino-news/posts/ssjs-session-evaluate-formula/)。
