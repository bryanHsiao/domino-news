---
title: "使用 LotusScript 中的 NotesXMLProcessor 進行 XML 處理"
description: "深入探討 NotesXMLProcessor 類別，學習如何在 LotusScript 中有效地處理 XML 資料，包括其屬性、方法及實際應用。"
pubDate: "2026-12-09T15:31:01+08:00"
lang: "zh-TW"
slug: "notesxmlprocessor-lotusscript"
tags:
  - "Tutorial"
  - "LotusScript"
  - "Domino Server"
sources:
  - title: "NotesXMLProcessor (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/12.0.0/basic/H_NOTESXMLPROCESSOR_CLASS.html"
  - title: "Using XML with LotusScript"
    url: "https://help.hcl-software.com/dom_designer/12.0.0/basic/H_USING_XML_WITH_LOTUSSCRIPT_METHODS_XML.html"
  - title: "Process (NotesXMLProcessor - LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/11.0.1/basic/H_PROCESS_METHOD_XMLPROCESSOR.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://help.hcl-software.com/dom_designer/12.0.0/basic/H_NOTESXMLPROCESSOR_CLASS.html?utm_source=openai" appears 2/4 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: notesxmlprocessor-lotusscript
-->

在 HCL Domino 的 LotusScript 環境中，處理 XML 資料是一項常見需求。NotesXMLProcessor 類別作為所有 XML 處理類別的基礎，提供了統一的屬性和方法，方便開發者進行各種 XML 操作。

## NotesXMLProcessor 類別概述

NotesXMLProcessor 是一個抽象基類，包含了所有 XML 處理類別共有的屬性和方法。其主要衍生類別包括：

- NotesDOMParser：將 XML 解析為 DOM 樹結構。
- NotesDXLExporter：將 Domino 資料轉換為 DXL（Domino XML）。
- NotesDXLImporter：將 DXL 轉換為 Domino 資料。
- NotesSAXParser：使用 SAX（簡單 API）解析 XML。
- NotesXSLTransformer：通過 XSLT 轉換 DXL。

需要注意的是，NotesXMLProcessor 本身是抽象的，不能直接實例化。開發者應通過 NotesSession 類別的相應 Create 方法來創建具體的 XML 處理器對象。 ([help.hcl-software.com](https://help.hcl-software.com/dom_designer/12.0.0/basic/H_NOTESXMLPROCESSOR_CLASS.html?utm_source=openai))

## 主要屬性

- **ExitOnFirstFatalError**：布林值，指示在遇到第一個嚴重錯誤時是否終止處理。
- **Log**：只讀字符串，包含處理器生成的錯誤和警告日誌。
- **LogComment**：可寫字符串，添加到日誌開頭的註解。

## 主要方法

- **SetInput**：指定 XML 處理的輸入源。
- **SetOutput**：指定 XML 處理的輸出目標。
- **Process**：啟動 XML 資料的轉換或解析過程。

## 實際應用示例

以下示例展示如何使用 NotesDXLExporter 將 Domino 資料庫中的文檔導出為 DXL：

```lotusscript
Dim session As New NotesSession
Dim db As NotesDatabase
Dim exporter As NotesDXLExporter
Dim stream As NotesStream

Set db = session.CurrentDatabase
Set exporter = session.CreateDXLExporter
Set stream = session.CreateStream

Call exporter.SetInput(db)
Call exporter.SetOutput(stream)
Call exporter.Process

Dim dxlOutput As String
stream.Position = 0
stream.ReadText dxlOutput
Print dxlOutput
```

在此示例中，創建了 NotesDXLExporter 對象，並設置了輸入為當前資料庫，輸出為 NotesStream。調用 Process 方法後，DXL 資料被寫入流中，然後讀取並打印輸出。 ([help.hcl-software.com](https://help.hcl-software.com/dom_designer/11.0.1/basic/H_NOTESDXLEXPORTER_CLASS.html?utm_source=openai))

## 注意事項

- 在調用 Process 方法之前，必須先使用 SetInput 和 SetOutput 方法指定輸入和輸出。
- 如果需要在遇到嚴重錯誤時立即終止處理，可將 ExitOnFirstFatalError 屬性設為 True。
- 處理完成後，可通過 Log 屬性檢查是否有錯誤或警告發生。

通過理解和應用 NotesXMLProcessor 類別及其衍生類別，開發者可以在 LotusScript 中高效地處理各種 XML 資料，滿足不同的應用需求。
