---
title: "@HashPassword 每次算出來都不同：正確的比對方式，和一個會存成明文的陷阱"
description: "同一個字串用 @HashPassword 算兩次，結果不一樣，所以不能拿字串相等來比對，要用 @VerifyPassword。這篇整理公式、LotusScript、Java、SSJS 四種寫法，附上在 Domino 12.0.2 FP8 的實測結果，以及一個官方說明沒寫清楚的陷阱：左括號開頭的字串不會被雜湊，會原封不動地還給你。"
pubDate: 2026-12-16T07:30:00+08:00
lang: zh-TW
slug: hashpassword-verifypassword
tags:
  - "Formula"
  - "LotusScript"
  - "Security"
sources:
  - title: "@HashPassword (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD.html"
  - title: "@VerifyPassword (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_VERIFYPASSWORD.html"
  - title: "@Password (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_PASSWORD.html"
  - title: "HashPassword (NotesSession - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD_METHOD_SESSION.html"
  - title: "VerifyPassword (NotesSession - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_VERIFYPASSWORD_METHOD_SESSION.html"
  - title: "hashPassword (Session - Java) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD_METHOD_SESSION_JAVA.html"
  - title: "hashPassword (NotesSession - JavaScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_hashPassword.html"
  - title: "Using more secure password format — HCL Domino Administrator Help"
    url: "https://help.hcl-software.com/domino/14.5.1/admin/secu_using_more_secure_password_format.html"
  - title: "SHA256 support for Internet password in Domino directory — HCL Domino 14.0 Administrator Help"
    url: "https://help.hcl-software.com/domino/14.0.0/admin/wn_sha256internetpassword.html"
  - title: "Deep Dive into IBM Domino Security Part 1: Password Hashes — Ytria（Ben Menesi，2017）"
    url: "https://www.ytria.com/blog/deep-dive-domino-security-part-1-understanding-ibm-domino-password-hashes"
relatedJava: ["Session"]
relatedSsjs: ["session"]
cover: "/covers/hashpassword-verifypassword.webp"
coverStyle: "aerial-photo"
---

你的表單裡有一個通關碼，或是你的 agent 發了一組 token 給外部系統。這個值之後只需要比對「對不對」，永遠不必還原成原文，那就不該把原文存進文件。

很多人會想到把欄位設成 Password 型別。官方說明講得很直接：[Password 型別的欄位「is not secure」](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD_METHOD_SESSION.html)。畫面上顯示星號，值還是能用程式讀出來，或在欄位屬性裡看到。

Domino 從 Release 6 就內建了解法：`HashPassword` 負責把值算成雜湊[^hash]，`VerifyPassword` 負責比對。用法很短，但有兩個地方容易寫錯。這篇把官方文件跟我們在 Domino 12.0.2 FP8 上的實測放在一起看。

---

## 重點摘要

- 同一個字串用 `@HashPassword` 算兩次，**結果不同**。比對要用 `@VerifyPassword`，不能用 `=`。
- 公式、LotusScript、Java、SSJS 都有對應寫法。LotusScript 可以直接呼叫 `NotesSession.HashPassword`，不用繞 `Evaluate`。
- **左括號 `(` 開頭的字串不會被雜湊，會原樣返回**（公式版和 Java 實測）。沒擋掉的話，存進文件的就是明文，而且之後怎麼驗都不會過。
- 空字串也要先擋：Java 和 LotusScript 會丟錯誤，公式版算得出雜湊，但之後驗證不會過。
- 舊的 `@Password` 每次結果都一樣，比較容易被對照出來，新程式不要再用。

## 四種語言的寫法

| 語言 | 產生雜湊 | 驗證 | 起始版本 |
|---|---|---|---|
| 公式 | `@HashPassword(明文)` | `@VerifyPassword(明文; 雜湊)` | R6 |
| LotusScript | `session.HashPassword(明文)` | `session.VerifyPassword(明文, 雜湊)` | R6 |
| Java | `session.hashPassword(明文)` | `session.verifyPassword(明文, 雜湊)` | R6.5 |
| SSJS | `session.hashPassword(明文)` | `session.verifyPassword(明文, 雜湊)` | 文件未註明 |

參數順序一致，**明文在前，雜湊在後**。兩個參數都是字串，寫反了編譯器不會提醒你。

## 為什麼不能用「=」比對

直接看實測。同一個字串 `tolstoy`，各算兩次：

| 函式 | 第一次 | 第二次 |
|---|---|---|
| `@HashPassword` | `(G870WLaIlPEnIoVbgBE6)` | `(GNjbXa33peLkwdE+quzo)` |
| Java `hashPassword` | `(GGT7RKUmuyz7CxZqk+Jd)` | `(GYVGwENYPaEq7Y7KuP6y)` |
| `@Password` | `(5BEA8AE972F7A2CE25EF38672BD50196)` | `(5BEA8AE972F7A2CE25EF38672BD50196)` |

