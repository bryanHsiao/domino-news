---
title: "@HashPassword gives a different result every time: how to compare, and the input it stores in plain text"
description: "Hash the same string twice with @HashPassword and you get two different values, so comparing with = fails even for the right input. Use @VerifyPassword. This post covers the syntax in formula language, LotusScript, Java and SSJS, test results from Domino 12.0.2 FP8, and a trap the @HashPassword page doesn't mention: a string that begins with an open parenthesis is not hashed and comes back unchanged."
pubDate: 2026-12-16T07:30:00+08:00
lang: en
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
  - title: "Deep Dive into IBM Domino Security Part 1: Password Hashes — Ytria (Ben Menesi, 2017)"
    url: "https://www.ytria.com/blog/deep-dive-domino-security-part-1-understanding-ibm-domino-password-hashes"
relatedJava: ["Session"]
relatedSsjs: ["session"]
cover: "/covers/hashpassword-verifypassword.webp"
coverStyle: "aerial-photo"
---

Your form has a passcode, or your agent issues a token to an outside system. Later you only need to check whether the value is right, never to get the original back, so the original shouldn't be stored in the document.

A common first idea is to make the field a Password type. The official help is blunt about that: [a field of type Password "is not secure"](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD_METHOD_SESSION.html). It displays as asterisks, but code can still read the value, and so can anyone looking at the field properties.

Domino has had the answer built in since Release 6: `HashPassword` turns a value into a hash[^hash], and `VerifyPassword` checks a value against it. The calls are short, but two things are easy to get wrong. This post puts the official docs next to what we measured on Domino 12.0.2 FP8.

---

## TL;DR

- Hash the same string twice with `@HashPassword` and **the results differ**. Compare with `@VerifyPassword`, not `=`.
- Formula language, LotusScript, Java and SSJS all have it. In LotusScript, call `NotesSession.HashPassword` directly; there is no need for `Evaluate`.
- **A string that begins with `(` is not hashed and comes back unchanged** (tested in formula language and Java). If you don't block it, plain text goes into the document, and it will never verify afterwards.
- Block empty strings too: Java and LotusScript raise an error, and the formula version returns a hash that later fails to verify.
- The old `@Password` gives the same result every time, which makes it easier to look up. Don't use it in new code.

## The syntax in four languages

| Language | Hash | Verify | Since |
|---|---|---|---|
| Formula | `@HashPassword(plain)` | `@VerifyPassword(plain; hash)` | R6 |
| LotusScript | `session.HashPassword(plain)` | `session.VerifyPassword(plain, hash)` | R6 |
| Java | `session.hashPassword(plain)` | `session.verifyPassword(plain, hash)` | R6.5 |
| SSJS | `session.hashPassword(plain)` | `session.verifyPassword(plain, hash)` | Not stated in the docs |

The order is the same everywhere: **plain text first, hash second**. Both arguments are strings, so the compiler won't tell you if you swap them.

## Why "=" doesn't work

Here are the test results. The same string, `tolstoy`, hashed twice:

| Function | First call | Second call |
|---|---|---|
| `@HashPassword` | `(G870WLaIlPEnIoVbgBE6)` | `(GNjbXa33peLkwdE+quzo)` |
| Java `hashPassword` | `(GGT7RKUmuyz7CxZqk+Jd)` | `(GYVGwENYPaEq7Y7KuP6y)` |
| `@Password` | `(5BEA8AE972F7A2CE25EF38672BD50196)` | `(5BEA8AE972F7A2CE25EF38672BD50196)` |

The first two change on every call. `@Password` never does.

