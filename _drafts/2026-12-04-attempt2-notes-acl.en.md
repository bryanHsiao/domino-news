---
title: "Managing NotesACL with LotusScript: Programmatic Access Control List Operations"
description: "This tutorial covers how to manipulate the NotesACL using LotusScript, including reading, modifying, and managing access control lists with practical examples."
pubDate: "2026-12-04T06:00:22+08:00"
lang: "en"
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

## Introduction

In HCL Domino, the Access Control List (ACL) determines who can access a database and their permissions. Using LotusScript, developers can programmatically read and modify the ACL to automate administrative tasks or implement custom access control logic.

## Accessing the NotesACL Object

To access a database's ACL, first obtain a `NotesDatabase` object and then use its `ACL` property to get the `NotesACL` object.

```lotusscript
Dim session As New NotesSession
Dim db As NotesDatabase
Dim acl As NotesACL

Set db = session.CurrentDatabase
Set acl = db.ACL
```

## Reading ACL Entries

The `NotesACL` object contains multiple `NotesACLEntry` objects, each representing a user or group's access permissions. You can iterate through all entries using the `GetFirstEntry` and `GetNextEntry` methods.

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.GetFirstEntry

While Not entry Is Nothing
    Print "Name: " & entry.Name & ", Level: " & entry.Level
    Set entry = acl.GetNextEntry(entry)
Wend
```

## Modifying ACL Entries

To modify an existing entry's permissions, use the properties and methods of `NotesACLEntry`. For example, to set a specific user's access level to Editor:

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.GetEntry("Username")

If Not entry Is Nothing Then
    entry.Level = ACLLEVEL_EDITOR
    acl.Save
Else
    Print "ACL entry for the user not found."
End If
```

## Adding ACL Entries

To add a new ACL entry, use the `AddEntry` method.

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.AddEntry("NewUsername", ACLLEVEL_AUTHOR)
acl.Save
```

## Deleting ACL Entries

To delete an existing ACL entry, use the `DeleteEntry` method.

```lotusscript
acl.DeleteEntry("Username")
acl.Save
```

## Setting Roles

You can assign roles to ACL entries to control more granular permissions.

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.GetEntry("Username")

If Not entry Is Nothing Then
    entry.EnableRole("[RoleName]")
    acl.Save
Else
    Print "ACL entry for the user not found."
End If
```

## Conclusion

By manipulating `NotesACL` and `NotesACLEntry` using LotusScript, developers can programmatically manage database access control, enabling automated security management and custom access logic. For more detailed information, refer to the [NotesACL class documentation](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACL_CLASS.html) and [NotesACLEntry class documentation](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACLENTRY_CLASS.html).
