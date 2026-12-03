---
title: "Java 的 Replication:getReplicationInfo 拿到的是設定,改完不 save() 就白改"
description: "Java agent 要用程式調一個資料庫的複寫設定——把封存副本停掉複寫、設 90 天 cutoff-delete、切出只複寫到某台 server 的 selective replication。db.getReplicationInfo() 給你一個帶滿旋鈕的 Replication 物件。兩個會踩的:它是設定物件、不是觸發器——改它不會複寫任何東西(那是 db.replicate());而且你改的東西不呼叫 save() 就不會持久化,官方說『your changes are lost.』。selective replication 更坑:ReplicationEntry 有自己的 save()、跟 Replication 的不同——『You call save for ReplicationEntry not Replication.』。這篇講屬性巡禮、兩個 save(),以及 CutoffInterval / CutoffDate 的關係。"
pubDate: 2026-12-04T07:30:00+08:00
lang: zh-TW
slug: java-replication
tags:
  - "Java"
sources:
  - title: "Replication class (Java)(資料庫的複寫設定、不 Save 改動就遺失)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESREPLICATION_CLASS_JAVA.html"
  - title: "save (Replication - Java)(關庫前沒 save 就遺失改動)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SAVE_METHOD_REPLICATION_JAVA.html"
  - title: "ReplicationEntry class (Java)(選擇性複寫、有自己的 save)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESREPLICATIONENTRY_CLASS_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass: "Replication"
apiLang: "java"
cover: "/covers/java-replication.webp"
coverStyle: "ukiyo-e"
---

Java agent 要用程式調一個資料庫的複寫設定:把封存副本停掉複寫、設 90 天 cutoff-delete 讓舊文件自己清掉、或切出 selective replication 讓資料庫只有一部分流到某台 server。[`db.getReplicationInfo()`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESREPLICATION_CLASS_JAVA.html) 給你一個 `Replication` 物件 —— 官方「Represents the replication settings of a database.」—— 上面有以上每一個旋鈕。

兩個會踩的,而且都是靜靜失敗那種。第一,它是**設定**物件、不是觸發器 —— 改它不會複寫任何東西(真正做複寫是 `db.replicate()`)。第二,也是會燒掉你一個下午的那個:**你改的東西不呼叫 `save()` 就不會持久化**。官方講得很直接 ——「If you do not call Save, your changes are lost.」。

而 selective replication 還多一個容易漏掉的轉折:`ReplicationEntry` 有**自己的** `save()`、跟 `Replication` 的是分開的。這篇講設定巡禮、兩個 `save()`,以及那一組要搞清楚的屬性關係。

---

## 它是設定物件,不是觸發器

`getReplicationInfo` 給你的是*設定*。讀它或寫它,永遠不會在副本之間搬動任何一份文件。class 描述就是這句:「Represents the replication settings of a database.」。真的要複寫發生,那是另一個方法 —— `db.replicate()`,官方描述「Replicates a local database with its replica(s) on a server.」。

所以心智模型是:`getReplicationInfo()` → 調旋鈕 → 把旋鈕 `save()`;而如果你要它現在跑,另外呼叫 `replicate()`。把兩者混在一起 —— 以為 `getReplicationInfo().setDisabled(false)` 會啟動一次複寫 —— 是搞錯類別了。

## 那個會燒掉一個下午的規則:save() 否則白改

`Replication` 上每一個 read-write 屬性,在你 commit 之前都只放在記憶體裡。class 的 Usage 註記:「After setting a read-write property, you must call Save for the changes to take effect.」。而 [`save()`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SAVE_METHOD_REPLICATION_JAVA.html) 那頁把失敗模式寫明:「If you don't call save before closing the database, any changes to the replication properties are lost.」。

```java
Replication rep = db.getReplicationInfo();
rep.setDisabled(true);        // 封存副本:停止複寫
rep.setCutoffDelete(true);
rep.setCutoffInterval(90);    // 清掉超過 90 天的文件
rep.save();                   // ← 沒這行,上面三行等於什麼都沒做
```

不報錯、不警告 —— 漏了 `save()`,你的 agent 跑得乾乾淨淨、什麼也沒改。這跟 `Registration`、`Newsletter` 各自的坑是同一種:物件是個暫存區,commit 要明寫。

## 屬性巡禮

你最常動的旋鈕(列 Java 存取器;多數是 `is*`/`set*` 的 boolean):

