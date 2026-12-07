---
title: "HCL Domino REST API 入門指南"
description: "本文介紹 HCL Domino REST API 的功能、安裝步驟，以及如何開始使用，幫助開發者和管理員快速上手。"
pubDate: "2026-12-07T12:04:03+08:00"
lang: "zh-TW"
slug: "domino-rest-api-introduction"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Domino Server"
sources:
  - title: "Introducing the Domino REST API"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html"
  - title: "Quickstart - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html"
  - title: "Domino Administrators - What You Need to Know About the Domino REST API"
    url: "https://www.hcl-software.com/blog/domino/domino-administrators-what-you-need-to-know-about-the-domino-rest-api"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai" appears 10/20 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 1
slug: domino-rest-api-introduction
-->

## 什麼是 HCL Domino REST API？

HCL Domino REST API 提供了一個安全的 REST API，允許外部系統存取 HCL Domino 伺服器和資料庫。它旨在重新確立 Domino 作為現代化、符合標準、雲端原生的企業級協作平台的地位，為 Notes 和 Domino 添加現代化的 REST API，讓開發者能夠使用自己選擇的工具進行開發。 ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai))

## 主要功能

- **安全性**：繼承 Notes 和 Domino 的安全模型，所有對資料庫的存取都需要經過身份驗證，使用 JSON Web Token（JWT）和範圍（Scopes）進行控制。 ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai))

- **現代化的 Java API**：採用重新設計的 Java API，遵循業界標準和最佳實踐，提供更現代化的開發體驗。 ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai))

- **基於 OpenAPI 3.0 的公共 API**：遵循 OpenAPI 3.0 標準，提供完整的互動式文件，方便開發者理解和使用。 ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai))

- **可擴展的架構**：支援多個 API 版本，當前支援管理、核心、CI/CD 和 PIM API，並可根據需求進行擴展。 ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai))

## 安裝與配置

### 下載 Domino REST API

1. 登入 [My HCLSoftware](https://my.hcltechsw.com/) 入口網站。
2. 在軟體下載頁面，點擊 HCL Domino。
3. 在 HCL Domino 頁面，前往「工具、連接器和整合器」部分，點擊 Domino REST API。
4. 選擇所需的版本，下載對應的安裝檔案或 Docker 映像檔。 ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html?utm_source=openai))

### 安裝與運行

根據您的環境，選擇適當的安裝指南：

- **Linux 上的 Domino 伺服器**：
- **Windows 上的 Domino 伺服器或 Notes 客戶端**：
- **macOS 上的 Notes 客戶端**：
- **Docker 上的 Domino 伺服器**：

詳細的安裝和配置步驟，請參考官方文件。 ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/howto/install/index.html?utm_source=openai))

## 快速開始

安裝完成後，您可以按照以下步驟快速開始使用 Domino REST API：

1. **創建 Schema**：為現有的 Domino 資料庫創建一個 Schema，定義可透過 API 存取的資料。
2. **啟用表單、視圖、資料夾、代理和文件項目**：指定哪些元素可透過 API 存取。
3. **激活 Schema**：通過創建範圍（Scope）來激活 Schema。
4. **測試 API**：使用工具如 `curl` 或 Postman 測試 API 請求。
5. **配置應用程式**：在管理 UI 中配置應用程式，創建 client_id 和 client_secret，以便應用程式使用 OAuth 進行身份驗證。 ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html?utm_source=openai))

## 管理員需知

雖然 Domino REST API 的功能主要面向應用程式開發，但管理員也需要了解其安裝、配置和監控。Domino REST API 在 Domino 伺服器上運行，管理員需要確保其正確安裝、配置和監控，以保證服務的安全和穩定運行。 ([hcl-software.com](https://www.hcl-software.com/blog/domino/domino-administrators-what-you-need-to-know-about-the-domino-rest-api?utm_source=openai))

## 結論

HCL Domino REST API 為 Domino 平台帶來了現代化的開發體驗，允許開發者使用自己選擇的工具和語言，安全地存取 Domino 資料庫。通過遵循上述步驟，您可以快速開始使用 Domino REST API，並充分發揮其強大的功能。
