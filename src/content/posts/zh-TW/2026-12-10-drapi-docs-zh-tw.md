---
title: "Domino REST API v1.1.8：新功能與改進"
description: "HCL Domino REST API v1.1.8 於 2026 年 9 月 14 日發布，帶來了實驗性功能、性能提升和錯誤修復。本文將介紹此版本的主要更新內容。"
pubDate: "2026-12-10T19:08:53+08:00"
lang: "zh-TW"
slug: "domino-rest-api-v1-1-8"
tags:
  - "Release Notes"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Domino REST API v1.1.8 - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/whatsnew/v1.1.8.html"
  - title: "Update Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/howto/production/versionupdate.html"
  - title: "Introducing the Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html"
cover: "/covers/domino-rest-api-v1-1-8.webp"
coverStyle: "paper-craft"
---
HCL 於 2026 年 9 月 14 日發布了 Domino REST API v1.1.8，該版本引入了多項新功能和改進，旨在提升開發者體驗和系統性能。

## 實驗性功能

此版本新增了以下實驗性 API，擴展了與 Domino 應用程式和資料的整合能力：

- **CalDAV 擴展 API**：允許客戶端使用 CalDAV 協議存取和管理 Domino 行事曆資料。
- **CardDAV 擴展 API**：提供基於標準的方式存取 Domino 聯絡人和地址簿資訊。
- **DXL 擴展 API**：透過 DXL 操作，實現對 Domino 設計元素的程式化存取。

這些 API 預設為關閉狀態，供使用者試用和評估，尚未建議用於生產環境。要啟用這些功能，請參閱 [啟用 CalDAV、CardDAV 和 DXL 擴展 API](https://opensource.hcltechsw.com/Domino-rest-api/whatsnew/v1.1.8.html)。

## 改進與修復

- **性能提升**：
  - 增強了 `GET v1/info` 端點，現在 API 回應中包含 Domino 伺服器的規範名稱。
  - 改善了從表單欄位值中檢索大量文件時的處理速度。

- **錯誤修復**：
  - 修復了所有 PIM 行事曆端點的功能問題。
  - 修正了與 Keycloak 和其他 OIDC 提供者的金鑰輪換問題。

## 更新建議

建議使用者將 Domino REST API 更新至最新版本，以利用新功能和改進。更新步驟可參考 [更新 Domino REST API](https://opensource.hcltechsw.com/Domino-rest-api/howto/production/versionupdate.html)。

## 了解更多

欲了解更多關於 Domino REST API 的資訊，請參閱 [Domino REST API 簡介](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html)。
