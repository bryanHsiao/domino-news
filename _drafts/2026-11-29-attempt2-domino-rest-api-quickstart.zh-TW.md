---
title: "HCL Domino REST API 快速入門指南"
description: "本指南將引導您安裝、配置並開始使用 HCL Domino REST API，涵蓋從下載到執行您的第一個 API 請求的步驟。"
pubDate: "2026-11-29T11:33:09+08:00"
lang: "zh-TW"
slug: "domino-rest-api-quickstart"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Quickstart - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html"
  - title: "Introducing the Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html"
  - title: "Overview of using Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/references/usingdominorestapi/index.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html" appears 14/20 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: domino-rest-api-quickstart
-->

## 簡介

HCL Domino REST API 為 HCL Domino 伺服器和資料庫提供安全的 REST API 存取，允許開發者使用其偏好的程式語言與 Domino 互動。本文將引導您完成安裝、配置並開始使用 Domino REST API 的過程。

## 步驟 1：下載 Domino REST API

首先，登入 [HCLSoftware 入口網站](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html)，下載最新的 Domino REST API 安裝程式或 Docker 映像檔。

## 步驟 2：安裝並運行 Domino REST API

按照 [安裝與配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html) 在您的 Domino 伺服器或 Notes 用戶端上安裝並啟動 REST API。完成安裝後，請執行後續配置步驟以確保正常運作。

## 步驟 3：熟悉 Domino REST API 工具

- 探索 [Admin UI 教程](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/index.html) 以進行基於網頁的 API 管理。
- 理解如 [模式（schema）和範圍（scope）](https://opensource.hcltechsw.com/Domino-rest-api/references/usingdominorestapi/index.html) 等核心概念。
- 熟悉如 Postman 和 curl 等 API 測試工具，這些工具對於處理 REST API 非常有用。

## 步驟 4：開始使用您的第一個資料庫

- 選擇一個要使用的資料庫，例如範例的 demo.nsf。
- 創建一個定義資料結構和要通過 REST 暴露的欄位/表單的模式。這可以使用 Domino Designer 並具有適當的開發者存取權限來完成。
- 選擇您希望通過 REST 暴露的視圖。
- 可選地，配置要通過 REST 存取的代理程式。
- 通過 Domino REST API 管理工具由 Domino 管理員創建一個範圍（scope），以激活模式。

**注意**：範圍名稱應為小寫，並且是您的 API URL 的一部分（`?dataSource=[scopename]`）。

## 步驟 5：嘗試使用

- 使用以下方法之一測試您的 API：
  - 內建的 Swagger UI，用於互動式地探索可用的端點。
  - 通過 Postman 發送 API 請求。
  - 使用 curl 命令或提供的 Domino REST API shell 腳本進行命令列測試。

## 進一步資訊

### 理解關鍵角色

- **Domino 開發者**：創建定義 NSF 資料庫中可存取資料的 API 模式。
- **Domino 管理員**：創建並激活範圍，配置具有客戶端 ID 和密鑰的 OAuth 相容應用程式。
- **Volt MX 管理員**：配置與 Volt Foundry 的中介整合。
- **應用程式開發者**：使用如 Volt Iris、VS Code 或其他框架構建消費 Domino REST API 端點的應用程式。

了解更多關於 [Domino REST API 角色](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html) 的資訊。

### 重要端點

確保您的端點是安全的。打開瀏覽器，驗證您可以訪問以下端點：

| 端點 | 連接埠 | 詳細資訊 |
| --- | --- | --- |
| Domino REST API 主頁 | 8880 | 起始頁面 |
| 實時 Domino REST API | 8880 | 與 API 進行互動 |
| Admin UI | 8880 | 使用管理員用戶登入。`LocalDomainAdmin` 成員 |
| 管理 API | 8889 | 訪問日誌和運行時資訊 |
| Prometheus 指標 | 8890 | 以 Prometheus 格式的性能資訊。使用基本身份驗證保護（metrics/metrics） |
| 健康檢查端點 | 8886 | 伺服器健康檢查端點，供 Kubernetes 或 OpenShift 使用 |
| 認證 | 8880 | 預設端點，`[POST] http/s://${HOST}:8880/api/v1/auth`，用於交換 Domino 網頁憑證以獲取 JWT 存取令牌。例如，在 Postman 請求標頭中作為 Bearer 認證標頭使用該令牌。您也可以使用自己的 IdP 獲取存取令牌 |

## 下一步？

根據您的目標，探索以下資源：

- 更深入地了解 [安裝與配置](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html)
- 了解更多關於 [使用 Domino REST API](https://opensource.hcltechsw.com/Domino-rest-api/references/usingdominorestapi/index.html)
- 探索內部運作和安全層 Barbican

## 加入社群並提供反饋

您的反饋非常寶貴。加入對話並獲取幫助：

- [HCLSoftware 數位解決方案社群論壇](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html)
- [OpenNTF Discord 頻道](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html)
- [客戶支援資訊](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html)：聯絡支援
