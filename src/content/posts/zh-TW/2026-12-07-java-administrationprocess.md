---
title: "Java 的 AdministrationProcess:deleteUser 回來時使用者還沒被刪——它只是排了一筆請求"
description: "你在 Java agent 裡寫「把這 50 個離職者的帳號刪掉」,deleteUser 一瞬間就回一個字串,帳號卻全都還在。這不是 bug:AdministrationProcess 的方法不執行管理動作——每一個都是『Enters a request in the Administration Requests database』,由 server 的 AdminP task 之後才去做。回傳值正好證明:它是『the note ID of an entry created in the Administration Requests database』,是請求的收據、不是結果。這篇講佇列模型、為什麼 moveUserInHierarchy 是兩段式(第二段吃第一段的 note ID)、呼叫前要先設 certifier,以及每個方法都要 unrestricted server access。"
pubDate: 2026-12-07T07:30:00+08:00
lang: zh-TW
slug: java-administrationprocess
tags:
  - "Java"
sources:
  - title: "AdministrationProcess class (Java)(每個方法把請求送進 Administration Requests database)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESADMINISTRATIONPROCESS_CLASS_JAVA.html"
  - title: "deleteUser (AdministrationProcess - Java)(回傳 request note ID、mailfileaction 常數)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DELETEUSER_METHOD_ADMINP_JAVA.html"
  - title: "moveUserInHierarchyComplete (AdministrationProcess - Java)(第二段吃第一段的 request note ID)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MOVEUSERINHIERARCHYCOMPLETE_METHOD_ADMINP_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass: "AdministrationProcess"
apiLang: "java"
cover: "/covers/java-administrationprocess.webp"
coverStyle: "oil-chiaroscuro"
---

你寫一支 Java agent 處理 50 個離職者:跑過名單、對每個呼叫 `deleteUser`。它一秒跑完、每次呼叫都回一個字串,你去查 directory —— 50 個帳號全都還在。沒報任何錯。你做得沒錯。

[`AdministrationProcess`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESADMINISTRATIONPROCESS_CLASS_JAVA.html) 是 Domino 管理程序(administration process)的程式化入口,而它唯一的定義性特徵,正是絆倒每個人的那點:它的方法**不執行管理動作**。用官方自己的話,每一個都是「Enters a request in the Administration Requests database」—— 由 server 的管理程序(AdminP task,也就是管理員熟知的 `admin4.nsf`)之後、照它自己的排程去執行。你那次 `deleteUser` 是把表單歸檔,它沒有刪掉任何人。

這篇講佇列模型、那個證明一切的回傳值、為什麼 `moveUserInHierarchy` 分成兩段,以及所有這些要能動之前必須先設的 certifier。

---

## 佇列模型,以及你拿回的收據

你從 session 建這個物件 ——「To create an AdministrationProcess object, call createAdministrationProcess in Session.」—— 傳入你要歸檔管理請求的那台 server。之後你呼叫的每個方法都歸檔一筆請求。看 class 頁上的方法摘要,形狀大同小異:「Enters a request in the Administration Requests database to...」刪使用者、改群組名、建 replica、recertify 使用者。

回傳值露了餡。從方法頁看,每個都回一個 `String`,就是「The note ID of an entry created in the Administration Requests database」—— 那是張**收據**,你剛建的那筆請求文件的 note ID,不是結果。會認證身分的那幾個方法(改名、搬移階層)還多一種情況:「or an empty string if the certificate authority processes the request.」——CA 代為處理時回空字串;deleteUser 不認證,所以它的回傳沒有這段。它告訴你請求歸檔了,不是動作發生了。(以為回傳值會確認刪除完成,你就整個把這類別讀錯了。)

一個前提先講:「All AdministrationProcess methods require unrestricted server access.」。這是特權等級的 server 自動化;跑它的 ID 在目標 server 上要有那個存取權。

## 證明這件事的兩段式 move

如果佇列模型講得太抽象,`moveUserInHierarchy` 把它變具體,因為這個 API 強迫你把請求的 note ID 跨兩次呼叫帶過去。

