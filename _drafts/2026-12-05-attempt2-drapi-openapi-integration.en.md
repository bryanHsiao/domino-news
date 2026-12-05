---
title: "Integrating HCL Domino REST API with OpenAPI: A Comprehensive Guide"
description: "This guide provides a detailed walkthrough on integrating HCL Domino REST API with OpenAPI, covering installation, configuration, and using Swagger UI for API testing, enabling developers to effectively leverage the capabilities of the Domino platform."
pubDate: "2026-12-05T12:07:36+08:00"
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
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html" appears 4/8 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: drapi-openapi-integration
-->

## Introduction

The HCL Domino REST API offers a secure RESTful interface, allowing developers to access HCL Domino servers and databases. By integrating with OpenAPI, developers can utilize standardized API specifications, enhancing development efficiency and ensuring API consistency.

## Installation and Configuration

### Download and Install

1. **Download the Installer**:
   - Log in to the [My HCLSoftware](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) portal and download the latest version of the Domino REST API installer suitable for your platform.

2. **Installation**:
   - Follow the official documentation instructions for your operating system to install the API.

### Configuration

1. **CORS Setup**:
   - Configure Cross-Origin Resource Sharing (CORS) to allow secure access to the Domino REST API from different domains. Detailed steps can be found in the [Post Installation](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) guide.

2. **JWT Configuration**:
   - Set up JSON Web Token (JWT) for authorization to ensure API security. Refer to the [Post Installation](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) documentation for more information.

## Using Swagger UI for API Testing

Swagger UI is an open-source tool that enables developers to visualize and interact with APIs.

1. **Access Swagger UI**:
   - Open `http://localhost:8880/openapi/index.html` in your browser (adjust the URL based on your server address).

2. **Obtain JWT Token**:
   - In Swagger UI, expand the `POST /auth` endpoint, enter your Domino REST API username and password, and click Execute to retrieve the JWT Token.

3. **Authorize**:
   - Click the "Authorize" button at the top right of the Swagger UI page and input the obtained JWT Token to authorize.

4. **Test API Endpoints**:
   - You can now use Swagger UI to test other endpoints, such as listing views or creating documents. Detailed steps are available in the [Using Swagger UI](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html) tutorial.

## Conclusion

By integrating the HCL Domino REST API with OpenAPI, developers can leverage standardized API specifications, enhancing development efficiency and ensuring API consistency. Following the steps outlined above, you will be able to successfully install, configure, and use Swagger UI to test your APIs, fully harnessing the capabilities of the Domino platform.
