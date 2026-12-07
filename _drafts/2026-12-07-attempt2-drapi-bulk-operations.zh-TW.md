---
title: "使用 HCL Domino REST API 進行批次操作的指南"
description: "本教程將指導您如何使用 HCL Domino REST API 執行批次操作，以提高處理大量文檔時的效率。"
pubDate: "2026-12-07T12:04:17+08:00"
lang: "zh-TW"
slug: "drapi-bulk-operations"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "JavaScript"
sources:
  - title: "HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/"
  - title: "Domino REST API Tutorials"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/index.html"
  - title: "Domino REST API Walkthrough"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/walkthrough/index.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/index.html" appears 2/4 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: drapi-bulk-operations
-->

## 簡介

在處理大量文檔時，逐一操作可能效率低下。HCL Domino REST API 提供了批次操作的功能，允許您一次對多個文檔執行創建、更新或刪除等操作。本文將指導您如何使用這些批次操作來提高效率。

## 前置條件

在開始之前，請確保您已經：

- 安裝並配置了 HCL Domino REST API。詳細步驟請參閱 [安裝與配置指南](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/index.html)。
- 擁有對目標資料庫的適當訪問權限。
- 熟悉基本的 REST API 概念和工具，如 Postman 或 curl。

## 使用批次操作

Domino REST API 支持批次操作，允許您在單個請求中對多個文檔執行操作。這可以顯著減少網絡延遲和服務器負載。

### 創建多個文檔

要一次創建多個文檔，您可以向 `/bulk` 端點發送 POST 請求，請求體中包含一個文檔對象的數組。每個文檔對象應包含必要的字段和數據。

```json
POST /bulk
{
  "documents": [
    {
      "form": "Contact",
      "fields": {
        "FirstName": "John",
        "LastName": "Doe",
        "Email": "john.doe@example.com"
      }
    },
    {
      "form": "Contact",
      "fields": {
        "FirstName": "Jane",
        "LastName": "Smith",
        "Email": "jane.smith@example.com"
      }
    }
  ]
}
```

### 更新多個文檔

要批量更新文檔，您需要提供每個文檔的唯一標識符（如 UNID）以及要更新的字段。

```json
PUT /bulk
{
  "documents": [
    {
      "unid": "ABCD1234",
      "fields": {
        "Phone": "123-456-7890"
      }
    },
    {
      "unid": "EFGH5678",
      "fields": {
        "Phone": "098-765-4321"
      }
    }
  ]
}
```

### 刪除多個文檔

要批量刪除文檔，您可以向 `/bulk` 端點發送 DELETE 請求，請求體中包含要刪除的文檔的 UNID 列表。

```json
DELETE /bulk
{
  "unids": [
    "ABCD1234",
    "EFGH5678"
  ]
}
```

## 注意事項

- 確保每個批次操作的請求體大小在服務器允許的範圍內。
- 在批次操作中，如果某個文檔的操作失敗，API 會返回相應的錯誤信息。建議在處理響應時檢查每個文檔的狀態。

## 結論

通過使用 HCL Domino REST API 的批次操作，您可以有效地對大量文檔執行創建、更新和刪除等操作，從而提高應用程序的性能和響應速度。更多詳細信息，請參閱 [Domino REST API 教程](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/index.html)。
