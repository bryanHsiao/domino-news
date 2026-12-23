---
title: "SSJS 在 XPages 列出伺服器上的資料庫：標題和路徑不用 open 就讀得到，NotesDbDirectory 別存進 sessionScope"
description: "在 XPages 做一個資料庫選單，用 session.getDbDirectory 走過伺服器上的 NSF。這篇講 SSJS 這端要注意的地方：getFirstDatabase 拿到的資料庫是關著的，但 getTitle、getFilePath 等十幾個方法不用 open 就能用，做清單不必每個都打開；session 是目前使用者，open 一個他沒權限的庫會丟錯誤；官方的兩個 SSJS 範例假設 NotesDbDirectory 存在 sessionScope 裡，getNextDatabase 頁的範例還把下一個庫 recycle 掉了，照抄都會出問題。最後給一段改好的選單範例。"
pubDate: 2027-01-03T07:30:00+08:00
lang: zh-TW
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-dbdirectory
sources:
  - title: "NotesDbDirectory (JavaScript)（Represents the Domino databases on a server or the local computer、伺服器不存在時物件照樣建立、用的時候才丟例外）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DbDirectory.html"
  - title: "getDbDirectory (NotesSession - JavaScript)（Use the empty string to indicate the current session's environment）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_getDbDirectory.html"
  - title: "getFirstDatabase (NotesDbDirectory - JavaScript)（The returned database is closed、每次呼叫都重設目錄、tmpdb 範例）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DbDirectory_getFirstDatabase.html"
  - title: "IsOpen (NotesDatabase - JavaScript)（關著也能用的方法清單、Database has not been opened yet 的成因）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_IsOpen.html"
  - title: "open (NotesDatabase - JavaScript)（An error is returned if the user does not have access rights）— HCL Domino 14.5 Designer Help（官方）"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_open.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "DbDirectory"
apiLang: "ssjs"
---

你在 XPages 寫一個管理工具頁，第一步是讓使用者從伺服器上選一個資料庫：一個下拉選單，列出所有 NSF 的路徑。LotusScript 和 Java 的寫法大家都熟，`getDbDirectory` 拿目錄，`getFirstDatabase`／`getNextDatabase` 一個一個走。搬到 SSJS，呼叫方式幾乎一樣，差別在 XPages 的環境：程式用的是目前登入者的身分，物件不能隨便放進 scope，而官方 SSJS 頁上的範例剛好有兩處不能照抄。

`NotesDbDirectory` 的完整介紹見 [LotusScript 那篇](/domino-news/posts/notes-db-directory/)，`open*` 系列方法見 [Java 那篇](/domino-news/posts/java-dbdirectory/)。這篇只講在 XPages 做資料庫清單時要注意什麼。

---

## 重點摘要

