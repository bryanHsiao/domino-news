---
title: "HCL Nomad 安全更新：修復 eMudhra 中介 CA 憑證漏洞"
description: "HCL Nomad 發布安全更新，修復 eMudhra 中介 CA 憑證漏洞（CVE-2026-108015），建議所有用戶立即更新至最新版本。"
pubDate: "2026-12-11T19:56:44+08:00"
lang: "zh-TW"
slug: "hcl-nomad-security-update"
tags:
  - "Security"
  - "Admin"
  - "Release Notes"
sources:
  - title: "Security Bulletin: A compromised credentials vulnerability in eMudhra's intermediate CA affects HCL Nomad for Android and HCL Nomad for iOS (CVE-2026-108015)"
    url: "https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135023"
  - title: "HCL Nomad for web browsers and HCL Nomad server on Domino 1.0.x Release Notes"
    url: "https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0090289"
  - title: "HCL Nomad – Apps on Google Play"
    url: "https://play.google.com/store/apps/details?hl=en_GB&id=com.lotus.nomad"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135023&utm_source=openai" appears 6/12 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 1
slug: hcl-nomad-security-update
-->

HCL Nomad 最近發布了安全更新，修復了影響 Android 和 iOS 平台的 eMudhra 中介 CA 憑證漏洞（CVE-2026-108015）。 此漏洞可能允許未經驗證的網路攻擊者偽造伺服器憑證，執行中間人攻擊（MITM），從而攔截或修改傳輸層安全性（TLS）連線的內容。 ([support.hcl-software.com](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135023&utm_source=openai))

**漏洞詳情**

- **CVE 編號**：CVE-2026-108015
- **描述**：eMudhra 的八個中介 CA 憑證的私鑰已被洩露，影響 HCL Nomad 的憑證信任機制。 未經驗證的網路攻擊者可能利用此漏洞偽造伺服器憑證，執行中間人攻擊，攔截或修改傳輸層安全性（TLS）連線的內容。 ([support.hcl-software.com](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135023&utm_source=openai))
- **CVSS 3.1 基本分數**：9.1（嚴重）

**受影響的產品和版本**

- HCL Nomad for Android 1.0.83 之前的版本
- HCL Nomad for iOS 1.0.59 之前的版本

**修復措施**

建議所有用戶立即更新至以下版本：

- Android：1.0.83 或更高版本
- iOS：1.0.59 或更高版本

您可以透過常規的應用程式更新流程進行更新。 ([support.hcl-software.com](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135023&utm_source=openai))

**其他更新**

除了安全修復，HCL Nomad 近期還發布了以下功能更新：

- **Android 版本 1.0.22**（2026 年 12 月 4 日發布）：新增列印支援功能。 ([support.hcl-software.com](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0090289&utm_source=openai))
- **iOS 版本 1.0.59**（2026 年 10 月 30 日發布）：改進了 iPhone Duo 的功能，全球操作欄現在顯示在螢幕右側的狀態欄中。 ([support.hcl-software.com](https://support.hcl-software.com/community?id=community_blog&sys_id=9804638147a0d3149b17e55a516d431b&utm_source=openai))

**結論**

為確保您的 HCL Nomad 應用程式安全且功能完善，請務必將其更新至最新版本。 如需更多資訊，請參閱官方發布說明。 ([support.hcl-software.com](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0090289&utm_source=openai))
