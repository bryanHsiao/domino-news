---
title: "整合 HCL Domino REST API 與 OpenAPI：完整指南"
description: "本指南詳細介紹如何將 HCL Domino REST API 與 OpenAPI 整合，涵蓋從安裝、配置到使用 Swagger UI 進行 API 測試的步驟，幫助開發者有效地利用 Domino 平台的功能。"
pubDate: "2026-12-05T12:07:36+08:00"
lang: "zh-TW"
slug: "drapi-openapi-integration"
tags:
  - "Tutorial"
  - "Domino REST API"
sources:
  - title: "OpenAPI Definitions and Specifications"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/references/openapidefinitions.html"
  - title: "Using Swagger UI"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html"
  - title: "Introducing the Domino REST API"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html" appears 4/8 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: drapi-openapi-integration
-->

## 介紹

HCL Domino REST API 提供了一個安全的 RESTful 接口，允許開發者訪問 HCL Domino 伺服器和資料庫。透過與 OpenAPI 的整合，開發者可以利用標準化的 API 規範，提升開發效率並確保 API 的一致性。

## 安裝與配置

### 下載與安裝

1. **下載安裝包**：
   - 登入 [My HCLSoftware](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) 入口網站，下載適用於您平台的最新版本 Domino REST API 安裝包。

2. **安裝**：
   - 根據您的操作系統，按照官方文檔中的指示進行安裝。

### 配置

1. **CORS 設定**：
   - 配置跨來源資源共享（CORS），允許來自不同域名的應用程式安全地訪問 Domino REST API。詳細步驟請參考 [配置 CORS](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html)。

2. **JWT 配置**：
   - 配置 JSON Web Token（JWT）以進行授權，確保 API 的安全性。相關資訊請參閱 [配置 JWT](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html)。

## 使用 Swagger UI 測試 API

Swagger UI 是一個開源工具，允許開發者可視化並與 API 進行互動。

1. **訪問 Swagger UI**：
   - 在瀏覽器中打開 `http://localhost:8880/openapi/index.html`（根據您的伺服器地址進行調整）。

2. **獲取 JWT Token**：
   - 在 Swagger UI 中，展開 `POST /auth` 端點，輸入您的 Domino REST API 用戶名和密碼，點擊執行以獲取 JWT Token。

3. **授權**：
   - 點擊 Swagger UI 頁面右上角的「Authorize」按鈕，輸入獲取的 JWT Token，進行授權。

4. **測試 API**：
   - 現在，您可以使用 Swagger UI 測試其他端點，例如列出視圖、創建文檔等。詳細步驟請參考 [使用 Swagger UI](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html)。

## 結論

透過將 HCL Domino REST API 與 OpenAPI 整合，開發者可以利用標準化的 API 規範，提升開發效率並確保 API 的一致性。遵循上述步驟，您將能夠成功地安裝、配置並使用 Swagger UI 測試您的 API，充分發揮 Domino 平台的功能。
