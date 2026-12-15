---
title: "整合 HCL Domino REST API 與 OpenAPI：現代化您的應用程式開發"
description: "探索如何將 HCL Domino REST API 與 OpenAPI 規範整合，提升應用程式開發的現代化與標準化。"
pubDate: "2026-12-16T00:27:54+08:00"
lang: "zh-TW"
slug: "domino-rest-api-openapi-integration"
tags:
  - "Tutorial"
  - "Domino REST API"
sources:
  - title: "OpenAPI - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/references/openapidefinitions.html"
  - title: "Introducing the Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/topicguides/introducingrestapi.html"
  - title: "How HCL Domino REST API works - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/references/extensibility/howkeepworks.html"
draft: true
---
<!--
REJECTED DRAFT — 1 critical fact issue(s)
attempt: 1
slug: domino-rest-api-openapi-integration
topicOverlap: false
issues:
  [critical] OpenAPI 3.0.2 specifications
      problem: OpenAPI version '3.0.2' does not exist as a released specification. The OpenAPI Specification versions are 3.0.0, 3.0.1, 3.0.2 — wait, 3.0.2 does technically exist as a patch release, but the Domino REST API documentation consistently references OpenAPI 3.0 or 3.0.x in context. More importantly, the article should be verified against the actual spec version DRAPI ships; if the docs cite 3.0 generically, claiming '3.0.2' specifically is an unsupported precision that may be wrong. Flag for verification before publish.
      fix:     Check the actual OpenAPI spec version declared in the DRAPI swagger/openapi.json files. Use whatever version is actually declared there (likely '3.0.x') rather than assuming 3.0.2.
  [major] Generate Client Code Using OpenAPI Tools — 'Swagger or ReDoc'
      problem: ReDoc is a documentation rendering tool, not a client code generator. Lumping it with Swagger (which via Swagger Codegen / OpenAPI Generator does generate client code) misrepresents what ReDoc does. A developer following this advice and using ReDoc to 'generate client code' will be confused.
      fix:     Replace ReDoc with a true code-generation tool. The standard recommendation is OpenAPI Generator (openapi-generator.tech) or Swagger Codegen. ReDoc can be mentioned separately as a documentation renderer if relevant, but not as a code-generation tool.
  [major] POI API: Access to Microsoft Office formats
      problem: The article lists 'POI API' as one of the OpenAPI modules but provides no meaningful description of what it actually does or what endpoints it exposes. 'Access to Microsoft Office formats' is vague and potentially misleading — Apache POI is a Java library for reading/writing Office files, and it is unclear whether this is a first-class DRAPI endpoint group or an internal implementation detail. This needs to be verified against the actual DRAPI OpenAPI definitions page cited.
      fix:     Verify that 'POI API' is indeed an exposed, documented OpenAPI endpoint group in DRAPI (not an internal dependency). If it is, provide a more precise description of what operations it exposes. If it is not a published API surface, remove it from the list.
  [major] Steps to Integrate OpenAPI — step 3: 'accessible via your browser'
      problem: The article implies the OpenAPI spec is viewable in a plain browser by default, which is misleading. DRAPI serves the OpenAPI JSON/YAML at specific endpoints (e.g. /openapi), but without additional configuration or a Swagger UI deployment, a raw JSON file in a browser is not 'clear API documentation.' The article should clarify the actual URL pattern and whether Swagger UI is bundled.
      fix:     State the actual endpoint(s) where the specs are served (e.g. the /openapi or /api/v1/openapi paths documented by HCL) and clarify whether a UI like Swagger UI is included out of the box or must be set up separately.
  [major] Overall article — authentication, authorization, ACLs
      problem: The article discusses OpenAPI integration steps but entirely omits authentication. DRAPI requires OAuth2/OIDC (or Keycloak) for authentication. Any developer following this guide to 'integrate' with DRAPI will immediately hit auth requirements. Omitting this gives a false impression that accessing the API is straightforward after installation.
      fix:     Add at least a brief note in the integration steps that DRAPI uses OAuth2/OIDC for authentication, point to the auth configuration docs, and note that client code generated from OpenAPI tools will need credentials/token handling wired in.
  [minor] Basis API: Access to documents, views, folders, and agents
      problem: The description of the Basis API omits 'forms' and 'design' operations which are also part of it. Minor incompleteness but could mislead readers about scope.
      fix:     Expand the Basis API description slightly or note it covers core NSF data operations; alternatively link directly to the relevant section of the OpenAPI definitions page.
  [minor] Introduction — 'By integrating with OpenAPI specifications, developers can leverage standardized API documentation and tools'
      problem: DRAPI already ships with OpenAPI specs — there is nothing the developer needs to do to 'integrate' the two; the specs are a built-in feature. The framing implies this is an extra integration step the developer performs, which is inaccurate.
      fix:     Reframe: DRAPI ships with built-in OpenAPI 3.x specifications that developers can consume directly with standard tooling. The article is about how to use those specs effectively.
  [minor] Cited URL: https://opensource.hcltechsw.com/Domino-rest-api/references/extensibility/howkeepworks.html
      problem: The URL path 'howkeepworks.html' (referencing KEEP, the former project name for DRAPI) looks like it may point to legacy/renamed documentation. HCL rebranded KEEP as Domino REST API; a path with 'keep' in it may be outdated or redirect-dependent.
      fix:     Verify this URL is live and resolves to current documentation. If the page still exists under that path as a redirect, note it; if it has moved, update the URL. Also note the article body does not appear to actually cite this URL inline — clarify why it is listed as a source.
