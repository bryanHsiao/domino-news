---
title: "Domino 的 Apache Axis RCE(CVE-2026-90436):9.8 是上游分數,Domino 自己是 8.1、而且預設不暴露"
description: "HCL 在 2026-12-10 發了一篇安全公告,把 Domino 列為受 CVE-2026-90436 影響——一個 CVSS 9.8 的 Apache Axis 未授權遠端程式碼執行漏洞。但「9.8 affects Domino」這個標題要看懂三件事:9.8 是 Apache Axis 的上游分數,HCL 給 Domino 的 in-context 分數其實是 8.1(攻擊複雜度 High 不是 Low);這不是 Domino 核心的洞,是 Domino 內嵌拿來跑 Web Service 設計元件的那份 Apache Axis 1.x 有問題;而且原廠 Domino 預設不暴露,只有你在 NSF 裡部署了自訂的 Web Service Provider,才會有一個跑在 Axis 上的 SOAP endpoint 可被打。這篇講這個漏洞是什麼、為什麼由 HCL 發、你到底暴露了沒、以及哪個版本修在哪個 fixpack。"
pubDate: 2026-12-15T07:30:00+08:00
lang: zh-TW
slug: domino-axis-rce-cve
tags:
  - "Domino Server"
  - "Security"
  - "Admin"
  - "News"
sources:
  - title: "Security Bulletin: HCL Domino is affected by a Remote Code Execution (RCE) vulnerability in Apache Axis (CVE-2026-90436) — HCL Support(官方,KB0135975)"
    url: "https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135975"
  - title: "HCL Domino Fix releases for CVE-2026-90436 — HCL Support(官方,KB0136008;較舊版本的 websvc.jar 抽換修法 + 下載連結)"
    url: "https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0136008"
  - title: "CVE-2026-90436 — 官方 CVE 記錄(cve.org,Apache Axis 1.x SOAP Fault 反序列化 RCE)"
    url: "https://www.cve.org/CVERecord?id=CVE-2026-90436"
  - title: "Apache Axis 1.x 修補 commit(apache/axis-axis1-java,HCL 公告指定套用的那一個)"
    url: "https://github.com/apache/axis-axis1-java/commit/41f3b4e8d04e310ca81f86b92630ab2c11d608bd"
  - title: "Web services in Domino Designer — HCL Domino 14.5 Designer Help(官方,Web Service provider 設計元件)"
    url: "https://help.hcl-software.com/dom_designer/14.5.0/basic/H_WEB_SERVICES_WEB_DOMINO_DESIGNER.html"
  - title: "Creating web service consumers — HCL Domino 14.5 Designer Help(官方,7.0 / 8.0 / 8.5 各版 web service 功能的演進)"
    url: "https://help.hcl-software.com/dom_designer/14.5.0/basic/H_INCORPORATING_WEB_SERVICES_LIBRARY.html"
cover: "/covers/domino-axis-rce-cve.webp"
coverStyle: "bw-grain"
---

你大概是先看到「CVSS 9.8 affects Domino」這種標題才點進來的。9.8 是最高一檔的 critical,未授權就能遠端執行程式碼,放在 Domino 伺服器上聽起來很嚇人。

先把結論講在前面,免得你白緊張一場,也免得你因為「預設不暴露」就完全不理:這個洞不是 Domino 核心的程式有問題,是 Domino 內嵌、拿來跑 **Web Service 設計元件**的那份 [Apache Axis 1.x](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135975) 有問題;9.8 是 Apache Axis 的上游分數,HCL 自己重算、給 Domino 的 in-context 分數是 **8.1**;而且原廠 Domino **預設不暴露**,要你在 NSF 裡部署了自訂的 Web Service Provider,才會有一個跑在 Axis 上的 SOAP endpoint 可被打。

這篇就回答三個你真的會問的問題:這洞是什麼、為什麼是 HCL 在發(明明是 Apache 的東西)、你到底暴露了沒、該升哪個版本。

