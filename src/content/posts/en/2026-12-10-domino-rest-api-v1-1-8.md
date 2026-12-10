---
title: "Domino REST API v1.1.8: New Features and Improvements"
description: "HCL released Domino REST API v1.1.8 on September 14, 2026, introducing experimental features, performance enhancements, and bug fixes. This article outlines the key updates in this version."
pubDate: "2026-12-10T19:08:53+08:00"
lang: "en"
slug: "domino-rest-api-v1-1-8"
tags:
  - "Release Notes"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Domino REST API v1.1.8 - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/whatsnew/v1.1.8.html"
  - title: "Update Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/howto/production/versionupdate.html"
  - title: "Introducing the Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html"
cover: "/covers/domino-rest-api-v1-1-8.webp"
coverStyle: "paper-craft"
---
On September 14, 2026, HCL released Domino REST API v1.1.8, bringing several new features and improvements aimed at enhancing developer experience and system performance.

## Experimental Features

This release introduces the following experimental APIs, extending integration capabilities with Domino applications and data:

- **CalDAV Extension API**: Allows clients to access and manage Domino calendar data using the CalDAV protocol.
- **CardDAV Extension API**: Provides standards-based access to Domino contacts and address book information.
- **DXL Extension API**: Enables programmatic access to Domino design elements through DXL-based operations.

These APIs are disabled by default and are provided for users to try and evaluate; they are not yet recommended for production use. To enable these features, refer to [Enable CalDAV, CardDAV, and DXL extension APIs](https://opensource.hcltechsw.com/Domino-rest-api/whatsnew/v1.1.8.html).

## Improvements and Fixes

- **Performance Enhancements**:
  - Enhanced the `GET v1/info` endpoint to include the Domino server canonical name in the API response.
  - Improved processing speed when retrieving form field values, especially when working with large numbers of documents.

- **Bug Fixes**:
  - Fixed functional issues across all PIM Calendaring endpoints.
  - Resolved issues with key rotation for Keycloak and other OIDC providers.

## Update Recommendations

Users are encouraged to update to the latest version of Domino REST API to take advantage of new features and improvements. For update procedures, see [Update Domino REST API](https://opensource.hcltechsw.com/Domino-rest-api/howto/production/versionupdate.html).

## Learn More

For more information about Domino REST API, refer to [Introducing the Domino REST API](https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html).
