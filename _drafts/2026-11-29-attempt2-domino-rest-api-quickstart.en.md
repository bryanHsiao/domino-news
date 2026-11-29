---
title: "HCL Domino REST API Quickstart Guide"
description: "This guide walks you through installing, configuring, and starting with the HCL Domino REST API, covering steps from download to executing your first API request."
pubDate: "2026-11-29T11:33:09+08:00"
lang: "en"
slug: "domino-rest-api-quickstart"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Quickstart - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html"
  - title: "Introducing the Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html"
  - title: "Overview of using Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/references/usingdominorestapi/index.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html" appears 14/20 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: domino-rest-api-quickstart
-->

## Introduction

The HCL Domino REST API provides secure REST API access to HCL Domino servers and databases, enabling developers to interact with Domino using their preferred programming languages. This guide will walk you through the process of installing, configuring, and starting with the Domino REST API.

## Step 1: Download the Domino REST API

First, log in to the [HCLSoftware portal](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html) and download the latest Domino REST API installer or Docker image.

## Step 2: Install and Run the Domino REST API

Follow the [installation and configuration guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html) to install and start the REST API on your Domino server or Notes client. After installation, complete the post-installation steps to ensure proper operation.

## Step 3: Familiarize Yourself with Domino REST API Tools

- Explore the [Admin UI tutorial](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/index.html) for web-based API management.
- Understand core concepts such as [schemas and scopes](https://opensource.hcltechsw.com/Domino-rest-api/references/usingdominorestapi/index.html).
- Familiarize yourself with API testing tools like Postman and curl, which are invaluable for working with REST APIs.

## Step 4: Get Started with Your First Database

- Pick a database to work with, such as the sample demo.nsf.
- Create a schema that defines the data structure and what fields/forms you want to expose via REST. This is done using Domino Designer with appropriate developer access.
- Select views you want to expose through REST.
- Optionally, configure agents to be REST accessible.
- Create a scope (an externally visible alias for your database/API exposure) via the Domino REST API admin tools by a Domino administrator.

**Note**: Scopes should be lowercase and are part of your API URLs (`?dataSource=[scopename]`).

## Step 5: Try It Out

- Use one or more of the following methods to test your API:
  - The built-in Swagger UI for exploring available endpoints interactively.
  - Send API requests via Postman.
  - Use curl commands or the provided Domino REST API shell script for command-line testing.

## Additional Information

### Understanding Key Roles

- **Domino Developer**: Creates the API schemas defining accessible data in NSF databases.
- **Domino Administrator**: Creates and activates scopes and configures OAuth-compatible applications with client IDs and secrets.
- **Volt MX Administrator**: Configures middleware integration with Volt Foundry.
- **Application Developer**: Builds applications consuming Domino REST API endpoints via tools like Volt Iris, VS Code, or other frameworks.

Learn more about [Domino REST API roles](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html).

### Essential Endpoints

Ensure your endpoints are secure. Open a browser and verify that you can hit these endpoints:

| Endpoint | Port | Details |
| --- | --- | --- |
| Domino REST API Home Page | 8880 | Start page |
| Live Domino REST API | 8880 | Interact live with the API |
| Admin UI | 8880 | Login with an admin user. `LocalDomainAdmin` member |
| Management API | 8889 | Access to the log and runtime info |
| Prometheus Metrics | 8890 | Performance info in Prometheus format. Protected with basic authentication (metrics/metrics) |
| Health Check Endpoint | 8886 | Server health check endpoint as used by Kubernetes or OpenShift |
| Auth | 8880 | The endpoint, `[POST] http/s://${HOST}:8880/api/v1/auth`, is the default endpoint to exchange Domino web credentials for a JWT access token. For example, use the token in Postman request headers as a Bearer authentication header. You also can use your own IdP to gain access tokens |

## What's Next?

Depending on your goals, explore these further resources:

- Dive deeper into [installation and configuration](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html)
- Learn more about [using Domino REST API](https://opensource.hcltechsw.com/Domino-rest-api/references/usingdominorestapi/index.html)
- Explore internal workings and the security layer Barbican

## Join the Community and Give Feedback

Your feedback is valuable. Join the conversation and get help via:

- [HCLSoftware Digital Solutions Community Forum](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html)
- [OpenNTF Discord channel](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html)
- [Customer support information](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html): Contact Support
