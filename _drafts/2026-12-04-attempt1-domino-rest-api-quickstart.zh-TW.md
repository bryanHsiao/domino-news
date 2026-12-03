---
title: "Domino REST API 快速入門指南"
description: "本文提供 HCL Domino REST API 的快速入門指南，涵蓋從下載、安裝到初始配置的步驟，幫助您快速上手並開始使用該 API。"
pubDate: "2026-12-04T06:00:10+08:00"
lang: "zh-TW"
slug: "domino-rest-api-quickstart"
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
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html" appears 12/16 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 1
slug: domino-rest-api-quickstart
-->

## Domino REST API 快速入門指南

HCL Domino REST API 為 Domino 伺服器和資料庫提供安全的 REST API 存取，允許開發者使用現代化的工具和語言與 Domino 進行互動。本文將引導您完成從下載、安裝到初始配置的步驟，幫助您快速上手並開始使用該 API。

### 1. 下載 Domino REST API

首先，您需要從 [My HCLSoftware](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) 入口網站下載最新版本的 Domino REST API 安裝程式或 Docker 映像檔。根據您的 Domino 版本，選擇相應的安裝檔案。例如，對於 Domino 14.5，您可以選擇：

- `Domino_REST_API_V1.1.5_R14.5_Docker.tar.gz`
- `Domino_REST_API_V1.1.5_R14.5_Installer.tar.gz`

### 2. 安裝和運行 Domino REST API

下載後，按照 [安裝和配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) 在您的 Domino 伺服器或 Notes 客戶端上安裝並啟動 REST API。安裝完成後，請完成安裝後的步驟以確保正常運行。

### 3. 配置 CORS

為了允許來自不同域名、主機或端口的 Web 應用程式安全地存取 Domino REST API，您需要配置跨來源資源共享（CORS）。詳細的配置步驟請參閱 [安裝後配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html)。

### 4. 確認連接性

安裝完成後，確保連接正常運作。您可以通過瀏覽器訪問 `http://localhost:8880/openapi/index.html` 來檢查 Swagger UI，並使用提供的工具測試 API。

### 5. 安全端口

在生產環境中，確保客戶端與 Domino REST API 伺服器之間的通信是加密的。Domino REST API 使用多個端口，請參閱 [安裝後配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) 了解如何安全地配置這些端口。

### 6. 設置功能帳戶

某些端點需要功能帳戶才能訪問，例如管理控制台（端口 8889）、指標端點（端口 8890）和健康檢查（端口 8886）。請按照 [安裝後配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) 中的說明設置這些帳戶。

### 7. 配置 JWT

Domino REST API 使用 JSON Web Token（JWT）進行授權。為了在不部署外部身份提供者（IdP）的情況下使用 Domino REST API，您可以配置 Domino REST API 在使用 Domino 資格證書進行身份驗證後提供 JWT。詳細步驟請參閱 [安裝後配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html)。

### 8. 管理資料庫

安裝過程中，在 Domino 伺服器上創建了一些資料庫。這些資料庫需要像其他生產資料庫一樣進行安全管理。請參閱 [安裝後配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) 了解如何管理這些資料庫。

### 9. 將資料庫暴露給 REST API 存取

要使資料庫可通過 Domino REST API 存取，您需要創建一個 Domino REST API 架構並將其連結到一個公開可見的範圍。該架構定義了哪些文件、視圖、文件夾和代理可通過 HTTP 調用訪問。詳細步驟請參閱 [安裝後配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html)。

通過完成上述步驟，您將成功安裝並配置 Domino REST API，並準備好開始開發和集成工作。
