---
title: "使用 HCL Domino REST API 進行批量操作"
description: "本教程介紹如何使用 HCL Domino REST API 的批量操作功能，實現對多個文檔的高效管理，包括批量創建、更新和刪除。"
pubDate: "2026-12-11T19:56:58+08:00"
lang: "zh-TW"
slug: "drapi-bulk-operations"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Introducing the Domino REST API"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html"
  - title: "OpenAPI Definitions and Specifications"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/references/openapidefinitions.html"
  - title: "Domino REST API v1.0.7 - What's New or Changed"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/whatsnew/whatisnew.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - zh body must have >= 2 inline links, got 1.
  - en body must have >= 2 inline links, got 1.
attempt: 2
slug: drapi-bulk-operations
-->

## 簡介

在管理 HCL Domino 應用程序時，經常需要對多個文檔執行相同的操作。HCL Domino REST API 提供了批量操作的功能，允許開發者通過單一 API 請求對多個文檔進行創建、更新或刪除，從而提高效率並減少網絡開銷。

## 批量創建文檔

要批量創建文檔，可以使用 `POST /bulk/create` 端點。請求的主體應包含一個包含多個文檔數據的 JSON 數組。每個文檔應包含必要的字段和對應的值。

```json
POST /bulk/create
Content-Type: application/json

{
  "documents": [
    {
      "Form": "Contact",
      "FirstName": "John",
      "LastName": "Doe",
      "Email": "john.doe@example.com"
    },
    {
      "Form": "Contact",
      "FirstName": "Jane",
      "LastName": "Smith",
      "Email": "jane.smith@example.com"
    }
  ]
}
```

成功的響應將返回每個創建的文檔的唯一標識符（UNID）。

## 批量更新文檔

要批量更新現有文檔，使用 `POST /bulk/update` 端點。請求的主體應包含一個包含多個文檔數據的 JSON 數組，每個文檔應包含其 UNID 和需要更新的字段。

```json
POST /bulk/update
Content-Type: application/json

{
  "documents": [
    {
      "UNID": "ABCD1234",
      "Email": "new.email@example.com"
    },
    {
      "UNID": "EFGH5678",
      "Phone": "123-456-7890"
    }
  ]
}
```

成功的響應將確認每個文檔的更新狀態。

## 批量刪除文檔

要批量刪除文檔，使用 `POST /bulk/delete` 端點。請求的主體應包含一個包含要刪除的文檔 UNID 的 JSON 數組。

```json
POST /bulk/delete
Content-Type: application/json

{
  "documents": [
    { "UNID": "ABCD1234" },
    { "UNID": "EFGH5678" }
  ]
}
```

成功的響應將確認每個文檔的刪除狀態。

## 注意事項

- 確保每個批量操作請求的大小在伺服器允許的範圍內，以避免超時或錯誤。
- 在批量更新或刪除操作中，確保提供正確的 UNID，以避免意外修改或刪除錯誤的文檔。

通過使用 HCL Domino REST API 的批量操作功能，開發者可以更高效地管理 Domino 應用程序中的大量文檔，簡化開發流程並提高應用程序的性能。

有關更多信息，請參閱 [Domino REST API 文檔](https://opensource.hcltechsw.com/Domino-rest-api/index.html)。
