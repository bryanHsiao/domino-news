---
title: "Guide to Handling JSON Arrays with NotesJSONArray"
description: "Learn how to parse and manipulate JSON arrays in LotusScript using the NotesJSONArray class, along with NotesJSONNavigator and NotesJSONElement for deeper operations."
pubDate: "2026-11-30T12:01:02+08:00"
lang: "en"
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

## Introduction

In modern application development, JSON (JavaScript Object Notation) has become a standard format for data exchange. HCL Domino provides the NotesJSONArray class, enabling developers to parse and manipulate JSON arrays within LotusScript. This article will introduce how to use NotesJSONArray, along with NotesJSONNavigator and NotesJSONElement, for more advanced operations.

## Overview of NotesJSONArray Class

NotesJSONArray is an object representing a JSON array, offering various methods to access and manipulate elements within the array. This class allows you to read, modify, and iterate over JSON arrays.

## Usage Example

Below is an example demonstrating how to use NotesJSONArray in LotusScript to parse a JSON array and access its elements:

```lotusscript
Dim session As New NotesSession
Dim jsonArray As NotesJSONArray
Dim jsonString As String

' Define JSON string
jsonString = "[\"Apple\", \"Banana\", \"Cherry\"]"

' Parse JSON string
Set jsonArray = session.CreateJSONArray(jsonString)

' Iterate over array and output elements
Dim i As Integer
For i = 0 To jsonArray.Size - 1
    Print jsonArray.GetElement(i).Value
Next
```

In this example, we first create a JSON array string containing fruit names, then use the `CreateJSONArray` method to parse it into a NotesJSONArray object. We then iterate over the array and output each element's value.

## Combining with NotesJSONNavigator and NotesJSONElement

In addition to NotesJSONArray, HCL Domino provides NotesJSONNavigator and NotesJSONElement classes, allowing developers to navigate and manipulate JSON structures more flexibly.

Here's an example demonstrating how to use these classes to parse a more complex JSON structure:

```lotusscript
Dim session As New NotesSession
Dim jsonNavigator As NotesJSONNavigator
Dim jsonElement As NotesJSONElement
Dim jsonString As String

' Define JSON string
jsonString = "{"fruits": [\"Apple\", \"Banana\", \"Cherry\"]}"

' Parse JSON string
Set jsonNavigator = session.CreateJSONNavigator(jsonString)

' Get "fruits" array
Set jsonElement = jsonNavigator.GetElementByName("fruits")

If Not jsonElement Is Nothing Then
    Dim jsonArray As NotesJSONArray
    Set jsonArray = jsonElement.Value
    
    ' Iterate over array and output elements
    Dim i As Integer
    For i = 0 To jsonArray.Size - 1
        Print jsonArray.GetElement(i).Value
    Next
End If
```

In this example, we first create a JSON object string containing fruit names, then use the `CreateJSONNavigator` method to parse it into a NotesJSONNavigator object. We then use the `GetElementByName` method to retrieve the "fruits" array and iterate over its elements.

## Conclusion

By utilizing the NotesJSONArray, NotesJSONNavigator, and NotesJSONElement classes, developers can efficiently parse and manipulate JSON data structures within LotusScript. These tools make handling JSON data in the HCL Domino environment more intuitive and effective.

For more detailed information on these classes, refer to the [NotesJSONArray class documentation](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESJSONARRAY_CLASS.html), [NotesJSONNavigator class documentation](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESJSONNAVIGATOR_CLASS.html), and [NotesJSONElement class documentation](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESJSONELEMENT_CLASS.html).
