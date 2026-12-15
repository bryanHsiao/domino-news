---
title: "整合 HCL Domino REST API 與 OpenAPI：從 Swagger UI 到應用程式開發"
description: "本教程指導您如何將 HCL Domino REST API 與 OpenAPI 整合，從使用 Swagger UI 瀏覽 API，到在應用程式中實作這些 API。"
pubDate: "2026-12-16T00:28:06+08:00"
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
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/references/openapidefinitions.html" appears 2/4 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: drapi-openapi-integration
-->

## 簡介

HCL Domino REST API 提供了一組安全的 RESTful API，允許開發者存取 HCL Domino 伺服器和資料庫。透過整合 OpenAPI，開發者可以更輕鬆地探索、理解和實作這些 API。本教程將引導您從使用 Swagger UI 瀏覽 API 開始，到在應用程式中實作這些 API。

## 使用 Swagger UI 瀏覽 Domino REST API

Swagger UI 是一個開源工具，允許您以互動方式探索和測試 API。要使用 Swagger UI 瀏覽 Domino REST API，請按照以下步驟進行：

1. **存取 Swagger UI**：
   - 在瀏覽器中開啟 `http://localhost:8880/openapi/index.html`。
   - 如果您的 Domino REST API 部署在遠端伺服器，請將 `localhost` 替換為您的伺服器地址。

2. **選擇伺服器**：
   - 在頁面頂部的「Servers」下拉列表中，選擇您的伺服器。

3. **取得 JWT 權杖**：
   - 展開 `POST /auth` 端點。
   - 在請求主體中，輸入您的 Domino REST API 使用者名稱和密碼。
   - 點擊「Execute」以獲取 JWT 權杖。

4. **授權**：
   - 點擊頁面頂部的「Authorize」按鈕。
   - 在彈出的對話框中，將獲取的 JWT 權杖粘貼到「jwt (http, Bearer)」的值欄位中。
   - 點擊「Authorize」以完成授權。

完成以上步驟後，您可以使用 Swagger UI 互動地測試和探索 Domino REST API 的各個端點。

## 在應用程式中實作 Domino REST API

在應用程式中實作 Domino REST API，您可以按照以下步驟進行：

1. **選擇適當的程式語言和框架**：
   - Domino REST API 是基於標準的 RESTful API，您可以使用任何支援 HTTP 請求的程式語言和框架，如 JavaScript、Python、Java 等。

2. **設定 HTTP 請求**：
   - 使用您選擇的程式語言和框架，設定 HTTP 請求以呼叫 Domino REST API 的端點。
   - 在請求標頭中，包含先前獲取的 JWT 權杖作為授權。

3. **處理 API 回應**：
   - 處理從 API 獲得的回應，並在應用程式中實作相應的邏輯。

透過以上步驟，您可以在應用程式中成功整合和實作 Domino REST API。

## 結論

透過整合 HCL Domino REST API 與 OpenAPI，開發者可以更輕鬆地探索、理解和實作這些 API。使用 Swagger UI，您可以互動地測試和瀏覽 API，並在應用程式中實作這些 API，以滿足您的業務需求。更多詳細資訊，請參閱 [OpenAPI 定義與規範](https://opensource.hcltechsw.com/Domino-rest-api/references/openapidefinitions.html) 和 [使用 Swagger UI](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html)。
