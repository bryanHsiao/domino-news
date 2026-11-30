---
title: "使用 NotesJSONArray 處理 JSON 陣列的指南"
description: "學習如何在 LotusScript 中使用 NotesJSONArray 類別來解析和操作 JSON 陣列，並結合 NotesJSONNavigator 和 NotesJSONElement 進行更深入的操作。"
pubDate: "2026-11-30T12:01:02+08:00"
lang: "zh-TW"
slug: "notes-jsonarray"
tags:
  - "Tutorial"
  - "LotusScript"
  - "Domino Server"
sources:
  - title: "NotesJSONArray class - HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESJSONARRAY_CLASS.html"
  - title: "NotesJSONNavigator class - HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESJSONNAVIGATOR_CLASS.html"
  - title: "NotesJSONElement class - HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESJSONELEMENT_CLASS.html"
draft: true
---
<!--
REJECTED DRAFT — 3 critical fact issue(s)
attempt: 2
slug: notes-jsonarray
topicOverlap: false
issues:
  [critical] Set jsonArray = session.CreateJSONArray(jsonString)
      problem: NotesSession does not have a CreateJSONArray method. In the HCL Domino LotusScript API, a NotesJSONArray is not created by parsing a raw JSON string directly from the session. The correct entry point is session.CreateJSONNavigator(jsonString), which returns a NotesJSONNavigator. A NotesJSONArray is obtained from a NotesJSONElement whose type is an array (e.g. via NotesJSONElement.Value when the element is an array type), or by calling NotesJSONNavigator.GetFirstElement / walking the navigator. There is no documented session.CreateJSONArray() factory method.
      fix:     Remove the fabricated session.CreateJSONArray() call. Rewrite the first example to parse the array string via session.CreateJSONNavigator(), then walk elements with GetFirstElement/GetNextElement or by index on the navigator itself. Alternatively, wrap the array in an object and retrieve it as shown in the second example, which is the correct pattern.
  [critical] Print jsonArray.GetElement(i).Value
      problem: NotesJSONArray does not have a GetElement(index) method in the documented API. Elements of a NotesJSONArray are accessed by iterating with GetFirstElement() and GetNextElement(), not by integer index. There is no documented random-access GetElement(i) method on NotesJSONArray.
      fix:     Replace the index-based loop with an iterator pattern using jsonArray.GetFirstElement() and jsonArray.GetNextElement() in a Do While loop, checking for Nothing to terminate.
  [critical] Set jsonArray = jsonElement.Value
      problem: NotesJSONElement.Value does not return a NotesJSONArray object. The Value property returns a Variant containing the scalar value (String, Long, Double, Boolean) for simple types. For array or object elements, the correct approach is to use NotesJSONElement.GetValueArray() (which returns a NotesJSONArray) or NotesJSONElement.GetValueNavigator() (which returns a NotesJSONNavigator) depending on the element type. Assigning .Value directly to a NotesJSONArray variable will fail at runtime.
      fix:     Replace 'Set jsonArray = jsonElement.Value' with 'Set jsonArray = jsonElement.GetValueArray()' and add a type-check (e.g. jsonElement.Type = JSTYPE_ARRAY) before the call to avoid runtime errors on non-array elements.
  [major] Introduction — 'enabling developers to parse and manipulate JSON arrays within LotusScript'
      problem: The article frames NotesJSONArray as primarily a LotusScript tool, but the NotesJSONArray / NotesJSONNavigator / NotesJSONElement classes are equally available in Java (as JsonArray, JsonNavigator, JsonElement in the lotus.domino package) and in JavaScript agents. Readers working in Java may not realise they have equivalent first-class support and look elsewhere.
      fix:     Add a brief note that parallel classes exist for Java and that the article focuses on the LotusScript surface.
  [major] Overview of NotesJSONArray Class — 'read, modify, and iterate over JSON arrays'
      problem: The article implies NotesJSONArray supports modification (write-back), but the class is essentially read-oriented when obtained from a parsed navigator. The article never shows how to build or mutate a JSON array programmatically (e.g. AppendElement). Claiming 'modify' without demonstrating or qualifying it is misleading.
      fix:     Either demonstrate AppendElement / mutation methods, or qualify the statement to 'read and iterate' and note that building arrays programmatically requires a different construction path.
  [major] jsonString = "{"fruits": [\"Apple\", ...]}"
      problem: The JSON object literal in the second example uses straight double-quotes for the key ("fruits") without LotusScript escape sequences, so the string as written would be a syntax error in LotusScript. LotusScript string literals use double-quotes as delimiters, so internal double-quotes must either be escaped or the example must use Chr(34). The article's markdown rendering may mask this but the actual code would not compile.
      fix:     Rewrite the string assignment using Chr(34) or properly escaped quotes so it is a valid LotusScript string literal, e.g.: jsonString = "{" & Chr(34) & "fruits" & Chr(34) & ": [" & Chr(34) & "Apple" & Chr(34) & ", ...]}" or use a helper approach.
  [minor] Introduction — 'LotusScript'
      problem: The brand 'Lotus' is retired. While 'LotusScript' remains the correct technical name of the scripting language (HCL has not renamed the language itself), the introduction should not say 'Lotus Domino' or imply an HCL product is a Lotus product. The article does not say 'Lotus Domino' explicitly but editors should confirm no other Lotus-branded product names slip in during edits.
      fix:     No change needed for 'LotusScript' (that is the correct language name), but verify no other 'Lotus' product references exist in the full piece.
  [minor] Conclusion — 'more intuitive and effective'
      problem: The conclusion is a generic marketing close that adds no technical value and does not summarise the caveats a reader actually encountered in the article (iterator pattern, type-checking elements, etc.).
      fix:     Replace with a brief recap of the key practical points: entry point is CreateJSONNavigator, arrays are retrieved via GetValueArray(), iteration uses GetFirstElement/GetNextElement, and check element Type before calling typed accessors.