- `CutoffInterval` —— `long`,「Number of days after which documents are automatically deleted if isCutoffDelete is in effect.」。注意是 `long`,不是 `int`。
- `IsCutoffDelete` ——「Indicates whether documents that are older than the cutoff date should be automatically deleted.」。這是讓 `CutoffInterval` 真正生效的開關。
- `CutoffDate` —— **唯讀**,一個 `DateTime`:「Today's date minus the cutoff interval.」。還有那個眉角:「This property is null if isCutoffDelete is false.」。你不是設日期,而是設*間隔*和那個 flag,日期是算出來的。沒開 `IsCutoffDelete` 就讀 `CutoffDate`,拿到的是 null。
- `IsDisabled` ——「Indicates whether replication is disabled.」。封存副本的開關。
- `IsIgnoreDeletes` ——「whether outgoing deletions should not be replicated to other databases.」(別把我的刪除推出去)
- `IsIgnoreDestDeletes` ——「whether incoming deletions should not be replicated to the current database.」(別讓別人的刪除移走我的文件)—— 兩個刪除 flag 方向相反,讀的時候要看仔細。
- `DontSendLocalSecurityUpdates` ——「whether local security (encryption) updates are sent.」。注意這個是 `get`/`set`、**不是** `is`,而且「new with Release 6.5.」。
- `Priority` —— 一個 `int`,用常數 `Replication.CNOTES_REPLCONST_PRIORITYHIGH` / `PRIORITYMED` / `PRIORITYLOW` 設(還有 `PRIORITYNOTSET`,官方註記「obsolete in Release 5.0.1」)。拿具名常數去比,別寫字面數值。

`CutoffInterval` / `IsCutoffDelete` / `CutoffDate` 這組是最多人搞混的地方:你設**間隔**(天數)、把 **IsCutoffDelete** 打開;`CutoffDate` 就幫你算出來,flag 關著時它是 null。

## 選擇性複寫:存的是 ReplicationEntry、不是 Replication

要讓資料庫只有一部分複寫到某台 server,你操作的是 `ReplicationEntry` ——「Represents the replication settings for a pair of servers in a database.」。透過 `Replication.getEntry(source, destination[, createflag])` 取得或建立:

```java
Replication rep = db.getReplicationInfo();
String ANY = "-";                               // 「A hyphen (-) means any server.」
ReplicationEntry re = rep.getEntry(ANY, ANY, false);   // false = 沒有就回 null
if (re == null) re = rep.getEntry(ANY, ANY, true);     // true = 建一個
re.setFormula("SELECT Form = \"Invoice\"");     // 預設是 "@All"
re.save();                                      // ← ReplicationEntry 自己的 save()
```

`createflag` 是「true to create a new entry if the entry does not exist」/「false (default) to return null if the entry does not exist.」。[`ReplicationEntry`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESREPLICATIONENTRY_CLASS_JAVA.html) 帶 `Formula`(「The replication formula」,預設 "@All",而且「must be a valid replication formula」)、`Source` / `Destination`(都唯讀)、`IsIncludeDocuments` / `IsIncludeForms` / `IsIncludeAgents` / `IsIncludeACL` / `IsIncludeFormulas` 這些開關,以及 `Views`。

那個抓到每個人的轉折:entry 有自己的 `save()`,官方直說 ——「You call save for ReplicationEntry not Replication.」。所以設完 `ReplicationEntry` 的 formula,你呼叫的是 `re.save()`,**不是** `rep.save()`。兩個兄弟物件、兩次各自獨立的 commit。

## 同類別在其他語言

同一組複寫設定:

- **LotusScript**:`NotesReplication`(透過 `db.ReplicationInfo`)和 `NotesReplicationEntry`,一樣的 `CutoffInterval` / `CutoffDelete` / `Disabled` / `Priority`、一樣的 `Save` 否則白改、一樣「entry 存自己」的分裂。不用 recycle。
- **SSJS / XPages**:沒有理由從 XPages 請求去動複寫設定 —— 這是 server / 管理的事,從排程 agent 或管理工具跑,不是網頁表單。(網頁層不會去管一個 NSF 怎麼複寫。)
- **Java 專屬的**不是 API(跟 LotusScript 共用),而是場景:一支排程 Java agent 把一組資料庫的複寫設定統一、或用程式建 selective replication。只要記住那兩個規則:設定用 `Replication.save()`、selective replication 的 entry 用 `ReplicationEntry.save()` —— 而且在那個 `save()` 之前,一切都還沒生效。
