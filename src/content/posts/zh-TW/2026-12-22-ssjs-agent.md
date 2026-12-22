---
title: "從 SSJS 觸發既有 agent:要狀態用 runOnServer 回 int,run 回 void;參數靠 ParameterDocID 傳"
description: "想在 XPages 後端用 SSJS 觸發一支既有的 Domino agent(重用後端邏輯),靠 NotesAgent 這個類別,用 database.getAgent(name) 取。這篇講幾個會絆人的點:run() 回 void(拿不到成功與否),runOnServer() 回 int(0 代表成功);官方對 run() 描述的是 Notes client / IIOP 情境,要在伺服器端跑、又要知道結果,該用 runOnServer;傳給 agent 的參數不是直接塞一份記憶體文件,而是給一個 note ID、進到 agent 的 ParameterDocID;還有 getAgents 只回 shared agent 且 database 要開著、getAgent 對你無權的私有 agent 回 null。"
pubDate: 2026-12-22T07:30:00+08:00
lang: zh-TW
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-agent
sources:
  - title: "NotesAgent (JavaScript)(Represents an agent、getAgent / getAgents 取得、OnBehalfOf 為執行身分)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent.html"
  - title: "run (NotesAgent - JavaScript)(run() / run(noteID)、回 void、noteID 進 ParameterDocID、不能遞迴)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent_run.html"
  - title: "runOnServer (NotesAgent - JavaScript)(回 int、0 = success、Runs the agent on the computer containing the database)— HCL Domino 14.5 Designer Help(官方)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent_runOnServer.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "Agent"
apiLang: "ssjs"
cover: "/covers/ssjs-agent.webp"
coverStyle: "collage"
---

你有一支寫好的 agent——可能是算彙總、產報表、或跑一批資料清理——現在想在 XPages 按個按鈕就觸發它,不想把那套邏輯在 SSJS 裡重寫一遍。`NotesAgent` 讓你從 SSJS 拿到那支 agent 並叫它跑。

會卡住的地方有兩個:一是**有兩個長很像的方法** `run` 和 `runOnServer`,回傳值和「在哪裡跑」都不一樣,選錯你連「成功了沒」都拿不到;二是**傳參數的方式不直覺**——不是把一份記憶體裡的文件塞給它,而是給一個 note ID,agent 從自己的 `ParameterDocID` 去讀。這篇把這兩件事,還有取得 agent 的幾個邊界,講清楚。

---

## 重點摘要

- **取得**:[`NotesAgent`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent.html) 官方「Represents an agent.」,用 `database.getAgent(name)` 取一支;`database.getAgents()` 取全部。注意 `getAgents` **只回 shared agent**,且 database 要開著;`getAgent` 若那是別人的私有 agent、你不是 owner,回 `null`。
- **招牌坑:`run` 回 void、`runOnServer` 回 int。** [`run()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent_run.html) 回 `void`——跑完你拿不到成功與否。[`runOnServer()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent_runOnServer.html) 回 `int`,官方「Status of the operation, where 0 indicates success.」。要判斷結果,用 `runOnServer`。
- **要在伺服器端跑,用 `runOnServer`。** 官方對 `run` 的描述是 Notes client 與遠端(IIOP)情境;`runOnServer` 則「Runs the agent on the computer containing the database.」。XPages 後端跑在伺服器上、而且你通常想要那個狀態碼——所以觸發既有 agent 的預設選擇是 `runOnServer`。
- **傳參數靠 note ID → ParameterDocID。** 兩個方法都可收一個 `noteID`;官方:「This value is passed to the ParameterDocID property of the called agent.」被叫的 agent 用 `getParameterDocID()` 讀回。不是把記憶體文件直接交給它。
- **run 的幾條限制**:不能遞迴呼叫自己、使用者無法跟被叫的 agent 互動、它的輸出進 Domino log、也不能 debug。
- **執行身分**:`OnBehalfOf` 屬性官方「Name of the user under whose identity the agent runs.」;`runOnServer` 若由 Notes client 觸發,「security is through the signer of the agent」。

---

## 取得:getAgent / getAgents 的兩個邊界

