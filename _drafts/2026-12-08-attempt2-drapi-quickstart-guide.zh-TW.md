---
title: "Domino REST API 快速入門指南"
description: "本指南將引導您安裝、配置並開始使用 HCL Domino REST API，涵蓋從下載到初始 API 請求的步驟。"
pubDate: "2026-12-08T16:03:51+08:00"
lang: "zh-TW"
slug: "drapi-quickstart-guide"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Quickstart - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html"
  - title: "Post installation - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html"
  - title: "Using Swagger UI - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html" appears 4/10 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: drapi-quickstart-guide
-->

## Domino REST API 快速入門指南

HCL Domino REST API 為 Domino 伺服器和資料庫提供安全的 REST API 存取，允許開發者使用現代工具與 Domino 互動。本文將引導您完成安裝、配置並開始使用 Domino REST API 的步驟。

### 1. 下載 Domino REST API

首先，請前往 [My HCLSoftware](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) 入口網站，下載適用於您環境的最新版本 Domino REST API 安裝程式或 Docker 映像檔。

### 2. 安裝與運行 Domino REST API

根據您的作業系統，按照以下指南進行安裝：

- **Linux 伺服器**：

  - 解壓縮下載的安裝檔案。
  - 執行安裝腳本，並按照提示完成安裝。

- **Windows 伺服器或 Notes 客戶端**：

  - 解壓縮下載的安裝檔案。
  - 執行安裝程式，並按照提示完成安裝。

- **macOS 客戶端**：

  - 解壓縮下載的安裝檔案。
  - 執行安裝腳本，並按照提示完成安裝。

安裝完成後，請參考 [安裝後配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) 進行必要的配置，以確保系統正常運行。

### 3. 配置與管理

安裝後，建議進行以下配置以確保系統安全且功能完整：

- **配置 CORS**：允許來自不同域名的 Web 應用程式安全地存取 Domino REST API。

- **檢查連線**：確保安裝後的連線正常運作。

- **安全端口**：確保與 Domino REST API 伺服器之間的通訊加密。

- **設置功能帳戶**：為管理控制台、指標端點和健康檢查等功能設置專用帳戶。

- **配置 JWT**：設置 JSON Web Token（JWT）以進行授權。

- **管理資料庫**：確保安裝過程中創建的資料庫安全且受管理。

- **公開資料庫供 REST API 存取**：創建 Domino REST API 架構並將其連結到公開可見的範圍，以使資料庫可透過 REST API 存取。

詳細步驟請參考 [安裝後配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html)。

### 4. 使用 Swagger UI 測試 API

Domino REST API 提供了 Swagger UI，方便您可視化並與 API 端點互動。使用 Swagger UI 的步驟如下：

1. **授權**：

   - 打開瀏覽器，導航至 `http://localhost:8880/openapi/index.html`。
   - 選擇您的伺服器。
   - 展開 `authentication`，然後展開 `POST /auth` 端點。
   - 在請求體中，輸入您的 Domino REST API 用戶名和密碼，然後點擊 `Execute`。
   - 如果憑證有效，響應將包含 JWT 令牌。

2. **測試端點**：

   - 使用獲得的 JWT 令牌，您可以測試其他端點，例如獲取視圖列表。

詳細步驟請參考 [使用 Swagger UI](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html) 教程。

### 5. 進一步學習

完成上述步驟後，您可以進一步探索 Domino REST API 的功能，例如：

- **創建和管理架構與範圍**：定義資料結構，並設置哪些表單和視圖可透過 REST 存取。

- **使用 Postman 或 curl 測試 API**：這些工具對於測試 REST API 非常有用。

- **開發應用程式**：使用您選擇的編程語言，基於 Domino REST API 開發應用程式。

更多教程和指南，請參考 [Domino REST API 官方文檔](https://opensource.hcltechsw.com/Domino-rest-api/)。

通過遵循本指南，您將能夠成功安裝、配置並開始使用 HCL Domino REST API，為您的 Domino 應用程式提供現代化的 RESTful 存取。
