---
title: "Domino's Apache Axis RCE (CVE-2026-90436): 9.8 is the upstream score, Domino's own is 8.1 — and it's not exposed out of the box"
description: "On 2026-12-10 HCL published a security bulletin listing Domino as affected by CVE-2026-90436 — a CVSS 9.8 unauthenticated remote-code-execution flaw in Apache Axis. But the 'CVSS 9.8 affects Domino' headline needs three things read correctly: 9.8 is Apache Axis's upstream score, while HCL's in-context score for Domino is 8.1 (attack complexity High, not Low); this isn't a bug in Domino's own code but in the copy of Apache Axis 1.x that Domino embeds to run Web Service design elements; and a stock Domino server isn't exposed — only an NSF you deployed with a custom Web Service Provider puts a SOAP endpoint on Axis where it can be reached. This covers what the flaw is, why HCL is the one shipping the advisory, whether you're actually exposed, and which fixpack fixes which version."
pubDate: 2026-12-15T07:30:00+08:00
lang: en
slug: domino-axis-rce-cve
tags:
  - "Domino Server"
  - "Security"
  - "Admin"
  - "News"
sources:
  - title: "Security Bulletin: HCL Domino is affected by a Remote Code Execution (RCE) vulnerability in Apache Axis (CVE-2026-90436) — HCL Support (official, KB0135975)"
    url: "https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135975"
  - title: "HCL Domino Fix releases for CVE-2026-90436 — HCL Support (official, KB0136008; the websvc.jar swap for older versions + download links)"
    url: "https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0136008"
  - title: "CVE-2026-90436 — official CVE record (cve.org; Apache Axis 1.x SOAP Fault deserialization RCE)"
    url: "https://www.cve.org/CVERecord?id=CVE-2026-90436"
  - title: "Apache Axis 1.x patch commit (apache/axis-axis1-java; the one the HCL advisory points to)"
    url: "https://github.com/apache/axis-axis1-java/commit/41f3b4e8d04e310ca81f86b92630ab2c11d608bd"
  - title: "Web services in Domino Designer — HCL Domino 14.5 Designer Help (official; the Web Service provider design element)"
    url: "https://help.hcl-software.com/dom_designer/14.5.0/basic/H_WEB_SERVICES_WEB_DOMINO_DESIGNER.html"
  - title: "Creating web service consumers — HCL Domino 14.5 Designer Help (official; how web service support evolved across 7.0 / 8.0 / 8.5)"
    url: "https://help.hcl-software.com/dom_designer/14.5.0/basic/H_INCORPORATING_WEB_SERVICES_LIBRARY.html"
cover: "/covers/domino-axis-rce-cve.webp"
coverStyle: "bw-grain"
---

You probably clicked in after seeing a "CVSS 9.8 affects Domino" headline. 9.8 is the top critical band, unauthenticated remote code execution, and on a Domino server that sounds alarming.

Here's the conclusion first, so you neither panic for nothing nor wave it off because it's "not exposed by default": this isn't a bug in Domino's own code — it's in the copy of [Apache Axis 1.x](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0135975) that Domino embeds to run its **Web Service design elements**. 9.8 is Apache Axis's upstream score; HCL recomputed an in-context score for Domino and it's **8.1**. And a stock Domino server **isn't exposed** — you have to have deployed a custom Web Service Provider in an NSF before there's a SOAP endpoint running on Axis that anyone can hit.

So this answers the three questions you'll actually ask: what the flaw is, why HCL is the one shipping the advisory (when it's an Apache component), whether you're exposed, and which version to go to.

---

## TL;DR

