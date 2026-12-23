---
title: "Listing a server's databases in XPages with SSJS: title and path work without open, and keep NotesDbDirectory out of sessionScope"
description: "Building a database picker in XPages means walking the server's NSFs with session.getDbDirectory. This piece covers what to watch for on the SSJS side: the databases getFirstDatabase returns are closed, but getTitle, getFilePath and a dozen other methods work without open, so a list doesn't need to open each one; session is the current user, and opening a database they can't access raises an error; two official SSJS examples assume a NotesDbDirectory is stored in sessionScope, and the getNextDatabase page's example recycles the next database, so copying either causes problems. It ends with a corrected picker example."
pubDate: 2027-01-03T07:30:00+08:00
lang: en
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-dbdirectory
sources:
  - title: "NotesDbDirectory (JavaScript) (Represents the Domino databases on a server or the local computer; for a missing server the object is still created and the exception comes on use) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DbDirectory.html"
  - title: "getDbDirectory (NotesSession - JavaScript) (Use the empty string to indicate the current session's environment) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_getDbDirectory.html"
  - title: "getFirstDatabase (NotesDbDirectory - JavaScript) (The returned database is closed; each call resets the directory; the tmpdb example) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DbDirectory_getFirstDatabase.html"
  - title: "IsOpen (NotesDatabase - JavaScript) (methods usable on a closed database; causes of Database has not been opened yet) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_IsOpen.html"
  - title: "open (NotesDatabase - JavaScript) (An error is returned if the user does not have access rights) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_open.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "DbDirectory"
apiLang: "ssjs"
---

You're building an admin page in XPages, and the first step is letting the user pick a database on the server: a dropdown listing every NSF's path. The LotusScript and Java versions are familiar: `getDbDirectory` for the directory, then `getFirstDatabase` / `getNextDatabase` one at a time. In SSJS the calls are almost the same; what differs is the XPages environment. The code runs as the signed-in user, objects can't go into a scope freely, and two of the examples on the official SSJS pages shouldn't be copied as they are.

For a full introduction to `NotesDbDirectory`, see [the LotusScript piece](/domino-news/en/posts/notes-db-directory/); for the `open*` methods, see [the Java piece](/domino-news/en/posts/java-dbdirectory/). This one is only about what to watch for when listing databases in XPages.

---

## TL;DR

- **The empty string means the current environment.** For [`session.getDbDirectory("")`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_getDbDirectory.html) the docs say "Use the empty string to indicate the current session's environment." A wrong server name doesn't fail at this step; the exception comes when you walk the directory.
- **A closed database still gives you its title and path.** The databases [`getFirstDatabase`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DbDirectory_getFirstDatabase.html) returns are closed, but the [`IsOpen`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_IsOpen.html) page lists `getTitle`, `getFilePath`, `getSize` and others as usable without opening. A list doesn't need to open each one.
- **session is the current user.** For a database they can't access, [`open()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_open.html) raises an error: "An error is returned if the user does not have access rights to the database or server."
- **Two official examples shouldn't be copied.** The `getNextDatabase` page's example recycles the next database; the `Name` and `getClusterName` examples read a `NotesDbDirectory` from `sessionScope`.

---

## Getting the directory: empty string, null, and a wrong server name

[`NotesDbDirectory`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DbDirectory.html) comes from `session.getDbDirectory(server)`. With an empty string the docs say it means "the current session's environment"; in XPages, I take that to be the server running the XPage (the LotusScript class page puts it as "Use an empty string ("") to indicate the current computer."). Several official SSJS examples use `getDbDirectory(null)` instead, with descriptions saying the new database goes "in the local directory"; but the `getDbDirectory` page itself doesn't mention null, and whether it's the same as the empty string, the docs don't say. I use the empty string throughout.

Watch out for a mistyped server name. The class page is clear about it:

> If you create a database directory for a server that does not exist or cannot be accessed, the object is created and properties are set. However, an exception occurs if you try to use the object in a useful way, for example, to get a database in the directory.

So `getDbDirectory` itself doesn't fail; the exception comes on the `getFirstDatabase` line. If the server name comes from user input, the `try/catch` has to cover the walk, not just `getDbDirectory`.

## Walking it: the databases are closed, but a list doesn't need open

`getFirstDatabase(type)` takes constants such as `NotesDbDirectory.DATABASE` and `TEMPLATE`. The return value is described as:

> The returned database is closed. If you do not open the database, only a subset of its methods are available.

The `IsOpen` page lists exactly which methods work without opening:

> A database must be open to use the NotesDatabase methods except: getCategories, getDelayUpdates, getDesignTemplateName, getFileName, getFilePath, isOpen, isPrivateAddressBook, isPublicAddressBook, getParent, getReplicaID, getServer, getSize, getSizeQuota, getTemplateName, and getTitle.

A database picker only needs the title and path, both on that list, so the walk doesn't need `open()`. Only after the user picks one, when you need its views or documents, do you open that single database.

