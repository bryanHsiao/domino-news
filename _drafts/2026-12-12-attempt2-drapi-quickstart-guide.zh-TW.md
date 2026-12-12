---
title: "Domino REST API 快速入門指南"
description: "本指南將引導您安裝、配置並開始使用 HCL Domino REST API，涵蓋從下載到初始 API 請求的步驟。"
pubDate: "2026-12-12T20:13:08+08:00"
lang: "zh-TW"
slug: "drapi-quickstart-guide"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Quickstart - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html"
  - title: "Download Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html"
  - title: "Post installation - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html" appears 4/10 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: drapi-quickstart-guide
-->

## Domino REST API 快速入門指南

HCL Domino REST API 為 Domino 伺服器和資料庫提供安全的 REST API 存取，允許開發者使用現代工具與 Domino 互動。本文將引導您完成安裝、配置並開始使用 Domino REST API 的基本步驟。

### 1. 下載 Domino REST API

首先，您需要從 [My HCLSoftware](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) 入口網站下載適合您環境的 Domino REST API 安裝檔案或 Docker 映像檔。請根據您的 Domino 版本選擇相應的安裝檔案。

### 2. 安裝與運行 Domino REST API

下載後，按照 [安裝與配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) 在您的 Domino 伺服器或 Notes 客戶端上安裝並啟動 REST API。安裝完成後，請執行後續配置步驟以確保系統正常運行。

### 3. 配置 CORS

為了允許來自不同域名、主機或端口的 Web 應用程式安全地存取 Domino REST API，您需要配置跨來源資源共享（CORS）。詳細步驟請參閱 [配置 CORS](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) 指南。

### 4. 驗證連接性

安裝完成後，請確保系統的連接性正常。您可以透過瀏覽器訪問以下端點來驗證：

- Domino REST API 主頁：`http://localhost:8880`
- 管理 UI：`http://localhost:8880/admin`

請根據您的伺服器配置替換 `localhost` 為實際的伺服器地址。

### 5. 使用 Swagger UI 進行 API 測試

Domino REST API 提供了 Swagger UI，方便您可視化並與 API 端點互動。您可以透過瀏覽器訪問 `http://localhost:8880/openapi/index.html` 來使用 Swagger UI。詳細使用方法請參閱 [使用 Swagger UI](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html) 教程。

### 6. 進行首次 API 請求

在 Swagger UI 中，您可以嘗試進行首次 API 請求，例如獲取資料庫中的文檔列表。請確保您已獲取有效的 JWT 令牌並在請求中進行授權。詳細步驟請參閱 [快速入門指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html)。

### 結論

透過上述步驟，您已成功安裝並配置了 HCL Domino REST API，並進行了首次 API 請求。接下來，您可以根據需求進一步探索和使用 Domino REST API 提供的各種功能。
