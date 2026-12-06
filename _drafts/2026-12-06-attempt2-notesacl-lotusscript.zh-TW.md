---
title: "使用 LotusScript 管理 NotesACL"
description: "深入探討如何透過 LotusScript 操作 HCL Domino 資料庫的存取控制清單（ACL），包括檢索、修改和保存 ACL 的實用範例。"
pubDate: "2026-12-06T11:43:47+08:00"
lang: "zh-TW"
slug: "notesacl-lotusscript"
tags:
  - "Tutorial"
  - "LotusScript"
  - "Domino Server"
sources:
  - title: "NotesACL (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACL_CLASS.html"
  - title: "NotesACLEntry (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACLENTRY_CLASS.html"
  - title: "Examples: NotesACL class"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EXAMPLES_NOTESACL_CLASS.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACL_CLASS.html" appears 2/4 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: notesacl-lotusscript
-->

## 簡介

在 HCL Domino 中，存取控制清單（Access Control List，ACL）決定了使用者和伺服器對資料庫的存取權限。透過 LotusScript，開發者可以程式化地檢索和修改 ACL，以滿足特定的安全需求。

## 存取 NotesACL

每個 `NotesDatabase` 物件都包含一個代表該資料庫 ACL 的 `NotesACL` 物件。您可以使用 `NotesDatabase` 的 `ACL` 屬性來取得它。

```lotusscript
Dim db As NotesDatabase
Dim acl As NotesACL
Set db = session.CurrentDatabase
Set acl = db.ACL
```

## 檢索 ACL 條目

要檢索特定的 ACL 條目，您可以使用 `GetEntry` 方法，傳入您要查找的名稱。

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.GetEntry("John Doe")
If Not entry Is Nothing Then
    ' 處理條目
End If
```

## 創建新的 ACL 條目

若要新增 ACL 條目，使用 `CreateACLEntry` 方法，並指定名稱和存取等級。

```lotusscript
Dim newEntry As NotesACLEntry
Set newEntry = acl.CreateACLEntry("Jane Smith", ACLLEVEL_EDITOR)
```

## 設定條目屬性

您可以設定 ACL 條目的各種屬性，例如是否允許創建文件、刪除文件等。

```lotusscript
newEntry.CanCreateDocuments = True
newEntry.CanDeleteDocuments = False
```

## 保存 ACL 變更

對 ACL 所做的任何變更都需要呼叫 `Save` 方法來保存。

```lotusscript
Call acl.Save
```

## 範例：列出所有 ACL 條目

以下範例展示如何列出資料庫中所有的 ACL 條目。

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.GetFirstEntry
While Not entry Is Nothing
    Print entry.Name & " - " & entry.Level
    Set entry = acl.GetNextEntry(entry)
Wend
```

## 結論

透過 LotusScript 操作 `NotesACL` 和 `NotesACLEntry`，開發者可以有效地管理 HCL Domino 資料庫的存取權限，確保系統的安全性和靈活性。更多詳細資訊，請參閱 [NotesACL 類別說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACL_CLASS.html) 和 [NotesACLEntry 類別說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACLENTRY_CLASS.html)。
