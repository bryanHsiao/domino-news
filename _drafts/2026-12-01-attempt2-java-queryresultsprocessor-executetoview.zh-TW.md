---
title: "在 Java 中使用 QueryResultsProcessor 的 executeToView 方法"
description: "本文介紹如何在 Java 中使用 HCL Domino 的 QueryResultsProcessor 類別的 executeToView 方法，將查詢結果保存為資料庫中的視圖，並提供詳細的步驟和範例。"
pubDate: "2026-12-01T19:34:03+08:00"
lang: "zh-TW"
slug: "java-queryresultsprocessor-executetoview"
tags:
  - "Tutorial"
  - "Java"
  - "Domino Server"
sources:
  - title: "executeToView (QueryResultsProcessor - Java)"
    url: "https://help.hcl-software.com/dom_designer/14.5.0/basic/H_EXECUTETOVIEW_METHOD_JAVA.html"
  - title: "addDominoQuery (QueryResultsProcessor - Java)"
    url: "https://help.hcl-software.com/dom_designer/12.0.2/basic/H_ADDDOMINOQUERY_METHOD_JAVA.html"
  - title: "addFormula (QueryResultsProcessor - Java)"
    url: "https://help.hcl-software.com/dom_designer/14.5.0/basic/H_ADDFORMULA_METHOD_JAVA.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://help.hcl-software.com/dom_designer/14.5.0/basic/H_EXECUTETOVIEW_METHOD_JAVA.html?utm_source=openai" appears 4/8 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: java-queryresultsprocessor-executetoview
-->

在 HCL Domino 的 Java 開發中，`QueryResultsProcessor` 類別提供了一個強大的方法 `executeToView`，允許開發者將查詢結果保存為資料庫中的視圖。這對於需要持久化查詢結果以供後續使用的應用程式非常有用。

## 什麼是 `executeToView`？

`executeToView` 方法處理輸入的文件集合，根據指定的排序欄位和公式，創建一個結果視圖並返回該視圖對象。從 Domino 14.0.0 開始，您可以通過指定視圖名稱和要複製設計的資料庫來自定義創建視圖的設計。 ([help.hcl-software.com](https://help.hcl-software.com/dom_designer/14.5.0/basic/H_EXECUTETOVIEW_METHOD_JAVA.html?utm_source=openai))

## 使用 `executeToView` 的步驟

1. **創建 `QueryResultsProcessor` 實例**：

   ```java
   Database db = session.getDatabase("serverName", "database.nsf");
   QueryResultsProcessor qrp = db.createQueryResultsProcessor();
   ```

2. **添加查詢結果**：

   使用 `addDominoQuery` 方法將 `DominoQuery` 的結果添加到 `QueryResultsProcessor` 中。例如：

   ```java
   DominoQuery dq = db.createDominoQuery();
   dq.setMaxScanEntries(90000);
   qrp.addDominoQuery(dq, "sales_person = 'Trudi Ayton'", "coll2");
   ``` ([help.hcl-software.com](https://help.hcl-software.com/dom_designer/12.0.2/basic/H_ADDDOMINOQUERY_METHOD_JAVA.html?utm_source=openai))

3. **添加公式（可選）**：

   如果需要，可以使用 `addFormula` 方法為特定的排序欄位提供公式。例如：

   ```java
   qrp.addFormula("@lowercase(sales_first + \" \" + sales_last)", "sales_person", "coll2");
   ``` ([help.hcl-software.com](https://help.hcl-software.com/dom_designer/14.5.0/basic/H_ADDFORMULA_METHOD_JAVA.html?utm_source=openai))

4. **執行 `executeToView`**：

   ```java
   View resultView = qrp.executeToView("ResultViewName", 24);
   ```

   這將創建一個名為 "ResultViewName" 的視圖，並在 24 小時後過期。

## 注意事項

- **視圖的特性**：結果視圖是程序生成的，設計為在使用後被丟棄。它們不會自動刷新，需要手動刪除並重新創建以獲取最新數據。 ([help.hcl-software.com](https://help.hcl-software.com/dom_designer/14.5.0/basic/H_EXECUTETOVIEW_METHOD_JAVA.html?utm_source=openai))

- **安全性**：默認情況下，只有創建視圖的用戶或伺服器可以讀取視圖數據。您可以使用 `executeToView` 方法的參數來定義讀者列表，授予其他用戶或組讀取訪問權限。

通過上述步驟，開發者可以在 Java 中有效地使用 `QueryResultsProcessor` 的 `executeToView` 方法，將查詢結果保存為資料庫中的視圖，方便後續的數據處理和分析。