- **空字串代表目前環境。** [`session.getDbDirectory("")`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Session_getDbDirectory.html) 的說明是「Use the empty string to indicate the current session's environment.」伺服器名稱錯了不會在這一步出錯，要到走訪時才丟例外。
- **關著的庫也讀得到標題和路徑。** [`getFirstDatabase`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DbDirectory_getFirstDatabase.html) 回的庫是關著的，但 [`IsOpen`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_IsOpen.html) 頁列出 `getTitle`、`getFilePath`、`getSize` 等方法不用 open 就能用。做清單不必每個都打開。
- **session 是目前使用者。** 他沒權限的庫，[`open()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Database_open.html) 會丟錯誤：「An error is returned if the user does not have access rights to the database or server.」
- **官方範例有兩處別照抄。** `getNextDatabase` 頁的範例把下一個庫 recycle 掉了；`Name` 和 `getClusterName` 頁的範例從 `sessionScope` 取出 `NotesDbDirectory`。

---

## 取得目錄：空字串、null 和錯的伺服器名稱

[`NotesDbDirectory`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_DbDirectory.html) 從 `session.getDbDirectory(server)` 來。參數給空字串，官方說是「the current session's environment」；在 XPages 裡，我的理解是跑這個 XPage 的伺服器（LotusScript 類別頁的寫法是「Use an empty string ("") to indicate the current computer.」）。官方幾個 SSJS 範例改寫 `getDbDirectory(null)`，範例說明寫新庫建在「the local directory」；不過 `getDbDirectory` 頁本身沒提 null，它跟空字串是否等同，官方沒寫。我在範例裡都用空字串。

伺服器名稱打錯時要注意，類別頁寫得很清楚：

> If you create a database directory for a server that does not exist or cannot be accessed, the object is created and properties are set. However, an exception occurs if you try to use the object in a useful way, for example, to get a database in the directory.

所以 `getDbDirectory` 本身不會失敗，例外出現在 `getFirstDatabase` 那一行。如果伺服器名稱是使用者輸入的，`try/catch` 要包住走訪，不是只包 `getDbDirectory`。

## 走訪：拿到的庫是關著的，但清單用不到 open

`getFirstDatabase(type)` 的 type 用 `NotesDbDirectory.DATABASE`、`TEMPLATE` 等常數。回傳值的說明是：

> The returned database is closed. If you do not open the database, only a subset of its methods are available.

哪些方法不用 open，`IsOpen` 頁列得很完整：

> A database must be open to use the NotesDatabase methods except: getCategories, getDelayUpdates, getDesignTemplateName, getFileName, getFilePath, isOpen, isPrivateAddressBook, isPublicAddressBook, getParent, getReplicaID, getServer, getSize, getSizeQuota, getTemplateName, and getTitle.

做資料庫選單只需要標題和路徑，都在這張清單裡，所以走訪時不必 `open()`。只有使用者選定之後，要讀它的 view 或文件，才需要打開那一個庫。

另一個要注意的是 `getFirstDatabase` 的這句：「Each time you call this method, the database directory is reset and a new search is conducted.」同一個 `NotesDbDirectory` 不能一邊走資料庫、一邊再呼叫 `getFirstDatabase` 走範本，第二次呼叫會把第一個迴圈的位置重設。要同時列兩種，就分兩次走：先走完一種，再呼叫 `getFirstDatabase` 走另一種。

## 用誰的身分：session 是目前使用者

XPages 的 `session` 代表目前登入的使用者（這點見 [XPages 的 database 那篇](/domino-news/posts/ssjs-database/)）。`open()` 頁寫：

> An error is returned if the user does not have access rights to the database or server.

`IsOpen` 頁也把「the user does not have permission to access the database」列為「Database has not been opened yet」的成因之一。所以使用者從清單選了一個他沒權限的庫，打開時會出錯，程式要接住，給他一句看得懂的訊息。

`getFirstDatabase` 會不會略過使用者沒權限的庫，官方頁沒有寫，我不會依賴它來過濾。如果清單只想列使用者打得開的庫，得對每個庫 `open()` 一次，伺服器上庫多的時候很慢；我比較常做的是全部列出、選了再開。要用更高的權限列清單或開庫，是 `sessionAsSigner` 的範圍，注意事項見 [sessionAsSigner 那篇](/domino-news/posts/xpages-sessionassigner/)。

類別頁還列了一個可讀寫的屬性 `isHonorShowInOpenDatabaseDialog()`，說明是「Indicates whether the application design property Show in 'Open Application' dialog is honored for a database directory.」它會影響哪些方法的結果，頁面沒有寫；Java 和 LotusScript 的類別頁也沒列它，要用的話請自己先測。

## 官方範例裡兩個別照抄的地方

**一、`getNextDatabase` 頁的範例把下一個庫 recycle 掉了。** 那段迴圈是：

```javascript
db = dir.getNextDatabase();
db.recycle();
db = tmpdb;
```

這裡先把下一個庫指給 `db`，再把它 recycle，最後指派一個沒宣告過的 `tmpdb`。`getFirstDatabase` 頁的同一個範例才是對的寫法：先用 `tmpdb` 接住下一個，再 recycle 目前這個：

```javascript
var tmpdb = dir.getNextDatabase();
db.recycle();
db = tmpdb;
```

**二、`Name` 和 `getClusterName` 頁的範例從 `sessionScope` 取出目錄物件。** 兩個範例都從 `sessionScope.dbdir` 拿出 `NotesDbDirectory` 來用，等於前面有程式把它存進去。[scope 變數那篇](/domino-news/posts/xpages-scope-variables/)整理過，Notes 後端物件不可序列化，存進 scope 會出問題。要記住使用者選了哪台伺服器，存伺服器名稱字串，要用時再 `session.getDbDirectory(name)` 一次。

## 完整範例：資料庫選單

伺服器端 script library 裡：

```javascript
function listDatabasePaths(serverName) {
    var paths = [];
    try {
        var dir:NotesDbDirectory = session.getDbDirectory(serverName);
        var db:NotesDatabase = dir.getFirstDatabase(NotesDbDirectory.DATABASE);
        while (db != null) {
            paths.push(db.getFilePath());          // 關著也能讀
            var tmpdb:NotesDatabase = dir.getNextDatabase();
            db.recycle();
            db = tmpdb;
        }
    } catch (e) {
        // 伺服器不存在或連不上：例外在走訪時才出現
        print("listDatabasePaths: " + e);
        requestScope.status = "無法列出 " + serverName + " 上的資料庫";
    }
    paths.sort();
    return paths;
}
```

XPage 先在 Resources 加入這個 script library，再用下拉選單顯示，選到的路徑存成字串：

```xml
<xp:comboBox id="dbPick" value="#{viewScope.dbPath}">
    <xp:selectItem itemLabel="（請選擇）" itemValue="" />
    <xp:selectItems value="#{javascript:listDatabasePaths('')}" />
</xp:comboBox>
```

使用者選定後，用 `viewScope.dbPath` 這個字串開庫。`openDatabase` 頁寫「An exception occurs if the database cannot be opened.」，庫不存在和沒權限都會走到 catch：

```javascript
if (!viewScope.dbPath) return;     // 還沒選
var db:NotesDatabase;
try {
    db = session.getDbDirectory("").openDatabase(viewScope.dbPath);
} catch (e) {
    requestScope.status = "無法開啟 " + viewScope.dbPath + "（可能不存在，或你沒有權限）";
    return;
}
```

scope 裡只放伺服器名稱和路徑字串，後端物件每次用時再取。伺服器上的庫很多時，`listDatabasePaths` 每次重算會慢，可以把結果陣列（字串）放進 `applicationScope`，定時重算。前提是清單不因使用者而異；`applicationScope` 是全部使用者共用的，不確定的話放 `sessionScope`，或改用 `sessionAsSigner` 列一份大家共用的清單。

## 同類別在其他語言

- **LotusScript**：`NotesDbDirectory`，`GetFirstDatabase` 拿到的庫一樣是關著的，見 [LotusScript 那篇](/domino-news/posts/notes-db-directory/)。
- **Java**：`DbDirectory`，`open*` 系列回的是已開啟的庫，`createDatabase` 建出空白庫，見 [Java 那篇](/domino-news/posts/java-dbdirectory/)。
- **SSJS 這端要記住的**：做清單不必 open；session 是目前使用者，open 要接錯誤；scope 只放字串，不放 `NotesDbDirectory`；官方 `getNextDatabase` 範例的 recycle 順序是錯的。