---

## 重點摘要

- **CVE-2026-90436**:Apache Axis 1.x 處理**進來的 SOAP `<Fault>`** 訊息時的反序列化漏洞,讓未授權攻擊者能遠端讓 Axis 載入並實例化任意類別 → 遠端程式碼執行。影響所有 Axis 1.x(到 1.4)。
- **兩個分數要分清楚**:上游 **9.8(Critical)**,向量 `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H`;HCL 依「這個函式庫在 Domino 裡怎麼被用到」重算的 **in-context 8.1(High)**,差在把 `AC:L` 改成 `AC:H`——實際打中還需要特定條件(見下)。
- **為什麼 HCL 發**:Apache Axis 不是隨機的第三方套件,它是 Domino 的 [Web Service (provider) 設計元件](https://help.hcl-software.com/dom_designer/14.5.0/basic/H_WEB_SERVICES_WEB_DOMINO_DESIGNER.html)底層的 SOAP 引擎。HCL 打包了它,就由 HCL 修自己那份、以 Domino fixpack 出貨。
- **預設不暴露**:官方原文「The issue is not exposed out of the box.」。只有部署了含自訂 Web Service Provider 的 NSF,才會開出跑在 Axis 上的 SOAP endpoint。沒有 provider = 沒有 endpoint 在聽 = 不暴露。
- **受影響版本**:Domino 12、14、14.5、14.5.1(更早的可能也中)。
- **修法**:Domino **14.5.1 Fixpack 2**、**14.0 Fixpack 5 Interim Fix 1**、**12.0.2 Fixpack 8 Interim Fix 1** 以後。還沒到這些版本、又暫時升不上去的,走 KB0136008 換 `websvc.jar`(14.5.1 例外,官方指向 FP2;對照表見下)。**Workaround:無。**
- 追蹤編號 SPR #EPORDZRTZB;公告 2026-12-10 初發、12-11 補 in-context 分數、12-14 補早期版本修法。

---

## 這個洞是什麼

照 HCL 公告引述的描述:Apache Axis 1.x 在解析**進來的 SOAP `<Fault>`** 時,如果那個 fault 帶了 `<detail><exceptionName>` 元素,Axis 會去**載入**那個名字指定的類別;如果同時又帶了一個字串型的 `<data>` 元素,它會透過該類別的 String 建構子**實例化**它——而且是在「確認它是不是 `AxisFault`」**之前**就做了。

兩個關鍵點疊在一起:

1. **光是載入類別,就會跑它的 static initializer。** 配上 classpath 上一個「適合的」類別(有副作用的 static 區塊或 String 建構子),就能導向遠端程式碼執行。
2. **這個 fault 是在引擎解析目標服務的階段被解析的,早於任何 per-service 的 handler chain。** 所以就算你在那個 web service 上掛了 authentication handler,也擋不住——驗證還沒輪到跑,類別已經被載了。這就是上游給到 9.8、`PR:N`(不需權限)、`AC:L` 的原因。

一句話:攻擊者對一個 Axis endpoint POST 一段精心構造的 SOAP Fault,就能在不登入的情況下讓伺服器載入 / 執行類別。

## 真正打成 RCE 還需要什麼

把它變成一次攻擊,步驟其實很短:攻擊者對一個連得到的 Axis endpoint 直接 POST 一段 `<soap:Fault>`,`<detail>` 裡放一個 `<exceptionName>`(要載入的類別全名)、可選再放一個字串型的 `<data>`(要餵給該類別 String 建構子的字串)。公開拆解都強調這個請求**不需要**合法的 operation、session 或帳密。

根因在一行程式:舊版 Axis 載入那個類別時,`Class.forName` 的 initialize 參數被寫死成 `true`,所以**類別一被載入,它的 static initializer 立刻跑**,而且此時還沒做任何型別檢查;若有 `<data>`,再透過反射呼叫該類別的 String 建構子,一樣在 `(AxisFault)` 轉型之前。官方的修補 commit(文末有連結)正是對著這條鏈改:載入時改傳 `initialize=false`、並在呼叫建構子前先用 `AxisFault.class.isAssignableFrom(...)` 把非 AxisFault 的類別擋掉。

但有個限制,也是為什麼 HCL 把 in-context 壓到 **8.1 / AC:H**:攻擊者**不能載入任意程式碼,只能載入目標 classpath 上已經存在的類別**。打個比方:小偷進得了你家,但身上不能帶工具,只能用你家裡現有的東西;家裡剛好有一把鐵撬,他才撬得開保險箱。

那把鐵撬,資安圈叫 **gadget**:伺服器上本來就有、平常無害,但一被載入或建立就會做出危險動作、因此能被攻擊者借用的類別。常舉的例子是 Spring 的 `ClassPathXmlApplicationContext`:給它一個網址,它一建立就會去抓那個網址的設定檔,照內容建立物件;攻擊者把網址指到自己的主機,就能執行程式。所以這洞沒有「貼上就通殺」的 PoC,能不能打成、打到什麼程度,取決於那個 Domino 應用的 classpath 上裝了什麼;官方公告也沒附 PoC。這不代表可以輕忽——它已被列入 CISA KEV、也被評為可自動化,只是說「暴露 ≠ 一定被打穿」,中間還差一個能被借用的類別。

## 為什麼是 HCL 在發公告,明明是 Apache 的東西

這是個合理的疑問——漏洞在 Apache Axis,為什麼掛 Domino、由 HCL 的 PSIRT 發?

因為 **Apache Axis 1.x 就是 Domino「Web Service」功能底層的 SOAP 引擎**。你在 Domino Designer 裡建一個 Web Service Provider 設計元件(用 LotusScript 或 Java 寫實作、Domino 幫你生 WSDL、在 server 上開一個 SOAP endpoint),那個 endpoint 收發 SOAP 就是跑在內嵌的 Axis 上。證據就在官方文件裡:Domino web service 的預定義類別當中,有一個 Fault 類別繼承自 `lotus.domino.axis.AxisFault`——`lotus.domino.axis` 這個 package 名,就是 Apache Axis 的程式碼被收進 Domino 命名空間的直接痕跡。

所以這是標準的「內嵌元件漏洞」處理方式:函式庫是別人的,但它裝在 HCL 的產品裡、服務的是 HCL 自家的功能,於是由 HCL 修補他們打包的那一份,以 Domino fixpack 的形式交付。這跟先前 [eMudhra 憑證那次](/domino-news/posts/domino-emudhra-ca-cve/)是同一種情境——CVE 把 Domino 列為 affected,但根因在 Domino 捆進來的第三方(那次是 Java 信任庫裡的 CA,這次是 web service 引擎)。

## 你到底暴露了沒

這是你最該先問的。判斷標準只有一個:**你有沒有在 production 的 NSF 裡部署自訂的 Web Service Provider 設計元件?**

- **沒有** → 原廠 Domino 不會自己開 Axis 的 SOAP endpoint,沒有東西在聽,這個路徑打不到你。官方的「not exposed out of the box」講的就是這個。
- **有** → 你有一個(或多個)跑在 Axis 上的 SOAP endpoint,外部(或內網)連得進來,就算有暴露。典型是那種「給外部系統串接」的整合用 NSF,開了 web service 讓對方 POST SOAP 進來。

怎麼找?在 Domino Designer 裡,Web Service Provider 設計元件歸在應用程式導覽的 **Code** 底下;一個有 provider 的 NSF,它的 WSDL 會從 server 上一個 URL 對外提供。盤點你的 production 應用有沒有這類元件,就知道暴露面有多大。

補充一下版本歷史:Web Service 設計元件從 **Domino 7.0** 就有了,盤點時別只看新系統,那些跑了十幾年的老整合 NSF 一樣要翻(HCL 的受影響清單列了 12 / 14 / 14.5 / 14.5.1,也註明更早版本可能受影響)。反過來呼叫外部服務的能力則是[分段加進來的](https://help.hcl-software.com/dom_designer/14.5.0/basic/H_INCORPORATING_WEB_SERVICES_LIBRARY.html):7.0 和更早的版本要自己用 Java 寫 consumer,8.0 開始可以透過特殊的 script library 呼叫,8.5 才有現在的 Web Service Consumer 設計元件。

HCL 把 in-context 分數從 9.8 降到 **8.1**,把 `AC:L`(低攻擊複雜度)改成 `AC:H`(高),反映的也正是這件事:在 Domino 的用法下,要真的打成 RCE,攻擊者還需要 classpath 上剛好有一個能被借用的類別(gadget)等條件,不是「有 endpoint 就一定爆」。但 8.1 仍是 High——有 provider 的環境別因為「不是 9.8」就拖。

### 那 Web Service 消費者(consumer)算嗎?

好問題,因為 SOAP `<Fault>` 不只會是「別人送進來的請求」,也可以是「你呼叫出去、對方回給你的回應」。我一開始只能說「推論上可能」,後來去翻了 Axis 原始碼確認,可以把話說得更準——分三點:

- **Provider(你 host 服務)是官方唯一明講的方向,已知的真實攻擊也是打這一端。** HCL 公告、公開技術拆解、連修補 commit 的訊息,講的都是「攻擊者送一個 inbound SOAP Fault 到服務 endpoint、在 dispatch 階段被強制解析、早於驗證」——受害的是 host 那一端。實際被打的 Confluence、N-central 也都是 host 型產品。
- **Consumer(你呼叫外部服務)在程式碼上確認會走到同一段。** 翻 Axis 原始碼:SOAP body 裡碰到 `<Fault>`,是泛用的 `BodyBuilder` 一律導向 `SOAPFaultBuilder` → `SOAPFaultDetailsBuilder` → `exceptionName` → `ClassUtils.forName`;而 `BodyBuilder` 裡**唯一**的「請求/回應」旗標只用在 RPC 分支、**不在 Fault 分支**——這段 fault 反序列化**不分方向**。client 在 `invoke()` 取回應 body 時照樣會跑它(修補 commit 也顯示:修之前這條路上的那個類別載入正是 `Class.forName(..., true)`、載入即跑 static initializer)。所以一個 consumer 去呼叫**被攻擊者控制、入侵或可被中間人竄改**的遠端服務、對方回一段構造好的 Fault,**確實**會走到那段載入類別的碼。
- **但兩個邊界要講清楚。** 一,**沒有任何官方公告或公開分析記載 / 示範過 consumer 方向**——這是我讀原始碼得到的結論、不是官方說的,也沒有 PoC。二,它**有條件**:要那個 consumer 本來就會去呼叫不受你控制的對象,還要 Domino 上剛好裝著能被借用的類別(也就是前面說的 gadget,那把「鐵撬」),不是連出去就中。

所以實際上該怎麼做?這次修的是收發共用的那段程式碼,**更新一次,兩個方向都會補到**,不必先查清楚自己屬於哪一種。如果系統很多、得分批更新,可以照這個順序:

1. **對外開放、不用登入就連得到的 Provider**:最優先,已知的攻擊打的就是這一端。
2. **會呼叫外部 SOAP 服務的 Consumer**,而且對方不完全受你控制:公告雖然只提到 Provider,但照程式碼看,這種 Consumer 也在影響範圍內,別跳過。
3. **只呼叫內部或固定可信對象的 Consumer**:風險低很多,可以排在最後。

## 修在哪、怎麼處理

修法有兩種:**裝 fixpack / interim fix**,或**只換一支 `websvc.jar`**。同一條版本線兩種都可能出現,差別在你**現在跑到哪個 FP**。用目前的版本找到自己那一列就好:

| 你現在跑的版本 | 建議做法 | 暫時升不上去時 |
|---|---|---|
| 14.5.1(還沒到 FP2) | 裝 **14.5.1 FP2** | KB 沒列換 jar 的選項,直接指向 FP2 |
| 14.5(不是 14.5.1) | 升到 **14.5.1 FP2** | 換 jar(14.5.x 下載包) |
| 14.0 FP5 | 加裝 **IF1** | 不適用,KB 直接指向 IF1 |
| 14.0 ~ 14.0 FP4 | 升到 **14.0 FP5**,再裝 **IF1** | 換 jar(14.0.x 下載包) |
| 12.0.2 FP8 | 加裝 **IF1** | 不適用,KB 直接指向 IF1 |
| 12.0、12.0.1、12.0.2 ~ 12.0.2 FP7 | 升到 **12.0.2 FP8**,再裝 **IF1** | 換 jar(12.0.x 下載包) |
| 9.x / 10.x / 11.x | 升到上面有修正的版本 | 要有 **active Extended Support**,聯絡 HCL Software Customer Support 取得 |

已經在 14.5.1 FP2、14.0 FP5 IF1、12.0.2 FP8 IF1 或更新版本的,修正已經在裡面,不用再換 jar。

換 jar 的步驟在 [KB0136008](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0136008)(公告 12-14 補上的),換的就是前面講的那個內嵌 Axis / web service 引擎:

- 找到 `websvc.jar`:12.0.x 在 `<PROGDIR>\jvm\lib\ext\`,14.0.x / 14.5 在 `<PROGDIR>\ndext\`,os400 在 `/qibm/proddata/lotus/dominoXXXXXX/`。
- 備份到別的目錄 → 關掉 Domino → 換成下載包裡對應版本的 jar → 重啟。
- 兩個坑:換 jar 可以疊在既有 hotfix 上(不必重做 combined hotfix);但**日後若升級或套用 fixpack,而目標版本還沒到上面那幾個修正版,jar 會被蓋回去,得重新換一次**。例如 14.0 FP3 換過 jar、之後升到 FP4,就要再換一次。

**沒有 workaround**——官方 Workarounds 欄就寫 None,所以不要指望「關個設定」擋掉,務實的路就是上 fixpack / interim fix,或照 KB0136008 換 `websvc.jar`。

HCL 修的做法,對應上游其實沒得等:Apache Axis 1 已經 **EOL**,Apache 明講不會為此出 1.x 修正版,官方建議是遷移到 Axis2,或自行套用[那個修補 commit](https://github.com/apache/axis-axis1-java/commit/41f3b4e8d04e310ca81f86b92630ab2c11d608bd)。HCL 等於是幫你把「打包的 Axis 打上 patch」這件事做掉了,所以升 Domino fixpack 就是你拿到修正的管道。

## 補充背景:這個 Axis 漏洞已經有人拿來攻擊

CVE-2026-90436 **已經有真實的攻擊案例**,也被美國資安主管機關 CISA 列進 KEV(Known Exploited Vulnerabilities,已知遭利用漏洞)清單。目前公開回報被攻擊的,是**其他**同樣用到 Axis 1.x 的產品(例如 Atlassian Confluence、N-able N-central),還沒有公開報告說 Domino 因此被攻擊。但引擎是同一個,加上這洞不需驗證、又好自動化掃,「別人家的 Axis 被打」是你該趁早把 Domino 這份也補掉的理由,不是「反正打的不是 Domino」的藉口。

看完這篇,可以照這三步做:

1. **盤點**:檢查 production 的 NSF 有沒有 Web Service Provider,以及會呼叫外部服務的 Consumer。兩種都沒有,就不急著處理。
2. **更新**:只要有其中一種,就照上面的表找到你現在的版本,裝修正版或換 `websvc.jar`。
3. **順手清理**:看看那些對外開放的 web service 是不是還有人在用,沒在用的就關掉。
