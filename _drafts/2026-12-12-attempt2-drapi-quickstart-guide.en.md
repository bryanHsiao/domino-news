---
title: "Domino REST API Quickstart Guide"
description: "This guide walks you through installing, configuring, and starting with HCL Domino REST API, covering steps from download to initial API requests."
pubDate: "2026-12-12T20:13:08+08:00"
lang: "en"
slug: "drapi-quickstart-guide"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Quickstart - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html"
  - title: "Download Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html"
  - title: "Post installation - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html" appears 4/10 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: drapi-quickstart-guide
-->

## Domino REST API Quickstart Guide

The HCL Domino REST API provides secure RESTful access to Domino servers and databases, enabling developers to interact with Domino using modern tools. This guide will walk you through the steps to install, configure, and start using the Domino REST API.

### 1. Download the Domino REST API

First, download the appropriate Domino REST API installer or Docker image for your environment from the [My HCLSoftware portal](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html). Ensure you select the installer corresponding to your Domino version.

### 2. Install and Run the Domino REST API

After downloading, follow the [installation and configuration guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) to install and start the REST API on your Domino server or Notes client. After installation, complete the post-installation steps to ensure proper operation.

### 3. Configure CORS

To allow approved web applications, the Admin UI, and OAuth clients to securely access Domino REST API from different domains, hosts, or ports, you need to configure Cross-Origin Resource Sharing (CORS). Detailed steps are available in the [Post installation](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) guide.

### 4. Verify Connectivity

After installation, ensure connectivity works by accessing the following endpoints in your browser:

- Domino REST API Home Page: `http://localhost:8880`
- Admin UI: `http://localhost:8880/admin`

Replace `localhost` with your server address as appropriate.

### 5. Use Swagger UI for API Testing

The Domino REST API provides a Swagger UI to visualize and interact with the API endpoints. Access it by navigating to `http://localhost:8880/openapi/index.html` in your browser. For detailed instructions, refer to the [Using Swagger UI](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html) tutorial.

### 6. Make Your First API Request

Within the Swagger UI, you can try out your first API request, such as retrieving a list of documents from a database. Ensure you have obtained a valid JWT token and include it in your request for authorization. Detailed steps are provided in the [Quickstart guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html).

### Conclusion

By following these steps, you have successfully installed and configured the HCL Domino REST API and made your first API request. You can now explore and utilize the various features offered by the Domino REST API to integrate Domino with modern applications.