前兩列每次都變，`@Password` 則永遠一樣。

HCL 的說明頁寫的是 [`@HashPassword` 會做「double digest encoded」](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD.html)，沒提到結果會變。[Ytria 2017 年的文章](https://www.ytria.com/blog/deep-dive-domino-security-part-1-understanding-ibm-domino-password-hashes)補上了原因：這個格式加了鹽[^salt]，長 22 個字元，以 `(G` 開頭。我們測到的輸出跟它的描述相符。

所以下面這種寫法，連正確的輸入都驗不過：

```text
REM {錯的：每次重算都是新的雜湊值};
@HashPassword(TokenInput) = TokenHash
```

它還有一個更糟的問題。後面會講到，左括號開頭的值丟進 `@HashPassword` 會原樣返回，而雜湊值本身就是左括號開頭。也就是說，正確的人進不去，拿到雜湊值的人把它直接貼進輸入欄，這個等式反而成立。

改用 [`@VerifyPassword`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_VERIFYPASSWORD.html)：

```text
REM {對的：明文在前，存好的雜湊在後};
@VerifyPassword(TokenInput; TokenHash)
```

結果會變是好事。兩個使用者選了同一個密碼，存下來的雜湊也不會一樣，拿到資料庫的人看不出來誰跟誰相同。`@Password` 就沒有這層保護。

## 陷阱一：左括號開頭的字串會原樣返回

這是整組函式裡最該記住的一點。

[`@Password` 的說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_PASSWORD.html)有一行附註：「Strings that begin with an open parenthesis "(" are not encoded.」`@HashPassword` 那一頁沒有這句話，但實測行為相同：

| 呼叫 | 結果 |
|---|---|
| `@HashPassword("(abc)")` | `(abc)` |
| Java `hashPassword("(abc)")` | `(abc)` |
| LotusScript `HashPassword("(abc)")` | `(abc)` |
| `@Password("(abc)")` | `(abc)` |

判斷依據就是第一個字元。我們換了幾種寫法，`@HashPassword` 跟 Java 的結果一致：

| 輸入 | 有沒有雜湊 | 用原字串驗證 |
|---|---|---|
| `(abc)` | 沒有，原樣返回 | False |
| `(abc`（沒有右括號） | 沒有，原樣返回 | False |
| `(my secret phrase` | 沒有，原樣返回 | False |
| 空白加 `(abc)` | 有 | True |
| `abc)` | 有 | True |

注意最右邊那一欄。左括號開頭的值不但以明文存進去，之後**用正確的輸入去驗，結果還是 False**。使用者會覺得自己明明打對了卻一直進不去，而你打開文件，會看到他的通關碼就躺在那裡。

這個設計看起來是為了避免重複雜湊。我們把一個算好的雜湊再丟進 Java 的 `hashPassword`，拿回來的是同一個值，用原本的明文也還是驗得過。照這樣推論，欄位公式如果每次存檔都對同一個欄位重算，也不會把雜湊再雜湊一次。

代價就是上面那張表：使用者輸入的值剛好以左括號開頭時，函式分不出那是明文還是雜湊，也不會給任何錯誤訊息。

## 陷阱二：空字串

| 呼叫 | 結果 |
|---|---|
| Java `hashPassword("")` | 丟出 `NotesException: You must supply a String` |
| Java `verifyPassword("", …)` | 同上 |
| LotusScript `HashPassword("")`、`VerifyPassword("", "")` | 丟出錯誤 4532，訊息同樣是 `You must supply a String` |
| `@HashPassword("")` | 算得出一個正常長相的雜湊 |
| `@VerifyPassword("")` 比對上面那個值 | False |

公式版比較麻煩，它不會報錯，欄位裡看起來也有值，但之後怎麼驗都不會過。這兩種情況都在進雜湊之前擋掉最省事。

## LotusScript 範例：存 token 與驗 token

下面這段把兩個陷阱一起擋掉，已經在 Domino 12.0.2 FP8 上編譯並執行過：存 `abc` 之後，用 `abc` 驗得過、`abd` 驗不過；傳空字串或 `(abc)` 時，`SaveToken` 回傳 False，文件裡也不會留下 `TokenHash`。

```lotusscript
Function SaveToken(session As NotesSession, doc As NotesDocument, token As String) As Boolean
    SaveToken = False
    ' 空字串和左括號開頭的值都不收
    If token = "" Then Exit Function
    If Left$(token, 1) = "(" Then Exit Function

    Call doc.ReplaceItemValue("TokenHash", session.HashPassword(token))
    SaveToken = doc.Save(True, False)
End Function

Function CheckToken(session As NotesSession, doc As NotesDocument, token As String) As Boolean
    Dim stored As String

    CheckToken = False
    If token = "" Then Exit Function

    stored = doc.GetItemValue("TokenHash")(0)
    If stored = "" Then Exit Function

    ' 明文在前，雜湊在後
    CheckToken = session.VerifyPassword(token, stored)
End Function
```

如果 token 是你的程式自己產生的，只用英文字母和數字就不會遇到左括號的問題。要防的是使用者自己輸入的值。

官方的 [`HashPassword` 說明頁](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD_METHOD_SESSION.html)另外附了一個表單範例，用在「編輯文件前要先輸入密碼」。它在 `Querysave` 裡把所有明文欄位清空，這一步別漏掉：雜湊存得再好，明文欄位跟著存進文件就白費了。

## 其他實測結果

- **可以跨語言驗證。** 公式產生的雜湊，Java 驗得過；反過來也行。表單用公式存、後台用 Java 驗沒有問題。
- **舊的 `@Password` 雜湊也驗得過。** `@VerifyPassword` 和 Java 的 `verifyPassword` 都認得。手上有舊資料的話，可以等使用者下次輸入正確時，順手換成 `HashPassword` 的結果。
- **分大小寫，尾端空白也算。** `Tolstoy` 驗不過 `tolstoy` 的雜湊，`abc` 後面多一個空白也驗不過。使用者常會複製貼上多帶空白，可以考慮存和驗都先 `Trim`。順序要對：先 `Trim`，再檢查空字串和左括號，最後才雜湊。反過來的話，空白開頭的 `(abc)` 會躲過檢查，又變回明文。
- **測到 256 個字元都沒有截斷。** 16、32、64、128、256 個字元的字串，只改最後一個字元就驗不過。
- **中文沒問題。** 「測試密碼」雜湊之後驗得過。
- **公式版可以傳 list。** `@HashPassword("a":"b")` 會回傳兩個雜湊。

測試環境是 Domino 12.0.2 FP8（Linux），用獨立的 Java 程式在伺服器上執行，公式透過 `session.evaluate` 跑。LotusScript 另外用一支 agent 測了上面的範例，以及左括號和空字串兩個陷阱，其他項目沒有逐一重測。SSJS 沒有實測，寫法依照官方文件。其他版本的行為可能不同，重要的地方請在自己的環境跑一次。

## 什麼時候適合用

適合用在只需要比對的值：agent 發出去的 token、一次性驗證碼、表單通關碼。OpenNTF 25 週年小遊戲的排行榜就是這樣用的，玩家的瀏覽器保管 token，NSF 裡只存雜湊，可以看[那篇的拆解](/domino-news/posts/openntf-25th-anniversary-game/)。

有兩件事它幫不上忙：

- **不要拿來自己做一套登入系統。** 使用者登入就交給 Domino Directory。[從 Domino 14.0 起](https://help.hcl-software.com/domino/14.0.0/admin/wn_sha256internetpassword.html)，只要 Person document 選了[相容 8.0.1 以上的密碼格式](https://help.hcl-software.com/domino/14.5.1/admin/secu_using_more_secure_password_format.html)，變更 Internet 密碼時就會升級成 SHA-256；`HashPassword` 的說明頁沒有提到它會跟著升級。
- **雜湊值一樣要保護。** 短密碼拿到雜湊後還是能用猜的。用 [Readers 欄位](/domino-news/posts/readers-authors-fields/)或 ACL 擋住不該看到的人，別因為存的是雜湊就放著讓人讀。

要是之後還得把原文拿回來用，例如呼叫外部 API 的金鑰，雜湊就不適合了，那種情況要看[欄位加密](/domino-news/posts/notes-document-sign-encrypt/)。

## 同類別在其他語言

Java 是 [`Session.hashPassword`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD_METHOD_SESSION_JAVA.html) 和 `Session.verifyPassword`，都會丟 `NotesException`。SSJS 用全域物件 `session` 的 [`hashPassword`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_hashPassword.html) 和 `verifyPassword`，名稱和參數順序都跟 Java 相同。`NotesSession` 其他的用法，可以看 [NotesSession 介紹](/domino-news/posts/notes-session/)。

[^hash]: 雜湊（hash）：把一段資料算成一串看不出原文的字，正常情況下沒辦法從結果反推回原文。
[^salt]: 加鹽（salt）：計算雜湊前先混入一段隨機資料，讓相同的內容算出不同的結果，別人就很難用事先算好的對照表反查。