- **CVE-2026-90436**: a deserialization flaw in how Apache Axis 1.x parses an **inbound SOAP `<Fault>`** message, letting an unauthenticated attacker make Axis load and instantiate an arbitrary class → remote code execution. Affects all Axis 1.x through 1.4.
- **Keep the two scores apart**: upstream **9.8 (Critical)**, vector `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H`; HCL's **in-context 8.1 (High)**, recomputed for how the library is leveraged inside Domino — the difference is `AC:L` → `AC:H` (landing it needs specific conditions, see below).
- **Why HCL ships it**: Apache Axis isn't a random dependency — it's the SOAP engine under Domino's [Web Service (provider) design element](https://help.hcl-software.com/dom_designer/14.5.0/basic/H_WEB_SERVICES_WEB_DOMINO_DESIGNER.html). HCL bundles it, so HCL patches its own copy and ships it as a Domino fixpack.
- **Not exposed out of the box**: the bulletin's own words, "The issue is not exposed out of the box." Only an NSF deployed with a custom Web Service Provider opens a SOAP endpoint on Axis. No provider = nothing listening = not exposed.
- **Affected versions**: Domino 12, 14, 14.5, 14.5.1 (earlier may be too).
- **Fix**: Domino **14.5.1 Fixpack 2**, **14.0 Fixpack 5 Interim Fix 1**, **12.0.2 Fixpack 8 Interim Fix 1** and later. Not at those levels and can't upgrade yet: swap `websvc.jar` per KB0136008 (except 14.5.1, which HCL points to FP2; see the table below). **Workaround: none.**
- Tracked as SPR #EPORDZRTZB; bulletin published 2026-12-10, in-context score added 12-11, earlier-version fixes added 12-14.

---

## What the flaw is

Per the description the HCL bulletin quotes: when Apache Axis 1.x parses an **inbound SOAP `<Fault>`**, and that fault carries a `<detail><exceptionName>` element, Axis **loads** the class named there; and if a String `<data>` element is also present, it **instantiates** that class through its String constructor — all of this **before** checking that the result is actually an `AxisFault`.

Two points stack up:

1. **Loading the class alone runs its static initializer.** With a "suitable" class on the classpath (a static block or String constructor with a useful side effect), that routes to remote code execution.
2. **The fault is parsed while the engine resolves the target service, before any per-service handler chain runs.** So even if you've put an authentication handler on that web service, it doesn't help — auth hasn't had its turn yet when the class gets loaded. That's why upstream rates it 9.8, `PR:N` (no privileges), `AC:L`.

In one line: an attacker POSTs a crafted SOAP Fault to an Axis endpoint and, without logging in, gets the server to load/run a class.

## What it still takes to turn into RCE

