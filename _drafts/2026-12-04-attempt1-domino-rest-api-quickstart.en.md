---
title: "Domino REST API Quickstart Guide"
description: "This article provides a quickstart guide for HCL Domino REST API, covering steps from downloading and installing to initial configuration, helping you get started quickly."
pubDate: "2026-12-04T06:00:10+08:00"
lang: "en"
slug: "domino-rest-api-quickstart"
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
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html" appears 12/16 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 1
slug: domino-rest-api-quickstart
-->

## Domino REST API Quickstart Guide

The HCL Domino REST API provides secure RESTful access to Domino servers and databases, enabling developers to interact with Domino using modern tools and languages. This guide walks you through the steps from downloading and installing to initial configuration, helping you get started quickly.

### 1. Download Domino REST API

First, download the latest version of the Domino REST API installer or Docker image from the [My HCLSoftware portal](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html). Depending on your Domino version, select the appropriate installation file. For example, for Domino 14.5, you can choose:

- `Domino_REST_API_V1.1.5_R14.5_Docker.tar.gz`
- `Domino_REST_API_V1.1.5_R14.5_Installer.tar.gz`

### 2. Install and Run Domino REST API

After downloading, follow the [installation and configuration guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) to install and start the REST API on your Domino server or Notes client. After installation, complete the post-installation steps to ensure proper operation.

### 3. Configure CORS

To allow approved web applications, the Admin UI, and OAuth clients to securely access Domino REST API from different domains, hosts, or ports, you need to configure Cross-Origin Resource Sharing (CORS). Detailed configuration steps can be found in the [post-installation configuration guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html).

### 4. Check Connectivity

After installation, ensure connectivity works. You can check this by accessing `http://localhost:8880/openapi/index.html` in your browser to view the Swagger UI and test the API using the provided tools.

### 5. Secure Ports

In a production environment, ensure encrypted communication between any client and the Domino REST API server. Domino REST API uses multiple ports; refer to the [post-installation configuration guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) to learn how to secure them.

### 6. Set Up Functional Accounts

Certain endpoints require functional accounts to access, such as the management console (port 8889), metrics endpoint (port 8890), and health check (port 8886). Follow the instructions in the [post-installation configuration guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) to set up these accounts.

### 7. Configure JWT

Domino REST API uses JSON Web Token (JWT) for authorization. To use Domino REST API without deploying an external Identity Provider (IdP), you can configure Domino REST API to provide a JWT after authentication with Domino credentials. Detailed steps are available in the [post-installation configuration guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html).

### 8. Manage Databases

During installation, certain databases are created on the Domino server. These databases must be secured and managed like other production databases. Refer to the [post-installation configuration guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) for management instructions.

### 9. Expose Databases to REST API Access

To make a database accessible via the Domino REST API, create a Domino REST API schema and link it to a publicly visible scope. The schema defines which documents, views, folders, and agents are accessible via HTTP calls. Detailed steps are provided in the [post-installation configuration guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html).

By completing these steps, you will have successfully installed and configured the Domino REST API, ready to begin development and integration work.
