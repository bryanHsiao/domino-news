---
title: "Integrating HCL Domino REST API with OpenAPI: Modernizing Your Application Development"
description: "Learn how to integrate HCL Domino REST API with OpenAPI specifications to enhance and standardize your application development process."
pubDate: "2026-12-16T00:27:54+08:00"
lang: "en"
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

## Introduction to HCL Domino REST API and OpenAPI

The HCL Domino REST API provides a secure RESTful interface, allowing developers to access HCL Domino servers and databases. By integrating with OpenAPI specifications, developers can leverage standardized API documentation and tools, enhancing development efficiency and consistency.

## Overview of OpenAPI Specifications

OpenAPI is a standard format for describing RESTful APIs, enabling developers to define the structure, endpoints, parameters, and response formats of an API. This standardized description makes APIs easier to understand and use.

## OpenAPI Definitions in Domino REST API

The Domino REST API offers multiple OpenAPI 3.0.2 specifications covering various functional modules, including:

- **Basis API**: Access to documents, views, folders, and agents.
- **Admin API**: Management of users, groups, and access control lists (ACLs).
- **Setup API**: Configuration of database access and scopes.
- **PIM API**: Access to mail, calendar, contacts, to-dos, and notebooks.
- **POI API**: Access to Microsoft Office formats.
- **WebDAV API**: Support for remote web content authoring operations.

Detailed definitions and specifications for each API can be found in the [Domino REST API OpenAPI Definitions](https://opensource.hcltechsw.com/Domino-rest-api/references/openapidefinitions.html).

## Steps to Integrate OpenAPI with Domino REST API

1. **Download and Install Domino REST API**:

   - Visit the [Download Page](https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html) to obtain the installer suitable for your platform.

2. **Configure and Start Domino REST API**:

   - Follow the [Installation Guide](https://opensource.hcltechsw.com/Domino-rest-api/howto/install/index.html) to set up and ensure the API is running correctly.

3. **Access OpenAPI Specifications**:

   - Once running, the Domino REST API provides corresponding OpenAPI specifications accessible via your browser, allowing you to view detailed API definitions and documentation.

4. **Generate Client Code Using OpenAPI Tools**:

   - Utilize OpenAPI tools like Swagger or ReDoc to generate client code, facilitating interaction with the Domino REST API.

## Benefits of Integration

- **Standardization**: OpenAPI ensures that API definitions and documentation adhere to a unified standard, enhancing consistency.
- **Automation**: OpenAPI tools enable automatic generation of client code, reducing manual coding errors and time.
- **Readability**: Clear API documentation makes it easier for developers to understand and use the API.

## Conclusion

Integrating the HCL Domino REST API with OpenAPI specifications provides developers with a modern, standardized development environment, improving application development efficiency and quality. By following the steps outlined above, you can seamlessly combine these technologies to develop powerful and maintainable applications.
