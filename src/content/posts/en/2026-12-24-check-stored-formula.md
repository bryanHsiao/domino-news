---
title: "Checking a formula stored in a document before you run it: passing @CheckFormulaSyntax isn't enough"
description: "When formulas are stored in documents as configuration, you want to know they work before running them. @CheckFormulaSyntax only checks syntax, and a trial run with @Do breaks on a single REM. Based on tests on Domino 12.0.2 FP8, this post explains why to use @Eval, why the formula belongs in a field, and gives you a LotusScript function to do the check."
pubDate: 2026-12-24T07:30:00+08:00
lang: en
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

Some applications keep formulas as configuration, in a field on a document: calculation rules, recipient conditions, numbering formats. An administrator edits the field and the change takes effect, with no design work.

The trouble is that the formula may be wrong. You want to find out when it is saved, or just before it runs, not when a scheduled agent fails overnight.

Lars Berntrop-Bos described one such case on the OpenNTF Discord: a formula with a `REM` comment passed the syntax check, then failed in a trial run. We reproduced it on Domino 12.0.2 FP8 and kept digging. `REM` turned out not to be the only thing to watch.

---

## TL;DR

- [`@CheckFormulaSyntax`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_CHECKFORMULASYNTAX.html) **checks syntax only**. An empty string, a lone comment and `1/0` all pass.
- To try a formula out, use **`@Eval`**, not `@Do`. `@Do` fails on `REM`, on `DEFAULT`, and on a trailing semicolon.
- **Put the formula in a field** to check it. If you wrap it in `{}` yourself, a `}` or a backslash in the formula causes trouble.
- A trial run **really runs the formula**. `FIELD` and `@SetField` change the document, so run it on a copy.
- `Evaluate` normally raises error 221 for a bad formula, but the text may be just `Operation failed`. To find the line at fault, use `@CheckFormulaSyntax`.

## Step 1: check the syntax

`@CheckFormulaSyntax` takes a piece of text. It returns `"1"` if all is well, or a list of six elements if not. Here is a formula whose third line calls a function that doesn't exist:

```text
a1 := 1;
b1 := 2;
@NoSuchFunction(1)
```

| Element | Meaning | Our result |
|---|---|---|
| 1 | Error message | `Unknown @Function` |
| 2 | Line | `3` |
| 3 | Character position in that line | `1` |
| 4 | Character position from the start of the formula | `19` |
| 5 | Length of the text in error | `15` |
| 6 | The text in error | `@NoSuchFunction` |

With the line number and the offending text, you can give the administrator a message they can act on.

### Don't write `= "1"`

The official page warns about this. When formula language compares a list with a single value, one matching element is enough, and when the error is on line 1 the list contains a `"1"` too. Our results:

| Expression | Result |
|---|---|
| `@CheckFormulaSyntax({@NoSuchFunction(1)}) = "1"` | 1 (wrongly reads as no error) |
| `@CheckFormulaSyntax({@NoSuchFunction(1)})[1] = "1"` | 0 (correct) |

In LotusScript, comparing the first element of the returned array avoids the problem.

### What it doesn't catch

The official wording is plain: "This @function reports compile errors, not run-time errors." All of these returned `"1"` in our tests:

