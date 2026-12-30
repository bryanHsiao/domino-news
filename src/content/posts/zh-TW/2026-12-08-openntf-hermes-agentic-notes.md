---
title: "Notes 也能 agentic?Hermes 用一個 OSGi plugin 把 Notes/Domino 接進 AI agent"
description: "有人說 Notes 這種老系統跟 AI agent 沾不上邊。Heiko Voigt 跟 Serdar Basegmez 在 2026 年的 Let's Connect 上示範了相反的做法:一個 OSGi plugin 把 HCL Notes Client 的環境包成本機的 MCP Server 加 REST API,讓 Hermes Agent 以自己的 Notes ID、照標準 ACL 去讀信、排程、呼叫既有的 LotusScript Agent。整套在本機跑、沒有雲端 LLM。這篇整理它的架構、幾個 demo,以及為什麼「把 agent 接進 Domino」對手上還有一堆 NSF 商業邏輯的人是務實的。"
pubDate: 2026-12-08T07:30:00+08:00
lang: zh-TW
slug: openntf-hermes-agentic-notes
tags:
  - "Notes Client"
  - "AI"
  - "Community"
sources:
  - title: "Who says HCL Notes can't be agentic? Let Hermes Agent be your Notes-Butler! — Let's Connect 2026 投影片(Serdar Basegmez / SpeakerDeck)"
    url: "https://speakerdeck.com/sbasegmez/lets-connect-2026-who-says-hcl-notes-cant-be-agentic-let-hermes-be-your-notes-butler"
  - title: "Our presentation from Let's Connect — Heiko Voigt(含投影片 PDF 下載)"
    url: "https://heikos-blog.ghost.io/our-presentation-from-lets-connect/"
  - title: "OpenNTF Webinars(錄影彙整頁)"
    url: "https://www.openntf.org/webinars"
  - title: "Model Context Protocol — 官方規格站"
    url: "https://modelcontextprotocol.io/"
relatedJava: []
relatedSsjs: []
cover: "/covers/openntf-hermes-agentic-notes.webp"
coverStyle: "photoreal-3d"
---

你手上有一套跑了十幾年的 Domino 應用:請假單、報價、簽核,全是 NSF 加一堆 LotusScript Agent。現在滿街都在講 AI agent 自動幫你做事,你心裡大概有個預設——那是給新系統玩的,Notes 這種東西沾不上邊。

2026 年 10 月的 Let's Connect(Oslo 20 號、Stockholm 22 號),[Heiko Voigt 跟 Serdar Basegmez 的這場](https://speakerdeck.com/sbasegmez/lets-connect-2026-who-says-hcl-notes-cant-be-agentic-let-hermes-be-your-notes-butler)就是衝著這個預設來的:標題直接問「有人說 HCL Notes 不能 agentic?」,然後把一個 AI agent 接進 Notes,讓它讀信、排程、跑你既有的商業邏輯。

重點不是「又一個 AI demo」,而是那個接法——它尊重 Notes 原本的安全模型,也沒要你把資料搬去雲端。這篇把架構跟幾個 demo 整理下來。

---

## 重點摘要

- 核心是一個給 HCL Notes Client 的 **OSGi plugin**,它對外開一個**本機的 MCP Server[^mcp] 加 REST API**,用當下登入的 user id 存取 Notes/Domino 環境。
- Agent 這端用的是 **Hermes Agent**[^agent]。它**有自己的 Notes ID**,所以它能碰什麼、不能碰什麼,是走**標準 ACL** 管的——不是另外開一個後門。
- plugin 定了一個擴充點:把既有的 **LotusScript Agent** 包成 agent 的 skill,資料用 JSON 進出。你不用重寫商業邏輯,舊 agent 直接變工具。
- 整套在本機跑:**Ollama** 跑本地 LLM[^llm]、Notes Client、plugin,連 LLM 都不出機器。示範裡沒有任何雲端 LLM、SaaS 或 hosting。
- 一樣能部署到 Domino Server——搭 OIDC 認證。
- Demo 做了三件事:自動處理行事曆邀請、把 NSF 進來的 sensor 資料畫成圖推到 Mattermost、以及一個「低於門檻才示警」的排程 watchdog。

---

## 架構:plugin 是橋,ACL 是閘

先把名詞分清楚。**Agent** 指的是那個會跟你對話、靠 LLM 拆解任務、再用各種工具把任務做完、還會把做法記下來供下次用的東西。這場用的是 Hermes Agent,講者挑它的理由是它的**學習與持久化**——學到的新 skill 跟知識會自己留著給之後的 session 用。

真正讓 Notes 這端接得上的,是他們寫的那個 **OSGi plugin**。它做的事,照投影片的原話是:

> Offers a local MCP Server and a local REST-API accessing the HCL Notes/Domino Environment with the currently active user id

拆開看有三層意思:

1. **它跑在你的 Notes Client 裡**,用的是你當下登入的 user id。不是另起一個服務帳號亂跑。
2. **它把那個 REST API 再包一層成 MCP Server**,這樣 agent 才有一個標準化的介面去呼叫。MCP 是現在 agent 跟外部工具溝通的通用協定,包成 MCP 等於讓任何支援 MCP 的 agent 都接得上,而不是綁死 Hermes。
3. **Hermes Agent 有自己的 Notes ID**,存取「透過標準 ACL 管理」。這句話是整套設計最關鍵的地方:agent 不是以「你」的身分為所欲為,它是一個有身分、有 ACL 限制的角色。要它只能讀某幾個 DB、不能刪東西,就照你本來設 ACL 的方式設——Notes 的 **Readers / Authors 欄位**跟 ACL 這些你用了二十年的東西,在這裡原封不動地繼續當權限閘門。

