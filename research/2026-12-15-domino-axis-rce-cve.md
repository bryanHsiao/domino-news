---
slug: domino-axis-rce-cve
title: "Domino 的 Apache Axis RCE(CVE-2026-90436):9.8 上游 / 8.1 in-context / 預設不暴露"
lang: zh-TW · en
pubDate: 2026-12-15T07:30:00+08:00
tags: ["Domino Server", "Security", "Admin", "News"]
status: published (Path B，直接進 posts/，同日發)
requester: 使用者（貼 HCL KB0135975，「中鏢… CVSS 9.8 affects Domino」「我想寫關於這篇消息」；追問「只有跑自訂 axis web service 才中是什麼意思，第三方 HCL 怎會莫名發布？請查證」「若是真的查證後就發」）
author_model: Opus 4.8
review_model: 新聞稿（非 class 深文），未走深文的獨立審查硬性 gate；改以主源逐字 + 兩次獨立 WebFetch 查證 + 多方佐證（見下）
review_result: "主源官方 KB 用內建瀏覽器 render 後逐字取得（SPA，伺服器端抓不到）;keystone 證據『lotus.domino.axis.AxisFault 繼承』經獨立 WebFetch 在 HCL 10.0.1 官方頁 verbatim 確認;CVE 分數/機制/在野利用多方（CISA KEV + 多家資安廠）佐證一致"
created: 2026-12-15
updated: 2026-12-15
---

# Research trail — domino-axis-rce-cve (2026-12-15)

**Topic**: 新聞——HCL KB0135975 把 Domino 列為受 CVE-2026-90436（Apache Axis 1.x SOAP Fault
反序列化 RCE）影響。切角走**誠實版**（使用者下的題是「CVSS 9.8 affects Domino」,但要看懂
9.8 是上游、Domino in-context 是 8.1、且預設不暴露）。這是新聞稿、不是 class 深文,
不設 coversClass/apiLang,不走 coverage/NotebookLM 選題。

## 使用者的關鍵追問（寫稿前必須查證）

> 「只有跑自訂 axis web service 才中是什麼意思？第三方 HCL 怎會莫名發布？請查證。」
> 「若是真的查證後就發。」

→ 查證結論（寫進文章「為什麼是 HCL 在發」「你到底暴露了沒」兩節）：
- Apache Axis 1.x **就是 Domino「Web Service (provider)」設計元件底層的 SOAP 引擎**。開發者在
  Designer 建 provider、部署進 NSF,才會開出跑在 Axis 上的 SOAP endpoint。原廠 Domino 預設不開
  → 「not exposed out of the box」。HCL 打包了 Axis、服務自家 web service 功能,故由 HCL PSIRT
  修自己那份、以 Domino fixpack 出貨（標準內嵌元件漏洞處理）。
- 「莫名」的疑慮因此化解:不是隨機第三方,是 Domino 自家功能的引擎。

## 研究來源與查證

- **主源（官方 KB0135975）**:頁面是 ServiceNow SPA,伺服器端 fetch 只拿到 title。改用**內建
  瀏覽器 render 後逐字取得全文**（get_page_text）。逐字關鍵事實:
  - 「The issue is not exposed out of the box.」「Customer deployments of Domino containing
    custom web services based NSF applications can expose this vulnerability.」
  - 機制:SOAP `<Fault>` 帶 `<detail><exceptionName>` → Axis 載入該類別,若又帶 String
    `<data>` → 透過 String 建構子實例化,**在確認是否為 AxisFault 之前**;「Loading alone runs
    the class's static initializer.」「parsed while the engine resolves the target service,
    before any per-service handler chain runs」→ 服務上的 auth handler 擋不住。
  - 分數:上游 **9.8** `CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H`;**Updated in-context
    8.1** `CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:H`（差 AC:L→AC:H）。
  - 影響:Domino 12/14/14.5/14.5.1（更早可能也中）。修:14.5.1 FP2、14.0 FP5 IF1、
    12.0.2 FP8 IF1 以後;更早版本 KB0136008。Workaround: None。SPR #EPORDZRTZB。
  - Axis 1.x 到 1.4 全中、EOL、上游不出 1.x 修正版,建議遷 Axis2 或套 patch commit
    （apache/axis-axis1-java commit 41f3b4e…）。
  - 日期:初發 2026-12-10、12-11 補 in-context 分數、12-14 補早期版本修法;讀取時「updated 7h ago」。
- **Keystone 證據獨立查證**（web-fetch agent,HCL 10.0.1 官方 Designer 頁 H_WEB_SERVICES_APIS）:
  Java `Fault` 類別原文 **「extends lotus.domino.axis.AxisFault (abstract class as of Domino
  Designer 8.0)」** → verbatim 確認「Axis 程式碼收進 Domino 命名空間」的痕跡。**分寸**:官方頁
  沒有一句字面寫「Apache Axis 是 SOAP 引擎」,那層是從 package 名 + KB 公告點名合推;文章已把
  package 名定位成「痕跡/fingerprint」佐證、未宣稱官方這樣說。