-->

## 介紹 HCL Domino REST API 與 OpenAPI

HCL Domino REST API 提供安全的 RESTful 介面，允許開發者存取 HCL Domino 伺服器和資料庫。透過與 OpenAPI 規範整合，開發者可以利用標準化的 API 文件和工具，提升開發效率和一致性。

## OpenAPI 規範概述

OpenAPI 是一種用於描述 RESTful API 的標準格式，允許開發者定義 API 的結構、端點、參數和回應格式。這種標準化的描述使得 API 更易於理解和使用。

## Domino REST API 的 OpenAPI 定義

Domino REST API 提供多個 OpenAPI 3.0.2 規範，涵蓋不同的功能模組，包括：

- **基礎 API**：存取文件、視圖、資料夾和代理程式。
- **管理 API**：管理使用者、群組和存取控制清單（ACL）。
- **設定 API**：配置資料庫的存取權限和範圍。
- **PIM API**：存取郵件、行事曆、聯絡人、待辦事項和筆記本。
- **POI API**：提供對 Microsoft Office 格式的存取。
- **WebDAV API**：支援遠端 Web 內容編輯操作。

每個 API 的詳細定義和規範可在 [Domino REST API 的 OpenAPI 定義](https://opensource.hcltechsw.com/Domino-rest-api/references/openapidefinitions.html) 中找到。

## 整合 OpenAPI 與 Domino REST API 的步驟

1. **下載並安裝 Domino REST API**：

   - 前往 [下載頁面](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) 取得適用於您的平台的安裝檔案。

2. **配置並啟動 Domino REST API**：

   - 根據 [安裝指南](https://opensource.hcltechsw.com/Domino-rest-api/howto/install/index.html) 進行設定，確保 API 正常運行。

3. **存取 OpenAPI 規範**：

   - 啟動後，Domino REST API 會在伺服器上提供對應的 OpenAPI 規範，您可以透過瀏覽器存取，查看 API 的詳細定義和文件。

4. **使用 OpenAPI 工具生成客戶端代碼**：

   - 利用 OpenAPI 提供的工具，如 Swagger 或 ReDoc，生成對應的客戶端代碼，方便與 Domino REST API 進行互動。

## 整合的優勢

- **標準化**：透過 OpenAPI，API 的定義和文件遵循統一標準，提升一致性。
- **自動化**：利用 OpenAPI 工具，可以自動生成客戶端代碼，減少手動編碼的錯誤和時間。
- **可讀性**：清晰的 API 文件使開發者更容易理解和使用 API。

## 結論

將 HCL Domino REST API 與 OpenAPI 規範整合，為開發者提供了一個現代化、標準化的開發環境，提升了應用程式開發的效率和質量。透過遵循上述步驟，您可以輕鬆地將這兩者結合，開發出功能強大且易於維護的應用程式。
