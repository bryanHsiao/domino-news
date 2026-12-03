---
title: "使用 LotusScript 管理 NotesACL：存取控制清單的程式化操作"
description: "本教程介紹如何使用 LotusScript 操作 NotesACL，涵蓋存取控制清單的讀取、修改和管理，並提供實際範例。"
pubDate: "2026-12-04T06:00:22+08:00"
lang: "zh-TW"
slug: "notes-acl"
tags:
  - "Tutorial"
  - "LotusScript"
  - "Security"
  - "Domino Server"
sources:
  - title: "NotesACL class (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACL_CLASS.html"
  - title: "NotesACLEntry class (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACLENTRY_CLASS.html"
  - title: "Managing the ACL using LotusScript"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MANAGING_THE_ACL_USING_LOTUSSCRIPT.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACL_CLASS.html" appears 2/4 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: notes-acl
-->

## 簡介

在 HCL Domino 中，存取控制清單（ACL）決定了誰可以存取資料庫以及他們擁有的權限。透過 LotusScript，開發者可以程式化地讀取和修改 ACL，以自動化管理任務或建立自訂的存取控制邏輯。

## 取得 NotesACL 物件

要存取資料庫的 ACL，首先需要取得 `NotesDatabase` 物件，然後使用其 `ACL` 屬性獲取 `NotesACL` 物件。

```lotusscript
Dim session As New NotesSession
Dim db As NotesDatabase
Dim acl As NotesACL

Set db = session.CurrentDatabase
Set acl = db.ACL
```

## 讀取 ACL 條目

`NotesACL` 物件包含多個 `NotesACLEntry` 物件，每個條目代表一個使用者或群組的存取權限。可以使用 `GetFirstEntry` 和 `GetNextEntry` 方法遍歷所有條目。

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.GetFirstEntry

While Not entry Is Nothing
    Print "Name: " & entry.Name & ", Level: " & entry.Level
    Set entry = acl.GetNextEntry(entry)
Wend
```

## 修改 ACL 條目

要修改現有條目的權限，可以使用 `NotesACLEntry` 的屬性和方法。例如，將特定使用者的存取級別設置為編輯者。

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.GetEntry("使用者名稱")

If Not entry Is Nothing Then
    entry.Level = ACLLEVEL_EDITOR
    acl.Save
Else
    Print "未找到該使用者的 ACL 條目。"
End If
```

## 新增 ACL 條目

要新增新的 ACL 條目，使用 `AddEntry` 方法。

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.AddEntry("新使用者名稱", ACLLEVEL_AUTHOR)
acl.Save
```

## 刪除 ACL 條目

要刪除現有的 ACL 條目，使用 `DeleteEntry` 方法。

```lotusscript
acl.DeleteEntry("使用者名稱")
acl.Save
```

## 設置角色

可以為 ACL 條目分配角色，以控制更細粒度的權限。

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.GetEntry("使用者名稱")

If Not entry Is Nothing Then
    entry.EnableRole("[角色名稱]")
    acl.Save
Else
    Print "未找到該使用者的 ACL 條目。"
End If
```

## 結論

透過 LotusScript 操作 `NotesACL` 和 `NotesACLEntry`，開發者可以程式化地管理資料庫的存取控制，實現自動化的安全性管理和自訂的存取邏輯。更多詳細資訊，請參閱 [NotesACL 類別說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACL_CLASS.html) 和 [NotesACLEntry 類別說明](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACLENTRY_CLASS.html)。
