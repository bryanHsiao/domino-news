---
title: "Guide to Performing Bulk Operations with HCL Domino REST API"
description: "This tutorial guides you on how to perform bulk operations using the HCL Domino REST API to efficiently handle large volumes of documents."
pubDate: "2026-12-07T12:04:17+08:00"
lang: "en"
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

## Introduction

When dealing with large volumes of documents, performing operations individually can be inefficient. The HCL Domino REST API offers bulk operations, allowing you to create, update, or delete multiple documents in a single request. This tutorial will guide you through utilizing these bulk operations to enhance efficiency.

## Prerequisites

Before you begin, ensure that you have:

- Installed and configured the HCL Domino REST API. Detailed steps can be found in the [Installation and Configuration Guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/index.html).
- Appropriate access permissions to the target database.
- Familiarity with basic REST API concepts and tools like Postman or curl.

## Using Bulk Operations

The Domino REST API supports bulk operations, enabling you to perform actions on multiple documents within a single request. This approach significantly reduces network latency and server load.

### Creating Multiple Documents

To create multiple documents at once, send a POST request to the `/bulk` endpoint with a request body containing an array of document objects. Each document object should include the necessary fields and data.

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

### Updating Multiple Documents

To update multiple documents, provide each document's unique identifier (such as UNID) along with the fields to be updated.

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

### Deleting Multiple Documents

To delete multiple documents, send a DELETE request to the `/bulk` endpoint with a request body containing a list of UNIDs of the documents to be deleted.

```json
DELETE /bulk
{
  "unids": [
    "ABCD1234",
    "EFGH5678"
  ]
}
```

## Considerations

- Ensure that the request body size for each bulk operation is within the server's allowable limits.
- In bulk operations, if an operation on a particular document fails, the API will return the corresponding error information. It is advisable to check the status of each document when processing the response.

## Conclusion

By utilizing the bulk operations of the HCL Domino REST API, you can efficiently perform create, update, and delete actions on large volumes of documents, thereby enhancing your application's performance and responsiveness. For more detailed information, refer to the [Domino REST API Tutorials](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/index.html).
