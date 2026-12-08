---
title: "Domino REST API Quickstart Guide"
description: "This guide walks you through installing, configuring, and starting with HCL Domino REST API, covering steps from download to initial API requests."
pubDate: "2026-12-08T16:03:51+08:00"
lang: "en"
slug: "drapi-quickstart-guide"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Quickstart - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html"
  - title: "Post installation - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html"
  - title: "Using Swagger UI - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html" appears 4/10 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: drapi-quickstart-guide
-->

## Domino REST API Quickstart Guide

The HCL Domino REST API provides secure RESTful access to Domino servers and databases, enabling developers to interact with Domino using modern tools. This guide will walk you through the steps to install, configure, and start using the Domino REST API.

### 1. Download the Domino REST API

Begin by visiting the [My HCLSoftware](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) portal to download the latest version of the Domino REST API installer or Docker image suitable for your environment.

### 2. Install and Run the Domino REST API

Depending on your operating system, follow the appropriate installation guide:

- **Linux Server**:

  - Extract the downloaded installation file.
  - Run the installation script and follow the prompts to complete the installation.

- **Windows Server or Notes Client**:

  - Extract the downloaded installation file.
  - Run the installer and follow the prompts to complete the installation.

- **macOS Client**:

  - Extract the downloaded installation file.
  - Run the installation script and follow the prompts to complete the installation.

After installation, refer to the [Post Installation Configuration Guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html) to perform necessary configurations to ensure proper operation.

### 3. Configure and Manage

Post-installation, it's recommended to perform the following configurations to ensure a secure and fully functional setup:

- **Configure CORS**: Allow approved web applications to securely access the Domino REST API from different domains.

- **Check Connectivity**: Ensure that the installation is functioning correctly.

- **Secure Ports**: Encrypt communication between clients and the Domino REST API server.

- **Set Up Functional Accounts**: Establish dedicated accounts for management console, metrics endpoint, and health check functionalities.

- **Configure JWT**: Set up JSON Web Token (JWT) for authorization.

- **Manage Databases**: Secure and manage databases created during the installation process.

- **Expose Databases for REST API Access**: Create a Domino REST API schema and link it to a publicly visible scope to make databases accessible via REST API.

Detailed steps can be found in the [Post Installation Configuration Guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/configuration/index.html).

### 4. Use Swagger UI to Test the API

The Domino REST API includes Swagger UI, allowing you to visualize and interact with API endpoints. To use Swagger UI:

1. **Authorize**:

   - Open your browser and navigate to `http://localhost:8880/openapi/index.html`.
   - Select your server.
   - Expand `authentication`, then expand the `POST /auth` endpoint.
   - In the request body, enter your Domino REST API username and password, then click `Execute`.
   - If your credentials are valid, the response will include a JWT token.

2. **Test Endpoints**:

   - Using the obtained JWT token, you can test other endpoints, such as retrieving a list of views.

For detailed steps, refer to the [Using Swagger UI](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html) tutorial.

### 5. Further Learning

After completing the above steps, you can explore additional features of the Domino REST API, such as:

- **Creating and Managing Schemas and Scopes**: Define data structures and specify which forms and views are accessible via REST.

- **Using Postman or curl to Test the API**: These tools are invaluable for testing REST APIs.

- **Developing Applications**: Build applications using your preferred programming language based on the Domino REST API.

For more tutorials and guides, visit the [Domino REST API Documentation](https://opensource.hcltechsw.com/Domino-rest-api/).

By following this guide, you'll be able to successfully install, configure, and start using the HCL Domino REST API, providing modern RESTful access to your Domino applications.
