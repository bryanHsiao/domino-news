---
title: "Domino REST API 快速入門指南"
description: "本指南旨在協助具有 HCL Notes 和 Domino 經驗的使用者快速安裝、配置並開始使用 Domino REST API，涵蓋從下載、安裝到使用 Swagger UI 進行 API 請求的步驟。"
pubDate: "2026-12-14T18:32:24+08:00"
lang: "zh-TW"
slug: "domino-rest-api-quickstart"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Quickstart - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html"
  - title: "Installation and configuration - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/index.html"
  - title: "Using Swagger UI - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html"
draft: true
---
<!--
REJECTED DRAFT — topic overlap with **drapi-docs-zh-tw** + 1 critical fact issue(s)
attempt: 1
slug: domino-rest-api-quickstart
topicOverlap: true (overlapWith=drapi-docs-zh-tw)
issues:
  [critical] Step 1: Download the Domino REST API — "log in to the My HCLSoftware portal" hyperlinked to https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html
      problem: The hyperlink text says 'My HCLSoftware portal' (the HCL software download portal at hclsoftware.com) but the URL points to the HCL open-source documentation quickstart page on opensource.hcltechsw.com. These are completely different destinations. A reader clicking the link expecting the download portal will land on a documentation page instead.
      fix:     Either link 'My HCLSoftware' to the actual portal URL (https://my.hclsoftware.com or similar) and separately link the quickstart doc, or rewrite the sentence to say 'Follow the Quickstart guide' and point directly to the docs URL as written.
  [major] Step 2: Install and Run the Domino REST API — "install and start the REST API on your Domino server or Notes client"
      problem: DRAPI is a Domino server add-in task (HTTP task extension). Installing it on a Notes client is a supported but very narrow developer/local scenario. Presenting 'Domino server or Notes client' as equally valid options without qualification is misleading for a production-oriented quickstart guide — most readers should be targeting a Domino server.
      fix:     Clarify that the primary deployment target is a Domino server, and that the Notes client installation is a local development option only.
  [major] Step 3: Use Swagger UI — "generating a JWT token and making API requests"
      problem: DRAPI supports multiple authentication mechanisms (Domino-issued JWT, Keycloak/OIDC, SAML). Saying only 'generating a JWT token' implies a single auth path and omits the Keycloak/OIDC flow that is the recommended production path. This is especially notable given that the site already published a Traditional Chinese translation article ([drapi-docs-zh-tw]) that explicitly calls out 'auth (Keycloak/OIDC/SAML)' as a major docs section.
      fix:     Mention that authentication options include both the built-in Domino JWT path (suitable for quick testing) and Keycloak/OIDC/SAML for production, and direct readers to the auth section of the docs.
  [major] Article as a whole — depth and substance
      problem: The article is almost entirely a list of hyperlinks to the official HCL documentation with one-sentence descriptions. It adds no original technical content, no code examples, no explanation of concepts (Scope, Schema, ACL requirements, the Admin UI, etc.), and no lessons learned. As a news/editorial article this provides negligible value beyond a bookmarks list.
      fix:     Either expand with original technical content (e.g. walk through configuring a database Scope, explain the Schema model, show a curl or Postman example) or reframe it explicitly as a 'curated link roundup' with more editorial context about why each resource matters.
  [minor] Introduction — "Domino REST API"
      problem: The product's official name used by HCL in its own documentation is 'HCL Domino REST API' (also abbreviated DRAPI). The article drops 'HCL' in the introduction and throughout.
      fix:     Use the full name 'HCL Domino REST API' on first mention, then 'Domino REST API' or 'DRAPI' for subsequent references.
  [minor] Additional Resources section
      problem: The three bullet points ('Installation and Configuration', 'Usage Guides', 'Security Configuration') are not hyperlinked, making them useless as navigation aids. The article already linked the install guide in Step 2 but does not repeat or expand it here.
      fix:     Either link each bullet to the relevant documentation section or remove the section — unlinked resource mentions in a web article serve no purpose.
-->

## 簡介

Domino REST API 為 HCL Domino 伺服器和資料庫提供安全的 REST API 存取，允許開發者使用現代工具與 Domino 應用程式互動。本指南旨在協助具有 HCL Notes 和 Domino 經驗的使用者快速安裝、配置並開始使用 Domino REST API。

## 步驟 1：下載 Domino REST API

首先，登入 [My HCLSoftware](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html) 入口網站，下載最新版本的 Domino REST API 安裝程式或 Docker 映像檔。

## 步驟 2：安裝和運行 Domino REST API

按照 [安裝和配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/index.html) 的步驟，在您的 Domino 伺服器或 Notes 客戶端上安裝並啟動 REST API。完成安裝後，請執行後續配置步驟，以確保系統正常運作。

## 步驟 3：使用 Swagger UI 進行 API 請求

安裝完成後，您可以使用 Swagger UI 來視覺化並與 Domino REST API 端點互動。請參閱 [使用 Swagger UI](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html) 教學，了解如何生成 JWT 令牌並進行 API 請求。

## 其他資源

- **安裝和配置**：詳細的安裝和配置步驟，確保您的部署達到生產環境的要求。

- **使用指南**：深入了解如何使用 Domino REST API，包括管理 UI、Postman 和 curl 的使用方法。

- **安全性配置**：了解如何配置 CORS 和其他安全設置，以保護您的 Domino 應用程式。

透過遵循本指南，您將能夠快速上手並有效地使用 Domino REST API，提升您的 Domino 應用程式的現代化和整合能力。