- **CVE 多方佐證**（WebSearch extended）:9.8 一致（CISA Vulnrichment）、機制一致、**已在野利用 +
  CISA KEV**（打的是其他 Axis 1.x 產品如 Confluence / N-central,**非** Domino 專屬;文章據此寫
  「沒有針對 Domino 的在野報告,但同引擎該趁早補」,未誇大成 Domino 被打）。

## 矛盾 / 誠實度檢查

- 標題不跟隨使用者「9.8 affects Domino」的驚嚇框架:明寫 9.8=上游、Domino in-context=8.1、
  預設不暴露。符合站上「不驚嚇語言、不過度承諾」（把「兩個致命點」改「關鍵點」、en「fatal」→中性）。
- 在野利用只掛在「其他 Axis 產品」,未暗示 Domino 已被打。
- in-context 8.1 的 AC:H 理由（需 classpath 上有合適 gadget 類別等條件）據 KB 重算向量說明,未自創。

## 查證 checklist

- [x] 主源官方 KB 逐字（內建瀏覽器 render SPA 後取得;非 404）
- [x] keystone 證據（lotus.domino.axis.AxisFault）獨立 WebFetch verbatim 確認
- [x] CVE 分數/機制/在野利用多方佐證一致
- [x] 所有 source URL 存在（KB、cve.org、apache commit、HCL Designer web-services 頁）
- [x] inline-link diversity（zh/en 各 3 條外部、3 不重複 URL、各 33%;內部 eMudhra 跨連不計）
- [x] cross-link 目標存在（zh domino-emudhra-ca-cve、en notes-client-emudhra-ca-cve）
- [x] build 通過（直接在 posts/，一般 build 即驗;Indexed 2 languages 無 error）
- [x] humanizer-zh-tw（破折號 8 條皆 earned aside;無 AI 詞彙群聚;去驚嚇語言）

## 標題候選

- [汰除] 跟隨驚嚇框架:`CVSS 9.8!Domino 爆未授權 RCE` — 違反站上不驚嚇、且技術上誤導（9.8 是上游）
- [選定] 誠實三點:`Domino 的 Apache Axis RCE（CVE-2026-90436）:9.8 是上游分數,Domino 自己是 8.1、而且預設不暴露`
  — 標題就把「你要不要慌」的答案給了,對齊 eMudhra（9.1 那篇）的誠實切角慣例。
  en:`Domino's Apache Axis RCE (CVE-2026-90436): 9.8 is the upstream score, Domino's own is 8.1 — and it's not exposed out of the box`

## 追加查證（使用者二問：怎麼被利用 + consumer 算嗎）

使用者追問「他會怎麼被利用」「用 Web Service 消費者算嗎」。兩次獨立 web-fetch 查證：

- **攻擊方向**（ostorlab / mallory.ai / nflo 三篇技術拆解）：三篇**一致只描述 server/provider
  方向**——攻擊者送 inbound SOAP Fault 到可達 endpoint、dispatch 階段強制解析、早於驗證；
  在野被打的 Confluence / N-central 都是 host 型。**沒有一篇記載 client/consumer 方向**（沉默、
  非否定）。逐字：ostorlab「The attacker sends the fault to a reachable Axis endpoint. The
  request does not need a valid operation, a session, or credentials.」
- **修補 commit 程式碼**（apache/axis-axis1-java 41f3b4e .patch）：改到的是 Axis **收發共用**的
  fault 解析碼 `org.apache.axis.message.SOAPFaultBuilder.createFault()` /
  `SOAPFaultDetailsBuilder.setValue()`（SAX callback，非 server/servlet 套件），加
  `AxisFault.class.isAssignableFrom(...)` gate；`ClassUtils.forName` 原本寫死
  `Class.forName(name, true, …)`（載入即跑 static initializer），patch 改成可傳 `initialize`、
  fault 路徑傳 `false`。commit 訊息只框 server 端「reachable pre-authentication because the
  engine force-parses the request body during service dispatch」「An inbound SOAP <Fault>」，
  **未提 client/response**。
- **結論（寫進文章兩節）**：Provider = 確認、官方唯一明講、在野方向。Consumer = 無權威來源記載、
  但程式碼共用無方向判斷 → **推論**上 consumer 收惡意回應 Fault 會走同一段，標明「從程式碼推、
  未經來源證實、未驗 client 呼叫點」不當事實。務實：修補打在共用碼 → fixpack 兩方向一起補，
  排序 provider 優先、呼叫不受控外部的 consumer 一起補。符合 [[feedback_no_vague_community_consensus]]
  的「確認 vs 推論分清楚」。
- **exploitation 細節**（寫進「真正打成 RCE 還需要什麼」節）：payload = `<soap:Fault>` 帶
  `<exceptionName>`（類別全名）+ 可選 String `<data>`（餵 String 建構子）；根因 forName
  initialize=true；需 classpath 上有 gadget（舉例 Spring `ClassPathXmlApplicationContext`）；
  無通殺 PoC → 對應 in-context 8.1/AC:H；已在 CISA KEV、評為 automatable。