The other line to note on `getFirstDatabase`: "Each time you call this method, the database directory is reset and a new search is conducted." You can't walk databases with one `NotesDbDirectory` and call `getFirstDatabase` on it again for templates in the middle; the second call resets the first loop's position. To list both, walk twice: finish one, then call `getFirstDatabase` again for the other.

## Whose identity: session is the current user

In XPages, `session` represents the signed-in user (see [the XPages database piece](/domino-news/en/posts/ssjs-database/)). The `open()` page says:

> An error is returned if the user does not have access rights to the database or server.

The `IsOpen` page also lists "the user does not have permission to access the database" as one cause of "Database has not been opened yet". So if the user picks a database they can't access, opening it fails, and the code should catch that and show a message they can understand.

Whether `getFirstDatabase` skips databases the user can't access, the official pages don't say, so I don't rely on it as a filter. If the list should only include databases the user can open, you have to `open()` each one, which is slow on a server with many databases; what I usually do is list everything and open on selection. Listing or opening with higher rights is `sessionAsSigner` territory; see [the sessionAsSigner piece](/domino-news/en/posts/xpages-sessionassigner/) for what to watch for there.

The class page also lists a read-write property, `isHonorShowInOpenDatabaseDialog()`: "Indicates whether the application design property Show in 'Open Application' dialog is honored for a database directory." Which methods it affects, the page doesn't say, and the Java and LotusScript class pages don't list it; test it yourself before relying on it.

## Two things in the official examples not to copy

**1. The `getNextDatabase` page's example recycles the next database.** Its loop is:

```javascript
db = dir.getNextDatabase();
db.recycle();
db = tmpdb;
```

It assigns the next database to `db`, recycles it, then assigns `tmpdb`, which was never declared. The same example on the `getFirstDatabase` page has it right: catch the next database in `tmpdb` first, then recycle the current one:

```javascript
var tmpdb = dir.getNextDatabase();
db.recycle();
db = tmpdb;
```

**2. The `Name` and `getClusterName` examples read the directory object from `sessionScope`.** Both read a `NotesDbDirectory` from `sessionScope.dbdir`, which means some earlier code stored it there. As [the scope variables piece](/domino-news/en/posts/xpages-scope-variables/) explains, Notes back-end objects aren't serializable, and storing them in a scope causes problems. To remember which server the user picked, store the server name as a string and call `session.getDbDirectory(name)` again when you need it.

## Full example: a database picker

In a server-side script library:

```javascript
function listDatabasePaths(serverName) {
    var paths = [];
    try {
        var dir:NotesDbDirectory = session.getDbDirectory(serverName);
        var db:NotesDatabase = dir.getFirstDatabase(NotesDbDirectory.DATABASE);
        while (db != null) {
            paths.push(db.getFilePath());          // works while closed
            var tmpdb:NotesDatabase = dir.getNextDatabase();
            db.recycle();
            db = tmpdb;
        }
    } catch (e) {
        // server missing or unreachable: the exception comes during the walk
        print("listDatabasePaths: " + e);
        requestScope.status = "Can't list the databases on " + serverName;
    }
    paths.sort();
    return paths;
}
```

Add the script library to the XPage's Resources, then show the paths in a dropdown and store the selection as a string:

```xml
<xp:comboBox id="dbPick" value="#{viewScope.dbPath}">
    <xp:selectItem itemLabel="(choose one)" itemValue="" />
    <xp:selectItems value="#{javascript:listDatabasePaths('')}" />
</xp:comboBox>
```

Once the user has picked one, open it from the `viewScope.dbPath` string. The `openDatabase` page says "An exception occurs if the database cannot be opened.", so both a missing database and missing rights end up in the catch:

```javascript
if (!viewScope.dbPath) return;     // nothing picked yet
var db:NotesDatabase;
try {
    db = session.getDbDirectory("").openDatabase(viewScope.dbPath);
} catch (e) {
    requestScope.status = "Can't open " + viewScope.dbPath + " (it may not exist, or you may not have access)";
    return;
}
```

The scopes only hold the server name and path strings; back-end objects are fetched again each time. On a server with many databases, rebuilding the list on every request is slow, so you can keep the resulting array (of strings) in `applicationScope` and rebuild it on a schedule. That assumes the list is the same for every user; `applicationScope` is shared by all users, so if you're not sure, use `sessionScope`, or build one shared list with `sessionAsSigner`.

## What about LotusScript and Java?

- **LotusScript**: `NotesDbDirectory`; the databases `GetFirstDatabase` returns are closed there too. See [the LotusScript piece](/domino-news/en/posts/notes-db-directory/).
- **Java**: `DbDirectory`; the `open*` methods return opened databases, and `createDatabase` creates a blank one. See [the Java piece](/domino-news/en/posts/java-dbdirectory/).
- **On the SSJS side, remember**: a list doesn't need open; session is the current user, so catch errors on open; scopes hold strings, not a `NotesDbDirectory`; the recycle order in the official `getNextDatabase` example is wrong.