```javascript
var agent:NotesAgent = database.getAgent("Daily Summary");
if (agent != null) {
    // 跑它
}
```

兩個邊界先講清楚,因為它們會讓你拿到 `null` 或漏掉 agent:

- `getAgent(name)` 回那支名字相符的 agent;但官方 Usage 說,若那是一支私有 agent、而目前使用者不是它的 owner,回 `null`。所以永遠要判 `null`。
- `getAgents()` 回一個 `java.util.Vector`,但「The return vector includes only shared agents.」——**私有 agent 不在內**;而且「The database must be open to use this property.」。

## 招牌坑:run 和 runOnServer 不一樣

這兩個方法名字像、都「叫 agent 跑」,但差別是實打實的:

| | `run([noteID])` | `runOnServer([noteID])` |
|---|---|---|
| 回傳 | `void`(沒有狀態) | `int`,`0` = 成功 |
| 官方定位 | Notes client / 遠端 IIOP 情境 | 「Runs the agent on the computer containing the database.」 |

`run` 的官方描述是:本機 Notes client 操作時,agent 在「處理這個 XPage 的那台電腦」上的 Notes client 跑;遠端(IIOP)時在處理遠端呼叫的伺服器跑——並明寫「See runOnServer to do otherwise.」。它回 `void`,你跑完**拿不到**任何成功 / 失敗資訊。

`runOnServer` 則明確「在含有這個 database 的那台電腦(伺服器)上跑」,而且回一個 `int` 狀態碼、`0` 代表成功。對「XPages 後端按鈕觸發一支伺服器上的 agent、而且想知道它跑成功沒」這個最常見的情境,`runOnServer` 是對的選擇。

(官方也說:對一個**本機** database,`runOnServer` 的行為就跟 `run` 一樣——兩者真正分道揚鑣是在 database 位於遠端時。但你在 XPages 後端要的就是那個狀態碼,所以還是 `runOnServer`。)

## 招牌坑:參數不是塞文件,是給 note ID

你可能想「我要讓 agent 處理某份文件,把 doc 傳進去」。API 不是這樣設計的。`run` / `runOnServer` 可收一個 `noteID` 字串,官方:「This value is passed to the ParameterDocID property of the called agent.」——你傳的是一份文件的 **note ID**,它進到被叫 agent 的 `ParameterDocID`,agent 端用 `getParameterDocID()` 把那個 note ID 讀回來、再自己去開那份文件。

```javascript
var agent:NotesAgent = database.getAgent("Process Order");
if (agent != null) {
    var status = agent.runOnServer(doc.getNoteID());   // 傳 note ID
    if (status == 0) {
        print("agent 跑完,成功");
    } else {
        print("agent 回傳非 0:" + status);
    }
}
```

agent 那端大致是:

```javascript
// 被叫的 agent 裡
var pid = agentContext.getCurrentAgent().getParameterDocID();
var target = database.getDocumentByID(pid);   // 用 note ID 開文件
```

note ID 是資料庫內的識別碼(不是 UNID),所以這個傳遞只在同一個 database 內有意義。

## 幾條 run 的限制

官方對 `run` 列了幾條別忽略的限制:**不能遞迴**(agent 不能叫自己)、**使用者無法跟被叫的 agent 直接互動**(它不是前景操作)、**它的輸出(print 等)進 Domino log**、而且**不能 debug**。這些在「用 SSJS 觸發一支背景 agent」時都成立:你不會在畫面上看到它的 print,要去伺服器 log 找。

## 同類別在其他語言

`NotesAgent` 是後端類別,三語言共用:

- **LotusScript**:`NotesAgent`,`Run` / `RunOnServer`(PascalCase);`RunOnServer` 同樣回狀態碼、`Run` 的定位也是 client 端。
- **Java**:同樣 `run`(void)/ `runOnServer`(int);差別是後端 Java 要自己 recycle、方法 `throws NotesException`。
- **SSJS 這端要記住的**:伺服器端觸發、要狀態就用 `runOnServer`;參數走 note ID → `ParameterDocID`;`getAgent` 記得判 `null`、`getAgents` 只給 shared。