HCL's page says that [`@HashPassword` output is "double digest encoded"](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD.html); it doesn't mention that the result varies. [A 2017 article from Ytria](https://www.ytria.com/blog/deep-dive-domino-security-part-1-understanding-ibm-domino-password-hashes) supplies the reason: this format is salted[^salt], 22 characters long, and starts with `(G`. Our output matches that description.

So this fails even when the input is right:

```text
REM {Wrong: every call produces a new hash};
@HashPassword(TokenInput) = TokenHash
```

It has a worse problem too. As shown below, `@HashPassword` returns any value that begins with a parenthesis unchanged, and a hash itself begins with one. The right user is turned away, while someone who has obtained the hash can paste it into the input field and make the comparison true.

Use [`@VerifyPassword`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_VERIFYPASSWORD.html) instead:

```text
REM {Right: plain text first, stored hash second};
@VerifyPassword(TokenInput; TokenHash)
```

The variation is a good thing. If two users pick the same password, their stored hashes still differ, so someone who gets hold of the database can't see who shares one. `@Password` doesn't give you that.

## Trap 1: a leading parenthesis comes back unchanged

If you remember one thing about these functions, make it this one.

The [`@Password` page](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_PASSWORD.html) carries a note: "Strings that begin with an open parenthesis "(" are not encoded." The `@HashPassword` page doesn't say so, but it behaved the same way in our tests:

| Call | Result |
|---|---|
| `@HashPassword("(abc)")` | `(abc)` |
| Java `hashPassword("(abc)")` | `(abc)` |
| LotusScript `HashPassword("(abc)")` | `(abc)` |
| `@Password("(abc)")` | `(abc)` |

The first character decides it. We tried a few variations, and `@HashPassword` and Java agreed on all of them:

| Input | Hashed? | Verifying with the original string |
|---|---|---|
| `(abc)` | No, returned unchanged | False |
| `(abc` (no closing parenthesis) | No, returned unchanged | False |
| `(my secret phrase` | No, returned unchanged | False |
| a space, then `(abc)` | Yes | True |
| `abc)` | Yes | True |

Look at the last column. A value with a leading parenthesis is stored in plain text, and **verifying it with the correct input still returns False**. The user is sure they typed it right and still can't get in, while you open the document and see their passcode sitting there.

The design looks intended to prevent double hashing. When we passed a finished hash back into Java `hashPassword`, we got the same value back, and the original plain text still verified against it. By the same logic, a field formula that recalculates on its own field at every save shouldn't hash the hash.

The price is the table above. When a user's input happens to begin with a parenthesis, the function can't tell plain text from a hash, and it gives no error.

## Trap 2: empty strings

| Call | Result |
|---|---|
| Java `hashPassword("")` | Throws `NotesException: You must supply a String` |
| Java `verifyPassword("", …)` | Same |
| LotusScript `HashPassword("")` and `VerifyPassword("", "")` | Raise error 4532 with the same text, `You must supply a String` |
| `@HashPassword("")` | Returns a normal-looking hash |
| `@VerifyPassword("")` against that value | False |

The formula version is the awkward one. It raises no error and the field appears to have a value, but nothing will ever verify against it. It's simplest to block both cases before hashing.

## LotusScript example: store and check a token

This blocks both traps. We compiled and ran it on Domino 12.0.2 FP8: after storing `abc`, checking `abc` succeeds and `abd` fails; given an empty string or `(abc)`, `SaveToken` returns False and leaves no `TokenHash` on the document.

```lotusscript
Function SaveToken(session As NotesSession, doc As NotesDocument, token As String) As Boolean
    SaveToken = False
    ' Reject empty strings and anything starting with a parenthesis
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

    ' Plain text first, hash second
    CheckToken = session.VerifyPassword(token, stored)
End Function
```

If your own code generates the token, sticking to letters and digits avoids the parenthesis problem. The values to guard against are the ones users type.

The official [`HashPassword` page](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD_METHOD_SESSION.html) also links to a form example that asks for a password before a document can be edited. Its `Querysave` event clears every plain-text field. Don't skip that step: a well-stored hash is no use if the plain-text field is saved next to it.

## Other test results

- **You can verify across languages.** Java accepts a hash made by the formula function, and the other way round. A form can store with a formula while back-end Java does the checking.
- **Old `@Password` hashes still verify**, in both `@VerifyPassword` and Java `verifyPassword`. If you have old data, you can replace each value with a `HashPassword` result the next time its user enters the right input.
- **Case and trailing spaces count.** `Tolstoy` doesn't verify against the hash of `tolstoy`, and neither does `abc` with an extra space against the hash of `abc`. Copy and paste often brings a space along, so consider a `Trim` for both storing and checking. The order matters: `Trim` first, then check for empty strings and a leading parenthesis, then hash. Done the other way round, `(abc)` with a space in front slips past the check and ends up as plain text again.
- **No truncation up to 256 characters.** At 16, 32, 64, 128 and 256 characters, changing only the last character made verification fail.
- **Chinese text works.** 「測試密碼」 verified correctly after hashing.
- **The formula version accepts a list.** `@HashPassword("a":"b")` returns two hashes.

The test environment was Domino 12.0.2 FP8 on Linux, using a standalone Java program on the server, with formulas run through `session.evaluate`. In LotusScript, an agent ran the example above plus the parenthesis and empty-string cases; the other results were not repeated there. SSJS was not tested, and its syntax follows the official docs. Other versions may behave differently, so run the cases you depend on in your own environment.

## When to use it

It suits values you only need to check: tokens your agents issue, one-time codes, form passcodes. The leaderboard in OpenNTF's 25th anniversary game works this way: the player's browser keeps the token and the NSF stores only a hash. [That post takes the design apart](/domino-news/en/posts/openntf-25th-anniversary-game/).

It won't help with two things:

- **Don't build your own login system on it.** Leave user logins to the Domino Directory. [Since Domino 14.0](https://help.hcl-software.com/domino/14.0.0/admin/wn_sha256internetpassword.html), changing an Internet password upgrades its hash to SHA-256, provided the Person document uses the [password format compatible with release 8.0.1 or greater](https://help.hcl-software.com/domino/14.5.1/admin/secu_using_more_secure_password_format.html). The `HashPassword` pages don't say that it gets the same upgrade.
- **Hashes still need protecting.** Someone who obtains the hash of a short password can keep guessing. Use a [Readers field](/domino-news/en/posts/readers-authors-fields/) or the ACL to keep out people who shouldn't see it, rather than leaving it readable because it's "only a hash."

If you need the original value back later, such as an API key for an outside service, a hash is the wrong tool. Look at [item encryption](/domino-news/en/posts/notes-document-sign-encrypt/) instead.

## What about Java and SSJS?

In Java, it's [`Session.hashPassword`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD_METHOD_SESSION_JAVA.html) and `Session.verifyPassword`, both of which throw `NotesException`. In SSJS, use [`hashPassword`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_hashPassword.html) and `verifyPassword` on the global `session` object; the names and argument order match Java. For the rest of the class, see [the NotesSession overview](/domino-news/en/posts/notes-session/).

[^hash]: Hash: a string computed from some data that doesn't reveal the original. Under normal conditions you can't work back from the result to the original.
[^salt]: Salt: random data mixed in before hashing, so identical inputs give different results and precomputed lookup tables are of little use.