## KB0136008 內容查證（使用者三問：KB0136008 有沒有給解法）

內建瀏覽器 render KB0136008 原文（SPA）。標題「HCL Domino **Fix releases** for CVE-2026-90436」。
確認**有實際解法**:
- 12.0.x / 14.0.x / 14.5.x 各給一個 my.hcl-software.com 下載包（修好的 `websvc.jar`，即內嵌 Axis /
  web service 引擎 jar）→ 手動抽換:12.0.x 在 `<PROGDIR>\jvm\lib\ext\`、14.0.x/14.5 在
  `<PROGDIR>\ndext\`、os400 在 `/qibm/proddata/lotus/dominoXXXXXX/` → 備份 → 關 server → 換 → 重啟。
- 9.x/10.x/11.x **無公開下載**，要 active Extended Support + 聯絡 HCL Customer Support。
- 坑:可疊在既有 hotfix 上；但套更舊 fixpack 會蓋掉修正、要重套。
- 旁證:修法=換 `websvc.jar` 再次印證「websvc.jar = Domino 內嵌 Axis 引擎」。
補進文章「修在哪」節 + 把 KB0136008 加成 inline link + source（連結變 4 URL×25%）。

## 修復表改寫 + 版本史更正（使用者指出版本重疊）

- 重讀 KB0136008 / KB0135975 原文（內建瀏覽器）。KB 表格每列附註界線：12.0.x「For 12.0.2 Fixpack 8, see
  the Interim Fix」、14.0.x「For 14.0 Fixpack 5, see the Interim Fix」、14.5.x「For 14.5.1, see the Fixpack 2」。
  → 14.0 FP5 / 12.0.2 FP8 / 14.5.1 走 FP/IF；同版本線更舊的 FP 才走換 jar。改成以「現在跑的版本」查表。
  表中「建議做法」= KB 的「strongly encouraged to keep current」+ 修正版清單；FP3→FP4 例子是由
  「Upgrading or applying fixpacks with versions earlier than those listed above will overwrite」推得。
- 版本史更正：草稿（未 commit）寫「8.5 之前得手刻 Java」是錯的。官方 H_INCORPORATING_WEB_SERVICES_LIBRARY：
  7.0 引入 Web Service 設計元件、7.0 以前可自寫 Java consumer、**8.0 可透過特殊 script library 呼叫**、
  8.5 才是 Web Service Consumer 元件。同時拿掉「2005 / 近 20 年」與「這就是 HCL 補那句的原因」（無來源）。

## 異動日誌

- 2026-12-15 建檔 / 使用者貼 KB + 追問查證 / 主源瀏覽器 render 逐字 + keystone 獨立查證 +
  多方佐證 / 雙語稿（誠實切角）/ humanizer / build 驗證 / Path B 同日發 —— 本 session
- 2026-12-15（同日續）使用者二問（怎麼被利用 / consumer 算嗎）→ 兩次獨立 web-fetch（攻擊方向
  三篇 + 修補 commit 程式碼）→ 補「真正打成 RCE 還需要什麼」「那 consumer 算嗎」兩節 →
  重驗（build 過、連結仍 3 URL×33%）→ 重發 —— 本 session
- 2026-12-15（同日續 3）使用者要求翻 Axis client 端原始碼確認 consumer 走不走那段。web-fetch
  讀 apache/axis-axis1-java `master`（已修樹）原始碼,**逐字確認**:`BodyBuilder.onStartChild`
  碰 `<Fault>` 一律 `new SOAPFault` + `new SOAPFaultBuilder`,`BodyBuilder` 唯一的 `isResponse`
  旗標只用在 RPC 分支、**不在 Fault 分支** → fault 反序列化**不分方向**;鏈 BodyBuilder → SOAPFault
  → SOAPFaultBuilder.onStartChild（detail → SOAPFaultDetailsBuilder）→ exceptionName →
  ClassUtils.forName 全逐字。`Call.invoke()` 的 RPC 路徑(invokeEngine)`getFirstBody()` +
  `throw ((SOAPFault)respBody).getFault()`（此段為截斷尾的模型摘要、非全逐字,但不分方向的
  BodyBuilder 是逐字）。**注意**:master 是已修樹,sink 已是 `forName(...,false)`+AxisFault 守衛;
  修前 `forName(...,true)` 由先前 commit diff 佐證。**verdict CONFIRMED**:consumer 收構造 Fault
  回應會走到同一段載入類別碼（共用、不分方向）。→ 文章 consumer 一節從「推論」升級為「源碼確認
  在範圍內」,保留兩邊界(無官方記載/PoC;需呼叫不受控對象 + classpath 有 gadget)。重驗重發。
- 2026-12-15（同日續 4）使用者要求順稿:更新優先順序、結尾三步改成編號清單（zh/en）。優先順序改由高到低；
  盤點加上「會呼叫外部服務的 Consumer」,與前文 consumer 在範圍內一致。「兩種都沒有就不急著處理」為本站依
  「not exposed out of the box」的判斷,非 HCL 原話。
