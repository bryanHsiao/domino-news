---
title: "Integrating HCL Domino REST API with OpenAPI: From Swagger UI to Application Development"
description: "This tutorial guides you on integrating HCL Domino REST API with OpenAPI, from exploring the API using Swagger UI to implementing these APIs in your application."
pubDate: "2026-12-16T00:28:06+08:00"
lang: "en"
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

## Introduction

The HCL Domino REST API provides a secure set of RESTful APIs that allow developers to access HCL Domino servers and databases. By integrating with OpenAPI, developers can more easily explore, understand, and implement these APIs. This tutorial will guide you from using Swagger UI to explore the API to implementing these APIs in your application.

## Exploring Domino REST API with Swagger UI

Swagger UI is an open-source tool that allows you to interactively explore and test APIs. To use Swagger UI to explore the Domino REST API, follow these steps:

1. **Access Swagger UI**:
   - Open your browser and navigate to `http://localhost:8880/openapi/index.html`.
   - If your Domino REST API is deployed on a remote server, replace `localhost` with your server address.

2. **Select Server**:
   - In the "Servers" dropdown at the top of the page, select your server.

3. **Obtain JWT Token**:
   - Expand the `POST /auth` endpoint.
   - In the request body, enter your Domino REST API username and password.
   - Click "Execute" to obtain the JWT token.

4. **Authorize**:
   - Click the "Authorize" button at the top of the page.
   - In the dialog that appears, paste the obtained JWT token into the "jwt (http, Bearer)" value field.
   - Click "Authorize" to complete the authorization.

After completing these steps, you can use Swagger UI to interactively test and explore various endpoints of the Domino REST API.

## Implementing Domino REST API in Your Application

To implement the Domino REST API in your application, follow these steps:

1. **Choose an Appropriate Programming Language and Framework**:
   - The Domino REST API is based on standard RESTful APIs, so you can use any programming language and framework that supports HTTP requests, such as JavaScript, Python, Java, etc.

2. **Set Up HTTP Requests**:
   - Using your chosen programming language and framework, set up HTTP requests to call the endpoints of the Domino REST API.
   - Include the previously obtained JWT token in the request headers for authorization.

3. **Handle API Responses**:
   - Process the responses received from the API and implement the corresponding logic in your application.

By following these steps, you can successfully integrate and implement the Domino REST API in your application.

## Conclusion

By integrating the HCL Domino REST API with OpenAPI, developers can more easily explore, understand, and implement these APIs. Using Swagger UI, you can interactively test and explore the API, and implement these APIs in your application to meet your business needs. For more detailed information, refer to the [OpenAPI Definitions and Specifications](https://opensource.hcltechsw.com/Domino-rest-api/references/openapidefinitions.html) and [Using Swagger UI](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html).
