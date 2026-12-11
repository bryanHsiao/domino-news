---
title: "I translated the HCL Domino REST API docs into Traditional Chinese (a community effort)"
description: "The official Domino REST API (DRAPI) docs are English-only — fine to read solo, a drag the moment you onboard colleagues or use them as team material. I localized the whole docs tree into Traditional Chinese: from the Quickstart, install and setup, and auth (Keycloak/OIDC/SAML), through the DXL Extension API, production hardening and the reference. Here's what it covers, what it is (unofficial, English governs, currently tracking v1.1.8), and where to read it."
pubDate: 2026-12-10T19:08:53+08:00
lang: en
slug: drapi-docs-zh-tw
tags:
  - "Domino REST API"
  - "Community"
sources:
  - title: "HCL Domino REST API docs (Traditional Chinese community translation)"
    url: "https://bryanhsiao.github.io/Domino-rest-api-zh-TW/"
  - title: "Domino REST API official docs (English original) — HCL"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/index.html"
  - title: "Translation source — GitHub (bryanHsiao/Domino-rest-api-zh-TW)"
    url: "https://github.com/bryanHsiao/Domino-rest-api-zh-TW"
relatedJava: []
relatedSsjs: []
cover: "/covers/domino-rest-api-v1-1-8.webp"
coverStyle: "paper-craft"
---
If you integrate with the Domino REST API, you can't dodge the docs — and the [official DRAPI documentation](https://opensource.hcltechsw.com/Domino-rest-api/index.html) is English-only. That's fine when you're reading solo; it's a drag the moment you're onboarding colleagues or using the docs as team material, where everyone snags on the same terms.

So I translated it into Traditional Chinese — not a few scattered pages, but the whole docs tree, mirrored: [HCL Domino REST API docs (Traditional Chinese community translation)](https://bryanhsiao.github.io/Domino-rest-api-zh-TW/).

## What it covers

Following the official structure, the main areas:

- **What's new**: release notes from v1.1.8 back to v1.1.2.
- **Tutorials**: Quickstart; install and setup across OSes and Docker; a 12-lab walkthrough; the Admin UI; Postman/curl; Swagger; OData.
- **How-to guides**: the web layer (CORS, nginx HTTPS proxy); IdP integration (Keycloak, Entra ID, SAML, OIDC); production hardening (metrics, ports, HTTPS, capacity planning).
- **Topic guides & Reference**: configuration, access control, schema and scopes, security (auth, JWT, encryption keys), the DXL Extension API, SDK, troubleshooting, limitations.

It roughly mirrors the whole official tree. A handful of pages (system requirements, a couple of external tutorials) still point back to the English originals rather than being force-translated.

## What it is (stated up front)

This is an **unofficial community translation**, and a few things are worth saying plainly so there's no confusion:

- **The English original governs.** The translation can lag, and can contain mistakes; where it disagrees with the [official docs](https://opensource.hcltechsw.com/Domino-rest-api/index.html), the official text wins.
- **Version**: it currently tracks **v1.1.8**. I try to keep up after official updates, but can't promise it's instant.
- **Source and licence**: translated from HCL's official docs, keeping the original copyright, under the Apache License 2.0.
- **Found a mistake?** Please open an issue on the [translation repo](https://github.com/bryanHsiao/Domino-rest-api-zh-TW) so we can fix it together.

## Where to read it

The docs site is at [bryanhsiao.github.io/Domino-rest-api-zh-TW](https://bryanhsiao.github.io/Domino-rest-api-zh-TW/), and the translation source lives in the [GitHub repo](https://github.com/bryanHsiao/Domino-rest-api-zh-TW).

For my own technical breakdown of this release itself — the experimental CalDAV/CardDAV, the new endpoints, and the breaking behaviour changes to check before upgrading — see [Domino REST API 1.1.8 released](/domino-news/en/posts/domino-rest-api-v1-1-8-release).
