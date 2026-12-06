---
title: "Domino REST API 1.1.8 Released: Experimental CalDAV/CardDAV, New PIM Endpoints, and Cluster Failover"
description: "HCL released Domino REST API (DRAPI) 1.1.8 on September 14, 2026, introducing experimental support for CalDAV, CardDAV, new PIM endpoints, and cluster failover capabilities."
pubDate: "2026-12-06T11:43:37+08:00"
lang: "en"
slug: "domino-rest-api-1-1-8-release"
tags:
  - "Release Notes"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Domino REST API 1.1.8 Released: Experimental CalDAV/CardDAV, New PIM Endpoints, and Cluster Failover"
    url: "https://bryanhsiao.github.io/domino-news/en/posts/domino-rest-api-v1-1-8-release/"
  - title: "Domino REST API v1.1.8 - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/whatsnew/v1.1.8.html"
  - title: "Architecting HCL Domino for High-Concurrency DRAPI Workloads"
    url: "https://developer.ds.hcl-software.com/t/architecting-hcl-domino-for-high-concurrency-drapi-workloads/172801"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - zh body must have >= 2 inline links, got 1.
  - en body must have >= 2 inline links, got 1.
attempt: 1
slug: domino-rest-api-1-1-8-release
-->

On September 14, 2026, HCL released Domino REST API (DRAPI) version 1.1.8, bringing several new features and improvements.

## Experimental Features: CalDAV, CardDAV, and DXL Extension APIs

This update introduces three experimental APIs:

- **CalDAV/CardDAV**: These standard protocols allow clients to connect directly to Domino's calendars and contacts. HCL notes that testing has been conducted only with Mozilla Thunderbird, so compatibility with other clients is not guaranteed.

- **DXL Extension API**: Provides access to and modification of Domino design elements, enabling export and application of design elements in DXL (Domino XML) format via REST API.

These features are disabled by default and are not recommended for production use. To enable any of them, place the corresponding JSON configuration file in the `keepconfig.d` directory, set the relevant `active` flag to `true`, and restart DRAPI.

## New Endpoints and Features

- **`GET pim-v1/attachmentnames/{unid}`**: Retrieves the list of attachments from a mail document, supporting protocol URLs and embedded file discovery.

- **`POST`/`PATCH pim-v1/calendarprofile`**: Creates or updates the authenticated user's calendar profile; `PATCH` updates individual settings.

- **`GET v1/lists/{name}`**: Adds the `computeTotalCount` parameter (defaulting to `true`), controlling whether the total count is computed; improvements to the `key` parameter and support for `scope=documents` in categorized views.

## Behavior Changes

- **`richTextAs`**: Now defaults to HTML.

- **`POST v1/query/qrp/json`**: Now requires a `forms` array.

- **`GET pim-v1/calendar/profile`**: Renamed to `calendarprofile`.

- **Calendar Entry Create/Update**: Now requires date, timezone, and duration information.

Before upgrading, it is recommended to read the [Domino REST API 1.1.8 Release Notes](https://bryanhsiao.github.io/domino-news/en/posts/domino-rest-api-v1-1-8-release/) for a comprehensive understanding of all changes and new features.
