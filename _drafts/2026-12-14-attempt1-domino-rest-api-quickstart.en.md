---
title: "Domino REST API Quickstart Guide"
description: "This guide assists users with HCL Notes and Domino experience to quickly install, configure, and start using the Domino REST API, covering steps from downloading and installation to making API requests using Swagger UI."
pubDate: "2026-12-14T18:32:24+08:00"
lang: "en"
slug: "domino-rest-api-quickstart"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Quickstart - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html"
  - title: "Installation and configuration - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/index.html"
  - title: "Using Swagger UI - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html"
draft: true
---
<!--
REJECTED DRAFT — topic overlap with **drapi-docs-zh-tw** + 1 critical fact issue(s)
attempt: 1
slug: domino-rest-api-quickstart
topicOverlap: true (overlapWith=drapi-docs-zh-tw)
issues:
  [critical] Step 1: Download the Domino REST API — "log in to the My HCLSoftware portal" hyperlinked to https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html
      problem: The hyperlink text says 'My HCLSoftware portal' (the HCL software download portal at hclsoftware.com) but the URL points to the HCL open-source documentation quickstart page on opensource.hcltechsw.com. These are completely different destinations. A reader clicking the link expecting the download portal will land on a documentation page instead.
      fix:     Either link 'My HCLSoftware' to the actual portal URL (https://my.hclsoftware.com or similar) and separately link the quickstart doc, or rewrite the sentence to say 'Follow the Quickstart guide' and point directly to the docs URL as written.
  [major] Step 2: Install and Run the Domino REST API — "install and start the REST API on your Domino server or Notes client"
      problem: DRAPI is a Domino server add-in task (HTTP task extension). Installing it on a Notes client is a supported but very narrow developer/local scenario. Presenting 'Domino server or Notes client' as equally valid options without qualification is misleading for a production-oriented quickstart guide — most readers should be targeting a Domino server.
      fix:     Clarify that the primary deployment target is a Domino server, and that the Notes client installation is a local development option only.
  [major] Step 3: Use Swagger UI — "generating a JWT token and making API requests"
      problem: DRAPI supports multiple authentication mechanisms (Domino-issued JWT, Keycloak/OIDC, SAML). Saying only 'generating a JWT token' implies a single auth path and omits the Keycloak/OIDC flow that is the recommended production path. This is especially notable given that the site already published a Traditional Chinese translation article ([drapi-docs-zh-tw]) that explicitly calls out 'auth (Keycloak/OIDC/SAML)' as a major docs section.
      fix:     Mention that authentication options include both the built-in Domino JWT path (suitable for quick testing) and Keycloak/OIDC/SAML for production, and direct readers to the auth section of the docs.
  [major] Article as a whole — depth and substance
      problem: The article is almost entirely a list of hyperlinks to the official HCL documentation with one-sentence descriptions. It adds no original technical content, no code examples, no explanation of concepts (Scope, Schema, ACL requirements, the Admin UI, etc.), and no lessons learned. As a news/editorial article this provides negligible value beyond a bookmarks list.
      fix:     Either expand with original technical content (e.g. walk through configuring a database Scope, explain the Schema model, show a curl or Postman example) or reframe it explicitly as a 'curated link roundup' with more editorial context about why each resource matters.
  [minor] Introduction — "Domino REST API"
      problem: The product's official name used by HCL in its own documentation is 'HCL Domino REST API' (also abbreviated DRAPI). The article drops 'HCL' in the introduction and throughout.
      fix:     Use the full name 'HCL Domino REST API' on first mention, then 'Domino REST API' or 'DRAPI' for subsequent references.
  [minor] Additional Resources section
      problem: The three bullet points ('Installation and Configuration', 'Usage Guides', 'Security Configuration') are not hyperlinked, making them useless as navigation aids. The article already linked the install guide in Step 2 but does not repeat or expand it here.
      fix:     Either link each bullet to the relevant documentation section or remove the section — unlinked resource mentions in a web article serve no purpose.
-->

## Introduction

The Domino REST API provides secure REST API access to HCL Domino servers and databases, enabling developers to interact with Domino applications using modern tools. This guide is designed to help users with experience in HCL Notes and Domino quickly install, configure, and start using the Domino REST API.

## Step 1: Download the Domino REST API

First, log in to the [My HCLSoftware](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/quickstart.html) portal and download the latest version of the Domino REST API installer or Docker image.

## Step 2: Install and Run the Domino REST API

Follow the steps outlined in the [Installation and Configuration Guide](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/index.html) to install and start the REST API on your Domino server or Notes client. After installation, complete the post-installation steps to ensure proper operation.

## Step 3: Use Swagger UI to Make API Requests

Once installed, you can use Swagger UI to visualize and interact with the Domino REST API endpoints. Refer to the [Using Swagger UI](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/swagger.html) tutorial for instructions on generating a JWT token and making API requests.

## Additional Resources

- **Installation and Configuration**: Detailed steps to install and configure the Domino REST API for a production-ready deployment.

- **Usage Guides**: Learn more about using the Domino REST API, including the Admin UI, Postman, and curl.

- **Security Configuration**: Understand how to configure CORS and other security settings to protect your Domino applications.

By following this guide, you'll be able to quickly get up and running with the Domino REST API, enhancing the modernization and integration capabilities of your Domino applications.