- an empty string
- nothing but `REM "x";`
- `1/0`
- `@TextToNumber("abc")`
- `@Prompt([Ok];"t";"m")`, which [doesn't work inside `Evaluate`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_USING_THE_EVALUATE_STATEMENT.html) but is valid syntax

So you need a second step: run it and see.

## Step 2: try it with @Eval, not @Do

The obvious approach is to concatenate the formula into `@IsError(@Do(...))` and pass that to `Evaluate`. It works for most formulas, until someone adds a comment with [`REM`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REM.html):

```text
REM "with comment";
@TextToNumber(@Right(AccountNo; 10))
```

This is what actually runs after concatenation:

```text
@IsError(@Do(REM "with comment";
@TextToNumber(@Right(AccountNo; 10))))
```

It fails at once. Hand that whole text to `@CheckFormulaSyntax` and it shows why: `Missing semicolon`, line 1, character 14, offending text `REM`. `@IsError(@Do(` is exactly 13 characters long, so the problem is the `REM` inside the parentheses of `@Do`.

The [`@Do` page](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DO.html) says it takes any number of expressions and doesn't say what is excluded. We tried several:

| Formula | Inside `@Do(...)` | Run with `@Eval` |
|---|---|---|
| `x := 1; x + 1` | Works | Works |
| `FIELD a := "changed"; 1` | Works | Works |
| `SELECT @All; 1` | Works | Works |
| `REM "x"; ...` | **Fails** | Works |
| `DEFAULT b := "d"; b` | **Fails** | Works |
| `1 + 1;` (trailing semicolon) | **Fails** | Works |

A `REM` in the middle fails as well, as in `@Do(1; REM "x"; 2)`.

[`@Eval`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EVAL.html) doesn't have this problem because it takes text and compiles the whole of it as a formula at run time. The formula runs as written, whatever surrounds the call. The `@CheckFormulaSyntax` page recommends the same pairing: check the syntax first, then hand the text to `@Eval`.

`@IsError(@Eval(...))` catches syntax errors too, and returns 1 for them. It only says that something is wrong, though, not where, so step 1 still comes first if you want a line number to show.

## Use a field instead of your own braces

A common way to pass a formula to these functions is to wrap it in `{` and `}` while building the string in LotusScript. Two kinds of formula break that:

| Formula | Wrapped in `{}` | In a field |
|---|---|---|
| `REM {brace comment}; 1 + 1` | Error: the `}` in the comment ends the string early | Works, result 2 |
| `"C:\\temp"` | **Passes** the syntax check, but `@Eval` returns `C:temp` | Works, result `C:\temp` |

The second is harder to spot. A backslash is an escape character inside `{}`, so the formula loses one level before it reaches `@Eval`. The check says everything is fine and the value comes out wrong.

You can add the escapes yourself, but it's easy to miss one. A field has no such layer, and the official page also notes that quoting isn't an issue when the formula is read from a field.

## A trial run changes the document

[`@Eval` compiles and runs](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EVAL.html) the formula you give it, and wrapping it in `@IsError` doesn't turn that into a simulation. On an in-memory document:

| Formula | After `@CheckFormulaSyntax` | After `@IsError(@Eval(...))` |
|---|---|---|
| `FIELD tmpC := "changed"; 1` | No `tmpC` | `tmpC` exists, value `changed` |
| `@SetField("tmpD"; "changed")`, with `tmpD` starting as an empty string | Still empty | Now `changed` |

If any code saves that document later, the change stays. It's safer to copy the document, run the formula on the copy, and never save it.

The copy protects only that document. If a formula sends mail or writes to other documents, a trial run may still do so, and formulas like that shouldn't be run automatically as a test.

## A function you can use

This puts the points above together. `formulaText` is the formula to check and `sample` is the document to try it on. It returns an empty string if all is well, or a description of the problem:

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

Call it like this:

```lotusscript
msg = CheckFormula(config.GetItemValue("Rule")(0), sampleDoc)
If msg <> "" Then Print "Rule not accepted: " & msg
```

We compiled and ran the function itself on 12.0.2 FP8:

| Formula | Returns |
|---|---|
| The `REM` formula above, with `AccountNo` set to `000` | Empty string (passes) |
| The same formula, with `AccountNo` set to `abc` | `Syntax is fine, but the formula returns an error for this document` |
| `@NoSuchFunction(1)` | `Unknown @Function, line 1, column 1: @NoSuchFunction` |
| Empty string | `Formula is empty` |
| `REM {brace comment}; 1 + 1` | Empty string (passes) |
| `FIELD tmpC := "changed"; 1` | Empty string (passes), and `sample` gains no `tmpC` |

A few things to keep in mind:

- **The function has no `On Error`.** If `Evaluate` raises an error, it goes up to the calling code, so the caller needs its own error handling. The `IsEmpty` checks are for a different case, explained in the next section.
- **Step 2 depends on the sample document.** The same formula passes with `000` in the field and fails with `abc`. Pick a document with normal data, or try several.
- **A formula with nothing but a comment passes.** If your setting has to produce a value, check for that separately.
- **The copy is not the original.** A formula that uses something like `@DocumentUniqueID` gets the copy's value.
- **A pass doesn't mean the formula has no errors.** The function only looks at the final result. All three of these passed in our tests:
  - `x := @TextToNumber("abc"); 1`: a step in the middle fails, but the final value is fine.
  - `@If(AccountNo = "zzz"; @TextToNumber("abc"); 1)`: the faulty branch wasn't reached this time.
  - `@Return(@TextToNumber("abc")); 1`: `@Return` hands back the error value early.
- **Functions listed as unsupported may still pass.** `@DbTitle` is on the list of functions that don't work in `Evaluate`, yet on our server it passed the check and returned the correct title.

## What you see when Evaluate fails

For an invalid formula, `Evaluate` raises error 221 and `On Error` catches it. That is what happened in all three calls we made in a Notes 12.0.2 FP5 client. A few things to know when you write the error handling:

- **The error text may not help.** For the same error 221, `Error$` in the client said only `Operation failed`, while on the server it included the whole formula. Neither tells you which line is wrong.
- **The variable keeps its old value.** When `v = Evaluate(f, doc)` raises an error, `v` isn't cleared; it still holds the previous result. If you reuse one variable, don't mistake the old value for the new one.
- **A formula written as a string constant is checked at compile time.** `Evaluate("@NoSuchFunction(1)", doc)` doesn't compile; the error is `Error in EVALUATE macro`. A formula passed in a variable isn't checked until it runs.
- **A failed calculation isn't always a raised error.** `Evaluate` ran `1/0` without raising anything. `v(0)` was a Double, and only `CStr` on it gave `Overflow`. To find out whether the result is an error value, ask [`@IsError`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISERROR.html).

The `IsEmpty` checks in the function are extra insurance. Lars mentioned `Evaluate` leaving the result empty without an error. It didn't happen in our Notes client. We only saw it on the server, where our test agents were all started by an external Java program, which is not a common way to run one. We haven't tested scheduled or web agents.

Except where the client is mentioned, the results in this post come from a Domino 12.0.2 FP8 server on Linux: the formula comparison tables ran through Java `session.evaluate`, and the check function and `Evaluate` behaviour ran in LotusScript agents.

## What about Java and SSJS?

| Language | How to run it | When the formula is wrong |
|---|---|---|
| Java | `session.evaluate(formula, doc)` | Throws `NotesException`: 4005 when run directly, 4077 when wrapped in `@Eval(field)` |
| SSJS | `session.evaluate(formula, doc)` | Not tested this time |

In Java you use the same pair, `@CheckFormulaSyntax(field)` and `@IsError(@Eval(field))`. The formula side is identical.

For more on the pieces, see [Evaluate in LotusScript](/domino-news/en/posts/lotusscript-evaluate/), [error handling and @Eval in formula language](/domino-news/en/posts/formula-errors-evaluation/), and [session.evaluate in SSJS](/domino-news/en/posts/ssjs-session-evaluate-formula/).
