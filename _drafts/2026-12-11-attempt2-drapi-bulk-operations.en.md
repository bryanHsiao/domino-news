---
title: "Performing Bulk Operations with HCL Domino REST API"
description: "This tutorial explains how to use the bulk operations feature of HCL Domino REST API to efficiently manage multiple documents, including bulk creation, updating, and deletion."
pubDate: "2026-12-11T19:56:58+08:00"
lang: "en"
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

## Introduction

Managing multiple documents in HCL Domino applications often requires performing the same operation on numerous records. The HCL Domino REST API offers bulk operations that allow developers to create, update, or delete multiple documents in a single API request, enhancing efficiency and reducing network overhead.

## Bulk Creating Documents

To create multiple documents simultaneously, use the `POST /bulk/create` endpoint. The request body should contain a JSON array of document data, with each document including the necessary fields and corresponding values.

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

A successful response will return the unique identifiers (UNIDs) for each created document.

## Bulk Updating Documents

To update existing documents in bulk, use the `POST /bulk/update` endpoint. The request body should contain a JSON array of document data, with each document including its UNID and the fields to be updated.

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

A successful response will confirm the update status for each document.

## Bulk Deleting Documents

To delete multiple documents at once, use the `POST /bulk/delete` endpoint. The request body should contain a JSON array of objects, each specifying the UNID of the document to be deleted.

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

A successful response will confirm the deletion status for each document.

## Considerations

- Ensure that each bulk operation request size is within the server's allowable limits to prevent timeouts or errors.
- When performing bulk updates or deletions, verify that the correct UNIDs are provided to avoid unintended modifications or deletions.

By leveraging the bulk operations feature of the HCL Domino REST API, developers can manage large sets of documents more efficiently, streamlining development processes and improving application performance.

For more information, refer to the [Domino REST API Documentation](https://opensource.hcltechsw.com/Domino-rest-api/index.html).
