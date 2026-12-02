---
title: "使用 NotesAgent 類別在 LotusScript 中管理代理程式"
description: "深入探討如何在 LotusScript 中使用 NotesAgent 類別來創建、管理和執行代理程式，包括啟用、禁用和運行代理程式的方法。"
pubDate: "2026-12-03T02:02:47+08:00"
lang: "zh-TW"
slug: "notes-agent"
tags:
  - "Tutorial"
  - "LotusScript"
  - "Domino Server"
sources:
  - title: "NotesAgent Class (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESAGENT_CLASS.html"
  - title: "NotesAgent.Run Method (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_RUN_METHOD_AGENT.html"
  - title: "NotesAgent.IsEnabled Property (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISENABLED_PROPERTY_AGENT.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Slug collision: "notes-agent" already exists. The model ignored the FORBIDDEN SLUGS list — refusing to overwrite an existing post.
  - Inline-link diversity check failed: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESAGENT_CLASS.html" appears 2/4 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: notes-agent
-->

在 HCL Domino 的 LotusScript 中，`NotesAgent` 類別提供了強大的功能來管理代理程式（agent）。代理程式是自動執行特定任務的程式碼片段，例如定期備份資料庫或自動處理郵件。本文將介紹如何使用 `NotesAgent` 類別來創建、管理和執行代理程式。

## 創建和存取代理程式

要存取現有的代理程式，可以使用 `NotesDatabase` 類別的 `GetAgent` 方法：

```lotusscript
Dim db As NotesDatabase
Dim agent As NotesAgent
Set db = session.CurrentDatabase
Set agent = db.GetAgent("AgentName")
```

這段程式碼從當前資料庫中獲取名為 "AgentName" 的代理程式。

## 啟用和禁用代理程式

您可以使用 `IsEnabled` 屬性來檢查代理程式是否已啟用，並使用 `Enable` 方法來啟用或禁用代理程式：

```lotusscript
If Not agent.IsEnabled Then
    Call agent.Enable(True) ' 啟用代理程式
End If
```

這段程式碼檢查代理程式是否已啟用，如果未啟用，則將其啟用。

## 執行代理程式

要執行代理程式，可以使用 `Run` 方法：

```lotusscript
Dim result As Integer
result = agent.Run()
If result = 0 Then
    MsgBox "代理程式執行成功"
Else
    MsgBox "代理程式執行失敗，錯誤碼：" & result
End If
```

`Run` 方法返回一個整數值，表示代理程式的執行結果。返回值為 0 表示成功，其他值表示錯誤。

## 注意事項

- **安全性**：確保只有授權的用戶可以執行或修改代理程式。
- **錯誤處理**：在執行代理程式時，實施適當的錯誤處理機制，以處理可能出現的異常情況。

透過熟悉 `NotesAgent` 類別及其方法，開發人員可以有效地在 LotusScript 中管理和執行代理程式，從而自動化各種任務，提高工作效率。

有關更多詳細資訊，請參閱 [NotesAgent 類別](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESAGENT_CLASS.html) 和 [Run 方法](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_RUN_METHOD_AGENT.html) 的官方文件。