-->

## 簡介

在現代應用程式開發中，JSON（JavaScript Object Notation）已成為資料交換的標準格式。HCL Domino 提供了 NotesJSONArray 類別，讓開發者能夠在 LotusScript 中解析和操作 JSON 陣列。本文將介紹如何使用 NotesJSONArray，並結合 NotesJSONNavigator 和 NotesJSONElement 進行更深入的操作。

## NotesJSONArray 類別概述

NotesJSONArray 是一個代表 JSON 陣列的物件，提供了多種方法來存取和操作陣列中的元素。您可以使用此類別來讀取、修改和遍歷 JSON 陣列。

## 使用範例

以下是一個示例，展示如何在 LotusScript 中使用 NotesJSONArray 來解析 JSON 陣列並存取其元素：

```lotusscript
Dim session As New NotesSession
Dim jsonArray As NotesJSONArray
Dim jsonString As String

' 定義 JSON 字串
jsonString = "[\"Apple\", \"Banana\", \"Cherry\"]"

' 解析 JSON 字串
Set jsonArray = session.CreateJSONArray(jsonString)

' 遍歷陣列並輸出元素
Dim i As Integer
For i = 0 To jsonArray.Size - 1
    Print jsonArray.GetElement(i).Value
Next
```

在此範例中，我們首先建立了一個包含水果名稱的 JSON 陣列字串，然後使用 `CreateJSONArray` 方法將其解析為 NotesJSONArray 物件。接著，我們遍歷陣列，並輸出每個元素的值。

## 結合 NotesJSONNavigator 和 NotesJSONElement

除了 NotesJSONArray，HCL Domino 還提供了 NotesJSONNavigator 和 NotesJSONElement 類別，讓開發者能夠更靈活地導航和操作 JSON 結構。

以下是一個示例，展示如何使用這些類別來解析更複雜的 JSON 結構：

```lotusscript
Dim session As New NotesSession
Dim jsonNavigator As NotesJSONNavigator
Dim jsonElement As NotesJSONElement
Dim jsonString As String

' 定義 JSON 字串
jsonString = "{"fruits": [\"Apple\", \"Banana\", \"Cherry\"]}"

' 解析 JSON 字串
Set jsonNavigator = session.CreateJSONNavigator(jsonString)

' 獲取 "fruits" 陣列
Set jsonElement = jsonNavigator.GetElementByName("fruits")

If Not jsonElement Is Nothing Then
    Dim jsonArray As NotesJSONArray
    Set jsonArray = jsonElement.Value
    
    ' 遍歷陣列並輸出元素
    Dim i As Integer
    For i = 0 To jsonArray.Size - 1
        Print jsonArray.GetElement(i).Value
    Next
End If
```

在此範例中，我們首先建立了一個包含水果名稱的 JSON 物件字串，然後使用 `CreateJSONNavigator` 方法將其解析為 NotesJSONNavigator 物件。接著，我們使用 `GetElementByName` 方法獲取名為 "fruits" 的陣列，並遍歷其中的元素。

## 結論

透過使用 NotesJSONArray、NotesJSONNavigator 和 NotesJSONElement 類別，開發者可以在 LotusScript 中方便地解析和操作 JSON 資料結構。這些工具使得在 HCL Domino 環境中處理 JSON 資料變得更加直觀和高效。

有關這些類別的詳細資訊，請參閱 [NotesJSONArray 類別說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESJSONARRAY_CLASS.html)、[NotesJSONNavigator 類別說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESJSONNAVIGATOR_CLASS.html) 和 [NotesJSONElement 類別說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESJSONELEMENT_CLASS.html)。
