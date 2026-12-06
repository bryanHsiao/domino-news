---
title: "Domino REST API 1.1.8 發布：實驗性 CalDAV/CardDAV、新的 PIM 端點與叢集故障轉移"
description: "HCL 於 2026 年 9 月 14 日發布了 Domino REST API（DRAPI）1.1.8 版本，新增了實驗性的 CalDAV、CardDAV 支援，以及新的 PIM 端點和叢集故障轉移功能。"
pubDate: "2026-12-06T11:43:37+08:00"
lang: "zh-TW"
slug: "domino-rest-api-1-1-8-release"
tags:
  - "Release Notes"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Domino REST API 1.1.8 Released: Experimental CalDAV/CardDAV, New PIM Endpoints, and Cluster Failover"
    url: "https://bryanhsiao.github.io/domino-news/en/posts/domino-rest-api-v1-1-8-release/"
  - title: "Domino REST API v1.1.8 - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/whatsnew/v1.1.8.html"
  - title: "Architecting HCL Domino for High-Concurrency DRAPI Workloads"
    url: "https://developer.ds.hcl-software.com/t/architecting-hcl-domino-for-high-concurrency-drapi-workloads/172801"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - zh body must have >= 2 inline links, got 1.
  - en body must have >= 2 inline links, got 1.
attempt: 1
slug: domino-rest-api-1-1-8-release
-->

HCL 於 2026 年 9 月 14 日發布了 Domino REST API（DRAPI）1.1.8 版本，帶來了多項新功能和改進。

## 實驗性功能：CalDAV、CardDAV 和 DXL 擴展 API

此次更新引入了三個實驗性 API：

- **CalDAV/CardDAV**：這些標準協議允許標準客戶端直接連接到 Domino 的行事曆和聯絡人。HCL 指出，目前僅在 Mozilla Thunderbird 上進行了測試，因此不保證所有客戶端都能正常運作。

- **DXL 擴展 API**：提供對 Domino 設計元素的存取和修改功能，允許透過 REST API 以 DXL（Domino XML）格式匯出和應用設計元素。

這些功能預設為關閉狀態，且不建議在生產環境中使用。要啟用其中一個功能，需要在 `keepconfig.d` 目錄中放置相應的 JSON 設定檔，並將相關的 `active` 標誌設為 `true`，然後重新啟動 DRAPI。

## 新增端點與功能

- **`GET pim-v1/attachmentnames/{unid}`**：從郵件文件中檢索附件列表，支援協議 URL 和嵌入式文件的發現。

- **`POST`/`PATCH pim-v1/calendarprofile`**：建立或更新已驗證使用者的行事曆設定檔；`PATCH` 可更新個別設定。

- **`GET v1/lists/{name}`**：新增 `computeTotalCount` 參數（預設為 `true`），控制是否計算總數；改進了 `key` 參數和對分類視圖的 `scope=documents` 支援。

## 行為變更

- **`richTextAs`**：現在預設為 HTML。

- **`POST v1/query/qrp/json`**：現在需要提供 `forms` 陣列。

- **`GET pim-v1/calendar/profile`**：已更名為 `calendarprofile`。

- **行事曆條目建立/更新**：現在需要提供日期、時區和持續時間資訊。

在升級前，建議詳細閱讀 [Domino REST API 1.1.8 發布說明](https://bryanhsiao.github.io/domino-news/en/posts/domino-rest-api-v1-1-8-release/)，以了解所有變更和新功能。