第四層是給開發者的:plugin 定義了一個擴充點,**把 N/D 的商業邏輯用很簡單的方式暴露出來——呼叫 LotusScript Agent,資料用 JSON 交換**。意思是你那些跑了十年的 LotusScript Agent 不用動,包一下就成了 agent 可以呼叫的 skill。這點很實際,下面 demo 會看到。

這套[不只能在 client 跑,在 Domino Server 上也行](https://heikos-blog.ghost.io/our-presentation-from-lets-connect/)——搭配 OIDC 認證。

## 為什麼要讓 agent 碰 Notes/Domino

這題值得停一下,因為它決定了這整件事是不是只是炫技。講者給的理由很 Domino:

- **Notes/Domino 本來就提供協作服務**——E-Mail、行事曆這些,agent 可以直接拿來用,不用自己重做一套。
- **既有的應用邏輯可以被重用**:讀 DB、填表單、產報表,這些你早就寫好了,agent 只是多了一個會自己判斷何時該呼叫它們的使用者。
- **Domino 的安全模型是資產不是包袱**:細到文件層級的存取控制,正好拿來當 agent 的護欄。把邏輯包成 skill 時,安全邊界是現成的。

換句話說,對一個資料跟邏輯都還鎖在 Domino 裡的組織來說,「接 agent」不是打掉重練,是在既有資產上面加一層自動化。這跟本站之前談 [Domino IQ 把推論引擎搬進伺服器](/domino-news/posts/domino-iq/)、或 [RAG 怎麼接自家資料](/domino-news/posts/openntf-domino-iq-rag-webinar/)是同一個方向:AI 往資料走,而不是把資料往 AI 搬。

## Demo 在做什麼

示範全在一台 Mac Studio 上、用 Ollama 跑本地模型,刻意做到「全本機」。三個情境:

**一、行事曆代理人。** Hermes 讀收件匣裡的新會議邀請、查你那個時段有沒有空、然後自動接受或婉拒。背後是三個 LotusScript Agent——`FindFreetime`、`ReadInvitations`、`ActOnInvitation`——各自包成 MCP 工具給 agent 呼叫。這就是上面講的「舊 agent 變 skill」的具體樣子:PIM 邏輯你本來就有,agent 只是學會在對的時機叫它們。

**二、Sensor 資料 → 圖表。** 外部 stream 把 sensor 資料寫進一個 NSF,Hermes 讀出來、產一張圖、貼到 Mattermost 頻道。

**三、門檻 watchdog。** 同一批 sensor 資料,Hermes 建了一個排程工作:每天 8:00 到 23:00 每小時跑一次,讀最新一筆,濕度低於 9% 就往 Mattermost 丟一句「該澆水了」。這個 demo 有個細節值得抄:它是**邊緣觸發(edge-triggered)**加一個 state file——一個乾燥週期只示警一次,等感測器回到 9% 以上才重置,不然你一天會收到 16 次一模一樣的警告。這種「怎麼不洗版」的細節,是真的跑過才會做出來的,不是投影片漂亮話。

## 這對 Domino 開發者的意義

講者最後把想像空間打開:把商業應用的 transaction 暴露給 Hermes(讀詢價信 → 湊料號 → 生報價 → 丟進草稿匣等你審)、從外部系統經 API 讀資料進來建 Notes 文件、把 Domino Web DB 的訂單推去 SAP、分析 Domino Log 自動處理、甚至**用 DXL 讀寫設計元件**。

這些清單本身是展望、不是已經做完的功能,聽的時候要分清楚。但底層那個模式是扎實的:**agent 透過 MCP 呼叫一個有 ACL 把關的 REST 介面,而那個介面後面接的是你早就寫好的 LotusScript Agent。** 你手上每一個還在服役的 NSF,都是這個模式的潛在 skill 來源。

要不要現在就上生產,是另一回事——這是一場社群示範,不是 HCL 的官方產品。但它把「Notes 太老、碰不了 AI」這個預設,相當具體地推翻了。完整錄影之後會上 [OpenNTF 的 webinars 頁](https://www.openntf.org/webinars);2026 年 11 月底他們還做了一場更長的 OpenNTF webinar 深入同一主題。

[^mcp]: MCP(Model Context Protocol):一套讓 AI agent 跟外部工具、資料源溝通的開放協定,把「工具」標準化成 agent 能呼叫的介面。包成 MCP Server 的好處是任何支援 MCP 的 agent 都接得上,不綁單一廠商。
[^agent]: AI agent:會跟使用者對話、靠 LLM 拆解並規劃任務、再用手上的工具逐步完成、並把過程與結果記下來供後續使用的程式。Hermes Agent 是這場示範選用的 agent 實作。
[^llm]: LLM(Large Language Model,大型語言模型):agent 用來理解指令、拆解任務的模型。這場用 Ollama 在本機跑,資料不出機器。
