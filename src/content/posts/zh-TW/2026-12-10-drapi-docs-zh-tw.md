---
title: "我把 HCL Domino REST API 官方文件做了繁體中文化（社群翻譯）"
description: "官方 Domino REST API（DRAPI）文件只有英文，自己讀還好，帶同事或當教材時每個人都卡在同一批術語。我把整棵文件樹做了一份非官方的繁體中文社群翻譯——從 Quickstart、安裝設定、認證（Keycloak／OIDC／SAML），到 DXL Extension API、production 強化與 reference。這篇說明它涵蓋什麼、定位是什麼（非官方、以英文原文為準、目前跟到 v1.1.8），以及哪裡看。"
pubDate: 2026-12-10T19:08:53+08:00
lang: zh-TW
slug: drapi-docs-zh-tw
tags:
  - "Domino REST API"
  - "Community"
sources:
  - title: "HCL Domino REST API 文件（繁體中文社群翻譯）"
    url: "https://bryanhsiao.github.io/Domino-rest-api-zh-TW/"
  - title: "Domino REST API 官方文件（英文原文）— HCL"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/index.html"
  - title: "繁中翻譯原始碼 — GitHub（bryanHsiao/Domino-rest-api-zh-TW）"
    url: "https://github.com/bryanHsiao/Domino-rest-api-zh-TW"
relatedJava: []
relatedSsjs: []
cover: "/covers/domino-rest-api-v1-1-8.webp"
coverStyle: "paper-craft"
---
做 Domino REST API 整合，文件是躲不掉的——但[官方 DRAPI 文件](https://opensource.hcltechsw.com/Domino-rest-api/index.html)清一色英文。自己讀還好，要帶同事、或在團隊裡當教材時，每個人都卡在同一批術語上，效率差一截。

所以我動手把它做成繁體中文。不是零散翻幾頁，而是照官方那棵文件樹整個搬過來：[HCL Domino REST API 文件（繁體中文社群翻譯）](https://bryanhsiao.github.io/Domino-rest-api-zh-TW/)。

## 涵蓋哪些範圍

照著官方結構走，主要幾塊：

- **最新消息（What's new）**：release notes 從 v1.1.8 一路往回到 v1.1.2。
- **教學（Tutorials）**：Quickstart、各 OS 與 Docker 的安裝設定、12 個 lab 的完整走查、Admin UI、Postman／curl、Swagger、OData。
- **操作指南（How-to）**：Web 層（CORS、nginx HTTPS proxy）、IdP 串接（Keycloak、Entra ID、SAML、OIDC）、production 強化（metrics、ports、HTTPS、容量規劃）。
- **主題指南與參考（Reference）**：configuration、access control、schema 與 scopes、security（認證、JWT、金鑰）、DXL Extension API、SDK、troubleshooting、limitations。

範圍大致就是官方那整棵樹。少數幾頁（像系統需求、幾個外部 tutorial）還是指回英文原頁，沒有硬翻。

## 它的定位（先講清楚）

這是**非官方的社群翻譯**，有幾件事講在前面，免得誤會：

- **以英文原文為準。** 翻譯可能落後、也可能有錯；內容若跟[官方原文](https://opensource.hcltechsw.com/Domino-rest-api/index.html)對不上，以官方那邊為準。
- **版本**：目前跟到 **v1.1.8**。官方更新後我會盡量補，但不保證即時。
- **出處與授權**：翻譯自 HCL 的官方文件，保留原始 copyright，採 Apache License 2.0。
- **翻錯了請回報**：發現問題歡迎到[翻譯 repo](https://github.com/bryanHsiao/Domino-rest-api-zh-TW) 開 Issue，大家一起把它修好。

## 哪裡看

文件網站就在 [bryanhsiao.github.io/Domino-rest-api-zh-TW](https://bryanhsiao.github.io/Domino-rest-api-zh-TW/)，翻譯的原始碼放在 [GitHub repo](https://github.com/bryanHsiao/Domino-rest-api-zh-TW)。

想看我對這個版本本身的技術拆解——實驗性的 CalDAV／CardDAV、新端點，以及升級前那幾個破壞性的行為改變——見 [Domino REST API 1.1.8 發布](/domino-news/posts/domino-rest-api-v1-1-8-release)。
