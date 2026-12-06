---
title: "Managing NotesACL with LotusScript"
description: "A comprehensive guide on using LotusScript to manipulate the Access Control List (ACL) of HCL Domino databases, including practical examples for retrieving, modifying, and saving ACLs."
pubDate: "2026-12-06T11:43:47+08:00"
lang: "en"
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

## Introduction

In HCL Domino, the Access Control List (ACL) defines the permissions that users and servers have for a database. Using LotusScript, developers can programmatically retrieve and modify the ACL to meet specific security requirements.

## Accessing the NotesACL

Each `NotesDatabase` object contains a `NotesACL` object representing the database's ACL. You can access it using the `ACL` property of `NotesDatabase`.

```lotusscript
Dim db As NotesDatabase
Dim acl As NotesACL
Set db = session.CurrentDatabase
Set acl = db.ACL
```

## Retrieving ACL Entries

To retrieve a specific ACL entry, use the `GetEntry` method with the name of the entry you want to find.

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.GetEntry("John Doe")
If Not entry Is Nothing Then
    ' Process the entry
End If
```

## Creating a New ACL Entry

To add a new ACL entry, use the `CreateACLEntry` method, specifying the name and access level.

```lotusscript
Dim newEntry As NotesACLEntry
Set newEntry = acl.CreateACLEntry("Jane Smith", ACLLEVEL_EDITOR)
```

## Setting Entry Properties

You can set various properties of an ACL entry, such as whether the user can create or delete documents.

```lotusscript
newEntry.CanCreateDocuments = True
newEntry.CanDeleteDocuments = False
```

## Saving ACL Changes

Any changes made to the ACL must be saved by calling the `Save` method.

```lotusscript
Call acl.Save
```

## Example: Listing All ACL Entries

The following example demonstrates how to list all ACL entries in a database.

```lotusscript
Dim entry As NotesACLEntry
Set entry = acl.GetFirstEntry
While Not entry Is Nothing
    Print entry.Name & " - " & entry.Level
    Set entry = acl.GetNextEntry(entry)
Wend
```

## Conclusion

By leveraging LotusScript to manipulate `NotesACL` and `NotesACLEntry`, developers can effectively manage access permissions for HCL Domino databases, ensuring both security and flexibility. For more detailed information, refer to the [NotesACL class documentation](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACL_CLASS.html) and [NotesACLEntry class documentation](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESACLENTRY_CLASS.html).