As an attack, the steps are short: the attacker POSTs a `<soap:Fault>` to a reachable Axis endpoint, with a `<detail>` containing an `<exceptionName>` (the full class name to load) and optionally a String `<data>` element (the string fed to that class's String constructor). The public write-ups stress that this request needs no valid operation, session, or credentials.

The root cause is one line of code: when the old Axis loads that class, the `initialize` flag on `Class.forName` was hardcoded to `true`, so **the moment the class is loaded its static initializer runs**, before any type check happens; and if `<data>` is present, the class's String constructor is then invoked reflectively, again before the `(AxisFault)` cast. The patch commit (linked below) targets exactly this chain: it loads with `initialize=false` and gates the constructor call behind `AxisFault.class.isAssignableFrom(...)` to reject non-AxisFault classes.

But there's a limit, and it's why HCL pushes the in-context score down to **8.1 / AC:H**: the attacker **can't load arbitrary code, only a class already on the target's classpath**. Think of a burglar who can get into your house but can't bring any tools: the safe only opens if there happens to be a crowbar lying around.

Security people call that crowbar a **gadget**: a class that's already on the server and normally harmless, but does something dangerous as soon as it's loaded or created, so an attacker can borrow it. The usual example is Spring's `ClassPathXmlApplicationContext`: hand it a URL and, on creation, it fetches the config file there and builds whatever objects the file describes. Point that URL at the attacker's own host and their code runs. So there's no universal copy-paste PoC; whether it lands, and how far, depends on what's on that Domino app's classpath, and the advisory ships no PoC. That's not a reason to shrug it off — it's in CISA KEV and rated automatable — just that "exposed" isn't the same as "already owned"; the attacker still needs a class they can borrow.

## Why HCL is shipping the advisory when it's an Apache component

Fair question — the flaw is in Apache Axis, so why is it filed against Domino, published by HCL's PSIRT?

Because **Apache Axis 1.x is the SOAP engine under Domino's "Web Service" feature.** When you build a Web Service Provider design element in Domino Designer (implementation in LotusScript or Java, Domino generates the WSDL and opens a SOAP endpoint on the server), that endpoint's SOAP handling runs on the embedded Axis. The evidence is in the docs themselves: among Domino's predefined web-service classes is a Fault class that extends `lotus.domino.axis.AxisFault` — that `lotus.domino.axis` package name is the direct fingerprint of Apache Axis code pulled into Domino's namespace.

So this is the standard "embedded-component vulnerability" path: the library is someone else's, but it ships inside HCL's product serving HCL's own feature, so HCL patches the copy they bundle and delivers it as a Domino fixpack. It's the same situation as [the eMudhra certificate case](/domino-news/en/posts/notes-client-emudhra-ca-cve/) — a CVE lists Domino as affected, but the root is in a third party Domino pulls in (that time, CAs in Java's trust store; this time, the web-service engine).

## Are you actually exposed

This is the one to ask first. There's a single test: **do you have a custom Web Service Provider design element deployed in a production NSF?**

- **No** → a stock Domino server doesn't open an Axis SOAP endpoint on its own; nothing is listening, and this path can't reach you. That's exactly what "not exposed out of the box" means.
- **Yes** → you have one or more SOAP endpoints running on Axis, reachable externally (or on the intranet), and you're in the exposure surface. The typical case is an integration NSF that opened a web service so an external system can POST SOAP in.

How to find them: in Domino Designer, Web Service Provider design elements live under **Code** in the application navigator; an NSF with a provider serves its WSDL from a URL on the server. Inventory your production apps for these elements and you know how big your exposure surface is.

A note on version history: the Web Service design element has been around since **Domino 7.0**, so don't limit the inventory to newer systems — integration NSFs that have been running for well over a decade need checking too (HCL lists 12 / 14 / 14.5 / 14.5.1 as affected and notes that earlier versions may also be impacted). Calling out to external services [arrived in stages](https://help.hcl-software.com/dom_designer/14.5.0/basic/H_INCORPORATING_WEB_SERVICES_LIBRARY.html): in 7.0 and before you wrote your own consumer in Java, 8.0 added calls through special script libraries, and 8.5 brought today's Web Service Consumer design element.

HCL's drop from 9.8 to an in-context **8.1**, changing `AC:L` (low attack complexity) to `AC:H` (high), reflects exactly this: inside Domino's usage, actually turning it into RCE still needs the right conditions — a class the attacker can borrow (a gadget) happening to be on the classpath, among others — it isn't "endpoint exists, therefore boom." But 8.1 is still High — if you have a provider, don't sit on it just because it isn't a 9.8.

### Does a Web Service Consumer count?

Good question, because a SOAP `<Fault>` isn't only a request someone sends you — it can also be the response a service returns when you call out to it. At first I could only say "plausible in theory"; after tracing the Axis source I can be more precise — three points:

- **Provider (you host a service) is the only direction anyone states officially, and the one being exploited.** HCL's bulletin, the public technical write-ups, and even the fix commit message all describe an attacker sending an inbound SOAP Fault to a service endpoint, force-parsed during dispatch, before authentication — the victim is the host side. The products actually hit (Confluence, N-central) are hosting products too.
- **Consumer (you call an external service) is confirmed in the code to reach the same path.** Tracing the Axis source: when a `<Fault>` appears in a SOAP body, the generic `BodyBuilder` always routes it to `SOAPFaultBuilder` → `SOAPFaultDetailsBuilder` → `exceptionName` → `ClassUtils.forName`; and `BodyBuilder`'s **only** request/response flag is used in the RPC branch, **not** the Fault branch — so this fault deserialization is **direction-independent**. The client runs it too when `invoke()` reads the response body (and the fix commit shows the class load on that path was `Class.forName(..., true)` before the fix, so loading ran the static initializer). So a consumer calling a **remote service an attacker controls, has compromised, or can MITM**, which returns a crafted Fault, **does** reach that class-loading code.
- **But two boundaries, stated plainly.** One, **no official advisory or public analysis documents or demonstrates the consumer direction** — this is my own conclusion from reading the source, not something HCL says, and there's no PoC. Two, it's **conditional**: the consumer has to be one that calls a target you don't control, and Domino has to have a class installed that the attacker can borrow (the gadget, or "crowbar," from earlier) — it isn't "call out and you're hit."

So what should you actually do? The fix is in the parsing code that both directions share, so **one update covers both**, and you don't have to work out which kind you have first. If you have many systems and need to patch in batches, go in this order:

1. **Providers reachable from outside without logging in**: first, because this is the side the known attacks hit.
2. **Consumers that call external SOAP services** you don't fully control: the advisory only mentions providers, but going by the code these are in scope too, so don't skip them.
3. **Consumers that only call internal or fixed endpoints you trust**: much lower risk, so they can go last.

## Where it's fixed and what to do

There are two ways to fix it: **install a fixpack / interim fix**, or **swap a single `websvc.jar`**. Both can come up within the same version line; what decides it is **which FP you're on right now**. Find the one row that matches your current version:

| You're running | Recommended | If you can't upgrade yet |
|---|---|---|
| 14.5.1 (below FP2) | Install **14.5.1 FP2** | The KB lists no jar option; it points to FP2 |
| 14.5 (not 14.5.1) | Upgrade to **14.5.1 FP2** | Swap the jar (14.5.x download) |
| 14.0 FP5 | Add **IF1** | N/A, the KB points to IF1 |
| 14.0 through 14.0 FP4 | Upgrade to **14.0 FP5**, then add **IF1** | Swap the jar (14.0.x download) |
| 12.0.2 FP8 | Add **IF1** | N/A, the KB points to IF1 |
| 12.0, 12.0.1, 12.0.2 through 12.0.2 FP7 | Upgrade to **12.0.2 FP8**, then add **IF1** | Swap the jar (12.0.x download) |
| 9.x / 10.x / 11.x | Upgrade to a fixed version above | Requires **active Extended Support**; contact HCL Software Customer Support |

If you're already on 14.5.1 FP2, 14.0 FP5 IF1, 12.0.2 FP8 IF1 or later, the fix is included and there's no jar to swap.

The jar-swap steps are in [KB0136008](https://support.hcl-software.com/csm?id=kb_article&sysparm_article=KB0136008) (added to the bulletin on 12-14). What you're replacing is the embedded Axis / web-service engine from earlier:

- Locate `websvc.jar`: under `<PROGDIR>\jvm\lib\ext\` for 12.0.x, `<PROGDIR>\ndext\` for 14.0.x / 14.5, and `/qibm/proddata/lotus/dominoXXXXXX/` on os400.
- Back it up to another directory → shut down Domino → replace it with the matching version from the download → restart.
- Two gotchas: the swap can be applied on top of existing hotfixes (no new combined hotfix needed); but **if you later upgrade or apply a fixpack that's still below the fixed versions above, it overwrites the jar and you have to swap it again**. For example, swap the jar on 14.0 FP3, then move to FP4, and you need to redo it.

**There's no workaround** — the Workarounds field says None, so don't expect to toggle a setting to block it; the practical path is the fixpack / interim fix, or the `websvc.jar` swap per KB0136008.

As for the upstream side, there's nothing to wait for: Apache Axis 1 is **EOL**, Apache has stated it won't ship a 1.x release fixing this, and the recommendation is to migrate to Axis2 or apply [the patch commit](https://github.com/apache/axis-axis1-java/commit/41f3b4e8d04e310ca81f86b92630ab2c11d608bd) yourself. HCL has effectively done the "patch the bundled Axis" step for you, so a Domino fixpack is your channel to the fix.

## Some context: this Axis flaw is already being exploited

Worth knowing, without scaring yourself: CVE-2026-90436, the Axis flaw itself, is **already being exploited in the wild** and is in the US CISA KEV (Known Exploited Vulnerabilities) catalog; the publicly reported targets are **other** products built on Axis 1.x (such as Atlassian Confluence and N-able N-central), and there's no public report of in-the-wild attacks against Domino specifically. But it's the same engine, the flaw needs no authentication, and it's easy to scan for automatically — so "someone else's Axis is getting hit" is a reason to patch Domino's copy early, not an excuse that "it's not Domino they're hitting."

From here, three steps:

1. **Take inventory**: check your production NSFs for Web Service Providers, and for Consumers that call external services. If you have neither, there's no rush.
2. **Update**: if you have either one, find your current version in the table above, then install the fixed release or swap `websvc.jar`.
3. **Clean up while you're there**: check whether those externally reachable web services are still being used, and shut down the ones that aren't.
