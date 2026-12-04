---
title: "使用 NotesXMLProcessor 處理 XML 資料的指南"
description: "深入探討如何在 LotusScript 中使用 NotesXMLProcessor 類別來處理 XML 資料，包括解析、轉換和導入等操作。"
pubDate: "2026-12-04T19:28:15+08:00"
lang: "zh-TW"
slug: "notes-xml-processor"
tags:
  - "Tutorial"
  - "LotusScript"
  - "Domino Server"
sources:
  - title: "Process (NotesXMLProcessor - LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/11.0.1/basic/H_PROCESS_METHOD_XMLPROCESSOR.html"
  - title: "Using XML with LotusScript"
    url: "https://help.hcl-software.com/dom_designer/12.0.0/basic/H_USING_XML_WITH_LOTUSSCRIPT_METHODS_XML.html"
  - title: "NotesDXLExporter (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESDXLEXPORTER_CLASS.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Slug collision: "notes-xml-processor" already exists. The model ignored the FORBIDDEN SLUGS list — refusing to overwrite an existing post.
  - Inline-link diversity check failed: "https://help.hcl-software.com/dom_designer/11.0.1/basic/H_PROCESS_METHOD_XMLPROCESSOR.html" appears 2/4 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: notes-xml-processor
-->

## 簡介

在 HCL Domino 開發中，處理 XML 資料是一項常見需求。LotusScript 提供了 `NotesXMLProcessor` 類別，作為處理 XML 的基礎，支援解析、轉換和導入等多種操作。本文將介紹如何使用 `NotesXMLProcessor` 及其相關類別來有效地處理 XML 資料。

## NotesXMLProcessor 類別概述

`NotesXMLProcessor` 是所有 XML 處理類別的基礎類別，提供了通用的屬性和方法。主要屬性包括：

- **ExitOnFirstFatalError**：布林值，若設為 `True`，則在遇到致命錯誤時終止處理。
- **Log**：只讀字串，包含處理過程中產生的錯誤訊息。
- **LogComment**：可寫字串，添加到日誌開頭的註解。

主要方法包括：

- **SetInput**：指定 XML 處理的輸入。
- **SetOutput**：指定 XML 處理的輸出。
- **Process**：啟動 XML 資料轉換。

## 使用 NotesDXLExporter 將 Domino 資料導出為 DXL

`NotesDXLExporter` 繼承自 `NotesXMLProcessor`，用於將 Domino 資料轉換為 DXL（Domino XML）格式。以下是使用範例：

```lotusscript
Dim session As New NotesSession
Dim db As NotesDatabase
Dim doc As NotesDocument
Dim exporter As NotesDXLExporter
Dim stream As NotesStream

Set db = session.CurrentDatabase
Set doc = db.GetDocumentByUNID("文檔UNID")
Set exporter = session.CreateDXLExporter
Set stream = session.CreateStream

Call stream.Open("C:\exported_doc.dxl")
Call exporter.SetInput(doc)
Call exporter.SetOutput(stream)
Call exporter.Process

stream.Close
```

在此範例中，我們創建了一個 `NotesDXLExporter` 實例，並將特定文檔導出為 DXL 格式，儲存在指定路徑。

## 使用 NotesDXLImporter 將 DXL 導入 Domino

`NotesDXLImporter` 也繼承自 `NotesXMLProcessor`，用於將 DXL 資料導入 Domino。以下是使用範例：

```lotusscript
Dim session As New NotesSession
Dim db As NotesDatabase
Dim importer As NotesDXLImporter
Dim stream As NotesStream

Set db = session.CurrentDatabase
Set importer = session.CreateDXLImporter
Set stream = session.CreateStream

Call stream.Open("C:\imported_doc.dxl")
Call importer.SetInput(stream)
Call importer.SetOutput(db)
Call importer.Process

stream.Close
```

此範例中，我們創建了一個 `NotesDXLImporter` 實例，將指定的 DXL 檔案導入當前資料庫。

## 使用 NotesDOMParser 解析 XML

`NotesDOMParser` 用於將 XML 解析為 DOM 樹。以下是使用範例：

```lotusscript
Dim session As New NotesSession
Dim parser As NotesDOMParser
Dim stream As NotesStream

Set parser = session.CreateDOMParser
Set stream = session.CreateStream

Call stream.Open("C:\sample.xml")
Call parser.SetInput(stream)
Call parser.Process

Dim doc As NotesDOMDocumentNode
Set doc = parser.Document

' 在此處處理 DOM 樹

stream.Close
```

此範例中，我們使用 `NotesDOMParser` 解析 XML 檔案，並獲取 DOM 樹以進行進一步處理。

## 結論

`NotesXMLProcessor` 及其衍生類別提供了強大的功能，允許開發者在 LotusScript 中有效地處理 XML 資料。透過理解和應用這些類別，您可以實現從 Domino 資料導出、導入到 XML 解析等多種操作，滿足各種業務需求。

更多詳細資訊，請參閱 [Process 方法（NotesXMLProcessor - LotusScript）](https://help.hcl-software.com/dom_designer/11.0.1/basic/H_PROCESS_METHOD_XMLPROCESSOR.html) 和 [使用 LotusScript 處理 XML](https://help.hcl-software.com/dom_designer/12.0.0/basic/H_USING_XML_WITH_LOTUSSCRIPT_METHODS_XML.html)。
