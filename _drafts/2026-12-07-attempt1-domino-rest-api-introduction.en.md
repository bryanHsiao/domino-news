---
title: "Introduction to HCL Domino REST API"
description: "This article introduces the features, installation steps, and how to get started with HCL Domino REST API, helping developers and administrators quickly onboard."
pubDate: "2026-12-07T12:04:03+08:00"
lang: "en"
slug: "domino-rest-api-introduction"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Domino Server"
sources:
  - title: "Introducing the Domino REST API"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html"
  - title: "Quickstart - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html"
  - title: "Domino Administrators - What You Need to Know About the Domino REST API"
    url: "https://www.hcl-software.com/blog/domino/domino-administrators-what-you-need-to-know-about-the-domino-rest-api"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai" appears 10/20 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 1
slug: domino-rest-api-introduction
-->

## What is HCL Domino REST API?

The HCL Domino REST API provides a secure REST interface to access HCL Domino servers and databases. It aims to re-establish Domino as a modern, standards-compliant, cloud-native, and enterprise-level collaboration platform by adding contemporary REST APIs to Notes and Domino, enabling developers to use their preferred tools for development. ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai))

## Key Features

- **Security**: Inherits the security model of Notes and Domino. All access to databases requires authentication using JSON Web Token (JWT) and scopes. ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai))

- **Modern Java API**: Utilizes redesigned Java APIs that follow industry standards and best practices, offering a more modern development experience. ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai))

- **Public API based on OpenAPI 3.0**: Adheres to OpenAPI 3.0 standards, providing comprehensive interactive documentation for developers. ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai))

- **Extensible Architecture**: Supports multiple API versions, currently including admin, core, CI/CD, and PIM APIs, with the flexibility to extend as needed. ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html?utm_source=openai))

## Installation and Configuration

### Downloading Domino REST API

1. Log in to the [My HCLSoftware](https://my.hcltechsw.com/) portal.
2. On the Software Downloads page, click on HCL Domino.
3. Navigate to the "Tools, Connectors, and Integrators" section and click on Domino REST API.
4. Select the desired version and download the corresponding installer or Docker image. ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html?utm_source=openai))

### Installation and Running

Depending on your environment, choose the appropriate installation guide:

- **Domino Server on Linux**:
- **Domino Server or Notes Client on Windows**:
- **Notes Client on macOS**:
- **Domino Server on Docker**:

For detailed installation and configuration steps, refer to the official documentation. ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/howto/install/index.html?utm_source=openai))

## Quick Start

After installation, follow these steps to quickly start using the Domino REST API:

1. **Create a Schema**: Define a schema for an existing Domino database to specify accessible data through the API.
2. **Enable Forms, Views, Folders, Agents, and Document Items**: Specify which elements are accessible via the API.
3. **Activate the Schema**: Activate the schema by creating a scope.
4. **Test the API**: Use tools like `curl` or Postman to test API requests.
5. **Configure Applications**: In the Admin UI, configure applications by creating client_id and client_secret for OAuth authentication. ([opensource.hcltechsw.com](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html?utm_source=openai))

## Administrator Considerations

While the Domino REST API's features are primarily geared towards application development, administrators need to understand its installation, configuration, and monitoring. Since the Domino REST API runs on the Domino server, administrators are responsible for ensuring its proper installation, configuration, and monitoring to maintain service security and stability. ([hcl-software.com](https://www.hcl-software.com/blog/domino/domino-administrators-what-you-need-to-know-about-the-domino-rest-api?utm_source=openai))

## Conclusion

The HCL Domino REST API brings a modern development experience to the Domino platform, allowing developers to securely access Domino databases using their preferred tools and languages. By following the steps outlined above, you can quickly start using the Domino REST API and leverage its powerful features.
