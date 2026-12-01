---
title: "Using QueryResultsProcessor's executeToView Method in Java"
description: "This article explains how to use HCL Domino's QueryResultsProcessor class's executeToView method in Java to save query results as a view in the database, providing detailed steps and examples."
pubDate: "2026-12-01T19:34:03+08:00"
lang: "en"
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

In HCL Domino's Java development, the `QueryResultsProcessor` class offers a powerful method called `executeToView`, which allows developers to save query results as a view in the database. This is particularly useful for applications that require persistent query results for subsequent use.

## What is `executeToView`?

The `executeToView` method processes input document collections, applies specified sort columns and formulas, creates a results view, and returns the `View` object. Starting from Domino 14.0.0, you can customize the design of the created view by specifying a view name and a database to copy the design from. ([help.hcl-software.com](https://help.hcl-software.com/dom_designer/14.5.0/basic/H_EXECUTETOVIEW_METHOD_JAVA.html?utm_source=openai))

## Steps to Use `executeToView`

1. **Create a `QueryResultsProcessor` Instance**:

   ```java
   Database db = session.getDatabase("serverName", "database.nsf");
   QueryResultsProcessor qrp = db.createQueryResultsProcessor();
   ```

2. **Add Query Results**:

   Use the `addDominoQuery` method to add results from a `DominoQuery` to the `QueryResultsProcessor`. For example:

   ```java
   DominoQuery dq = db.createDominoQuery();
   dq.setMaxScanEntries(90000);
   qrp.addDominoQuery(dq, "sales_person = 'Trudi Ayton'", "coll2");
   ``` ([help.hcl-software.com](https://help.hcl-software.com/dom_designer/12.0.2/basic/H_ADDDOMINOQUERY_METHOD_JAVA.html?utm_source=openai))

3. **Add Formulas (Optional)**:

   If needed, use the `addFormula` method to provide formulas for specific sort columns. For example:

   ```java
   qrp.addFormula("@lowercase(sales_first + \" \" + sales_last)", "sales_person", "coll2");
   ``` ([help.hcl-software.com](https://help.hcl-software.com/dom_designer/14.5.0/basic/H_ADDFORMULA_METHOD_JAVA.html?utm_source=openai))

4. **Execute `executeToView`**:

   ```java
   View resultView = qrp.executeToView("ResultViewName", 24);
   ```

   This creates a view named "ResultViewName" that expires after 24 hours.

## Considerations

- **Characteristics of the View**: Results views are programmatically generated and designed to be discarded after use. They do not refresh automatically; to obtain more recent data, you need to delete the old view and recreate it. ([help.hcl-software.com](https://help.hcl-software.com/dom_designer/14.5.0/basic/H_EXECUTETOVIEW_METHOD_JAVA.html?utm_source=openai))

- **Security**: By default, only the person or server creating the view can read the view data. You can use the parameters of the `executeToView` method to define a reader list, granting read access to other users or groups.

By following the steps above, developers can effectively use the `executeToView` method of the `QueryResultsProcessor` in Java to save query results as a view in the database, facilitating subsequent data processing and analysis.
