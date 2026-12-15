---
slug: ssjs-agent
title: "SSJS 觸發既有 agent:runOnServer 回 int(0=成功),run 回 void;參數走 ParameterDocID"
lang: zh-TW · en
pubDate: 2026-12-22T07:30:00+08:00
tags: ["XPages", "SSJS"]
status: staged
requester: 使用者（12/15–22 技術文排程，第 7 篇）
author_model: Opus 4.8
review_model: general-purpose 獨立 fact-check subagent（Opus 4.8，WebFetch-only，重抓官方 JS reference）
review_result: "VERDICT PASS：8 條 load-bearing 全 verbatim 確認（run void / runOnServer int 0=成功、run 的 Notes-client/IIOP 定位、ParameterDocID、getAgents 僅 shared+DB 要開、getAgent private 回 null、run 四限制、OnBehalfOf / signer）;對抗性查核確認未宣稱 run() 在 server 端會失敗"
created: 2026-12-21
updated: 2026-12-21
---

# Research trail — ssjs-agent (2026-12-22)

**Topic**: 從 XPages SSJS 觸發既有 agent(重用後端邏輯)。點亮 `/map/` 的 Agent(SSJS 旗)。
招牌坑:`run()` 回 void(拿不到成功與否)、`runOnServer()` 回 int(0=成功);文件把 run 定位在
Notes client / IIOP,要在 server 跑且知道結果用 runOnServer;參數不是記憶體文件、是 note ID
→ 落到 agent 的 `ParameterDocID`;getAgents 只回 shared + DB 要開、getAgent 對非自己的 private
回 null。

## 研究來源

- **WebFetch**（JS /reference/ 頁,全驗非 404）:r_domino_Agent.html、r_domino_Agent_run.html、
  r_domino_Agent_runOnServer.html、r_domino_Database_getAgent.html、
  r_domino_Database_Agents.html(getAgents JS 頁已知 soft-404,改用 Database Agents 屬性頁)。
  關鍵 verbatim:`run() : void` / `runOnServer() : int`「Status of the operation, where 0
  indicates success.」、run 的「For local Notes client operations…」「For remote (IIOP)…」
  「See runOnServer to do otherwise.」、runOnServer「Runs the agent on the computer containing
  the database.」、「This value is passed to the ParameterDocID property of the called agent.」、
  「The return vector includes only shared agents.」「The database must be open to use this
  property.」、getAgent 對 private 非 owner 回 null、run 四限制(no recursion / no user
  interaction / output to Domino log / cannot debug)、OnBehalfOf「Name of the user under whose
  identity the agent runs.」、runOnServer「security is through the signer of the agent.」。
- **矛盾/歸屬檢查**:誠實度重點——文件只說 run 以 Notes-client/IIOP 描述,**沒說** run 在 server
  端「會失敗/被禁」。文章據此定位 runOnServer 為「要在 DB 的 server 跑且要狀態碼」的選擇,未宣稱
  run 失敗。reviewer 對抗性確認此框架公允。

## 獨立審查 (review)

- reviewer 模型:general-purpose 獨立 fact-check subagent（Opus 4.8；WebFetch-only；重抓 5 頁,
  對抗性查核回傳型別、未過度宣稱 run server 端行為、ParameterDocID）
- VERDICT：PASS
- 抓到的問題:無 BLOCKER / minor。8 條全 verbatim 確認(見上)。
- [nit] `getParameterDocID()`(讀取端 getter)未在所連 5 頁獨立出現(屬 ParameterDocID 屬性的
  標準 getter、低風險);run 頁用「The value is passed…」、runOnServer 頁用「This value is
  passed…」——實質相同。

## 查證 checklist

- [x] WebFetch 官方 JS 頁（全非 404;getAgents 走 Database Agents 屬性頁避 soft-404）
- [x] 交叉驗證(未宣稱 run server 端失敗、ParameterDocID 非記憶體文件交接)
- [x] 所有 URL 非 404
- [x] inline-link diversity（zh/en 各 3 條、3 不重複 URL、各 33%）
- [x] build 通過（temp 複製進 posts/ 驗，再移回）
- [x] humanizer-zh-tw（破折號正常；無 AI 詞彙群聚）
- [x] 獨立審查（pipeline 第 6 步；VERDICT PASS）

## 標題候選

- [汰除] 泛稱:`SSJS 跑 agent:run 與 runOnServer` — 沒點回傳型別坑
- [選定] 回傳型別 + 參數坑:`SSJS 觸發既有 agent:用 runOnServer 拿狀態碼(run 回 void),參數走 ParameterDocID`
  — 點出兩個最會踩的點(拿不到狀態 / 參數不是直接交文件)。
  en:`Triggering an existing agent from SSJS: use runOnServer for a status int (run returns void), and parameters go through ParameterDocID`

## 異動日誌

- 2026-12-21 建檔 / 研究(JS reference 5 頁)/ 雙語稿 / humanizer / 標題 /
  獨立審查(Opus 4.8 WebFetch-only,PASS)/ 進 _pending —— 本 session
- 2026-12-15 發布日順延一天(使用者要求,12/16 改發遊戲文與 HashPassword 文)