```java
AdministrationProcess ap = session.createAdministrationProcess("Mail/Acme");
// 第一段:歸檔搬移請求,拿回它的 note ID
String reqId = ap.moveUserInHierarchyRequest("CN=Jo Lee/O=Acme", "O=AcmeNew");
// ... AdminP 處理第一段、來源 certifier 核准 ...
// 第二段:完成搬移,傳入第一段的 request note ID
ap.moveUserInHierarchyComplete(reqId);
```

`moveUserInHierarchyRequest(username, targetcertifier)` 依官方是「phase 1 of the move.」。它回傳 request note ID —— 同一張收據。[`moveUserInHierarchyComplete`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MOVEUSERINHIERARCHYCOMPLETE_METHOD_ADMINP_JAVA.html) 是「phase 2 of the move.」,它的參數是「The note ID of the previous request to move the user in the hierarchy.」。你是真的把第一段的回傳值餵進第二段 —— 硬證明了回傳值是個請求 handle,而且沒有任何事是即時發生的。(官方還加一個坑:「Do not duplicate the targetcertifier from the moveUserInHierarchyRequest method.」。)

## 呼叫前先設 certifier

任何會建立或重新認證身分的動作都需要 certifier,而且跟 `Registration` 一樣,你是在呼叫方法之前先把它設成屬性。`renameNotesUser` / `moveUserInHierarchy` 的頁面寫明:「The AdministrationProcess properties must specify a certifier.」。

有兩種方式滿足它。要嘛指向一個 certifier ID 檔 —— `CertifierFile` 是「The file specification of the certifier ID file.」(加上 `CertifierPassword`),依它那頁「applies when IsUseCertificateAuthority is false and a certifier is required」—— 要嘛把 `IsUseCertificateAuthority` 設 true,讓 CA 程序處理認證(這正是方法回空字串、而不是 note ID 的那個情況)。先設屬性、再呼叫 —— 跟 `Registration` 同一個節奏。

## 幾個請求本身

兩個你會用到的,連同它們的利邊:

- [`deleteUser`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DELETEUSER_METHOD_ADMINP_JAVA.html) 是 `deleteUser(username, boolean immediate, int mailfileaction, String denygroup)`。`mailfileaction` 是常數 —— `AdministrationProcess.MAILFILE_DELETE_ALL`「deletes the mail file on the user's home server and all replicas」,另有較窄的 `MAILFILE_DELETE_HOME` 和 `MAILFILE_DELETE_NONE`。`immediate` 為 true 會「delete all references to the user in the Domino Directory before issuing an administration process request」。注意這裡**沒有**「把 mail file 交給誰」的參數 —— 轉移 mail file 所有權是另一筆請求(`delegateMailFile`,它「changes the ACLs of the mail file」)。
- `renameNotesUser(username, lastname, firstname, middleinitial, orgunit)`(還有更長的多載)有個值得記的參數慣例:「An empty string means just that. An asterisk (*) means no change.」—— 所以只改姓,你傳新的姓、其餘傳 `*`;傳 `""` 會把欄位清空。而且官方明訂「You must specify at least one of these parameters」(至少要給一個)。

## 同類別在其他語言

同一個管理程序:

- **LotusScript**:`NotesAdministrationProcess`,透過 `session.CreateAdministrationProcess(server)`,一樣的方法、一樣的「歸檔請求 / 回傳 request note ID」模型、一樣的 certifier 屬性,一樣要 unrestricted server access。
- **SSJS / XPages**:管理使用者和 server 不是網頁請求的工作 —— 你不會從 XPages 表單去改名或刪 directory 使用者。這屬於排程或管理觸發的後端 agent,跑在一個有 unrestricted server access 的 ID 底下。
- **Java 專屬的**不是 API(跟 LotusScript 共用),而是場景:一支後端 Java agent 自動化入職/離職、或批次維護 directory,迴圈歸檔 AdminP 請求。它跟 [`Registration`](/domino-news/posts/java-registration/)(建 ID 的那個)天生一對。只要記住那一件事:這些方法是把請求排進佇列、回你一個 note ID —— 真正的工作之後才在 AdminP 裡發生,不是方法回傳的當下。
