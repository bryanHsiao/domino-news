---
title: "HCL Nomad Security Update: Addressing eMudhra Intermediate CA Certificate Vulnerability"
description: "HCL Nomad releases a security update to fix the eMudhra intermediate CA certificate vulnerability (CVE-2026-108015); users are advised to update to the latest version immediately."
pubDate: "2026-12-11T19:56:44+08:00"
lang: "en"
slug: "hcl-nomad-security-update"
tags:
  - "Security"
  - "Admin"
  - "Release Notes"
sources:
  - title: "Security Bulletin: A compromised credentials vulnerability in eMudhra's intermediate CA affects HCL Nomad for Android and HCL Nomad for iOS (CVE-2026-108015)"
    url: "https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135023"
  - title: "HCL Nomad for web browsers and HCL Nomad server on Domino 1.0.x Release Notes"
    url: "https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0090289"
  - title: "HCL Nomad – Apps on Google Play"
    url: "https://play.google.com/store/apps/details?hl=en_GB&id=com.lotus.nomad"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Inline-link diversity check failed: "https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135023&utm_source=openai" appears 6/12 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 1
slug: hcl-nomad-security-update
-->

HCL Nomad has recently released a security update addressing a vulnerability in eMudhra's intermediate CA certificates (CVE-2026-108015) affecting both Android and iOS platforms. This vulnerability could allow an unauthenticated network attacker to spoof server certificates, executing a man-in-the-middle (MITM) attack to intercept or modify the content of outbound TLS connections. ([support.hcl-software.com](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135023&utm_source=openai))

**Vulnerability Details**

- **CVE ID**: CVE-2026-108015
- **Description**: Private keys for eight of eMudhra's intermediate CA certificates have been compromised, impacting certificate trust for outbound network requests in HCL Nomad. An unauthenticated network attacker could exploit this to spoof server certificates, enabling MITM attacks to intercept or modify TLS connection content. ([support.hcl-software.com](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135023&utm_source=openai))
- **CVSS 3.1 Base Score**: 9.1 (Critical)

**Affected Products and Versions**

- HCL Nomad for Android versions prior to 1.0.83
- HCL Nomad for iOS versions prior to 1.0.59

**Remediation/Fixes**

Users are strongly advised to update to the following versions:

- Android: Version 1.0.83 or later
- iOS: Version 1.0.59 or later

Updates can be performed through your usual application update process. ([support.hcl-software.com](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135023&utm_source=openai))

**Additional Updates**

In addition to the security fix, recent updates to HCL Nomad include:

- **Android Version 1.0.22** (Released December 4, 2026): Introduced printing support. ([support.hcl-software.com](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0090289&utm_source=openai))
- **iOS Version 1.0.59** (Released October 30, 2026): Enhanced functionality for iPhone Duo, with the global action bar now displayed on the right side of the status bar. ([support.hcl-software.com](https://support.hcl-software.com/community?id=community_blog&sys_id=9804638147a0d3149b17e55a516d431b&utm_source=openai))

**Conclusion**

To ensure the security and optimal functionality of your HCL Nomad application, it is crucial to update to the latest version. For more information, please refer to the official release notes. ([support.hcl-software.com](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0090289&utm_source=openai))
