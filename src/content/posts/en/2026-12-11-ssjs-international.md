---
title: "International in SSJS: in XPages it gives you the server's regional settings, not the user's"
description: "An XPages app wants to format dates the way the user expects, so the reflex is session.getInternational(). The catch: SSJS runs on the server, and International reflects the operating environment of the machine the code runs on — the server's regional panel, not the visiting user's browser locale. For a web app whose users span locales, that's almost never what you want. This covers what International reflects in SSJS (a read-only mirror: date order, separators, 24-hour, currency, TimeZone, the isDST format flag), why that machine is the server for XPages, and what to use instead to format for the user's locale (the view's locale, facesContext.getViewRoot().getLocale()) rather than International."
pubDate: 2026-12-11T07:30:00+08:00
lang: en
slug: ssjs-international
tags:
  - "SSJS"
sources:
  - title: "NotesInternational (JavaScript) (operating-environment regional settings, read-only, getInternational in Session) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International.html"
  - title: "isDST (International - JavaScript) (whether the time FORMAT reflects DST) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International_IsDST.html"
  - title: "getTimeZone (International - JavaScript) (the UTS/GMT value of the time zone) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International_TimeZone.html"
relatedJava: []
relatedSsjs: []
coversClass: "International"
apiLang: "ssjs"
cover: "/covers/ssjs-international.webp"
coverStyle: "low-poly-3d"
---

Your XPages app needs to show dates the way each user expects — `2026/12/11` for the Taipei user, `12/11/2026` for the US one. The reflex is `session.getInternational()`: read the "regional settings" and format accordingly.

Here's the premise that makes that go wrong: SSJS runs on the **server**, and `International` reflects the operating environment of the machine the code runs on. For XPages server-side code, that machine is the **server** — not the visiting user's browser. Whatever regional panel your server runs under is what `International` reports, regardless of where the user sits or what language their browser is set to.

For a web app whose users span locales, that's almost never the one you want. This gets clear on what International actually reflects in SSJS, and what you should be formatting user output with instead.

---

## TL;DR

- SSJS's `International` is a **read-only mirror** of the operating environment's regional settings: date order, separators, 24-hour clock, currency, time zone, the localized "today/yesterday/tomorrow" strings. All read-only — you read the environment, you don't set it.
- "That machine" for XPages server-side code = the **server**. The docs say plainly: "For remote (IIOP) operations, these settings represent the session's server."
- So using it to "format for the user's locale" in XPages is the wrong tool. To format for the user, use the **view's locale** (`facesContext.getViewRoot().getLocale()`), which reflects this request/browser.
- Access and properties are the same class as LotusScript / Java; the full property tour is in [the Java piece](/domino-news/en/posts/java-international/). This one focuses on the SSJS/XPages trap.
- Two easy-to-flip values: `getTimeZone()` is "the hours to add to local time to get GMT" (UTC+8 comes out **negative**); `isDST()` is a **format** flag, not "is this moment currently in DST."

---

## What it reflects, and which machine that is

The [official class page](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International.html) describes it as "Represents the international settings in the operating environment, for example, the Regional Settings in the Windows Control Panel." and says you get it through `getInternational in Session`:

```javascript
var intl:NotesInternational = session.getInternational();
```

The key line is on that same page: "For remote (IIOP) operations, these settings represent the session's server." Combine it with the `DateTime` page's definition of "local" — "the current computer is the computer on which the program is running" — and the conclusion is: **XPages server-side SSJS, or a scheduled agent, reads the server's regional settings.** Not the browser locale, not the user's client settings, not the document author's machine.

That's the whole trap. `International` is an honest mirror — it's just the wrong machine if you assumed it reflected the user.

## The read-only locale mirror (SSJS access)

The class page marks every member **Read-only**; SSJS reads them with getter methods. The ones you'll actually use:

- **Date order**: `isDateMDY()` / `isDateDMY()` / `isDateYMD()` — three booleans for three orders.
- **Separators**: `getDateSep()`, `getTimeSep()`, `getDecimalSep()`, `getThousandsSep()` — all strings.
- **Time**: `isTime24Hour()` (the class-page property is `IsTime24Hour`), plus `getAMString()` / `getPMString()`.
- **Currency**: `getCurrencySymbol()`, `getCurrencyDigits()`, plus booleans `isCurrencySuffix()` / `isCurrencySpace()` / `isCurrencyZero()`.
- **Localized words**: `getToday()` / `getYesterday()` / `getTomorrow()`.

(The meaning of each property, with the official wording, is walked in [the Java piece](/domino-news/en/posts/java-international/); no need to re-copy it. The SSJS difference is only the method-style access.)

## Two that read backwards: TimeZone and isDST

- **`getTimeZone()`** returns an `int`. The [SSJS TimeZone page](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International_TimeZone.html) only says "The UTS/GMT value of the time zone." — no sign convention. That convention is on the related `DateTime` TimeZone page: it's the number of hours you add to local time to get GMT. So a zone **ahead** of GMT (Taipei, UTC+8) comes out **negative** — the opposite of most people's intuition.
- **`isDST()`** is a **format** flag: [it](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_International_IsDST.html) "Indicates whether the time format reflects daylight savings time." That is *not* the same as `DateTime.isDST()` (whether a given moment is actually in DST right now). One asks "does the format account for DST," the other "is this instant in DST." Grab the wrong one and your logic inverts.

## So in XPages, what formats for the user's locale?

Since `International` is the server's, formatting for the user means taking **this request's locale**. In the XPages request context, that's the view's locale:

```javascript
var loc = facesContext.getViewRoot().getLocale();   // java.util.Locale, reflects this request
```

XPages sets the view's locale from the application's language options and the browser's `Accept-Language`; format your dates and numbers against that `Locale` and you'll match "who the user is." `International` is then left for the few cases where you genuinely need the *server environment's* conventions — say, a report for administrators rendered in the server's time zone.

One line for the split: **what the user sees → the view's locale; facts about the server environment itself → `International`.** Note that `facesContext` exists only inside an XPages request; a scheduled agent has no request and no "user locale," and there `International` (the server) is often the only environment you have to go on.

## What about Java and LotusScript?

The same set of settings:

- **Java / LotusScript**: the same `International` class, equally read-only, equally "reflects the machine the program runs on." The full property tour and the "server, not the user" concept trap are in [the Java piece](/domino-news/en/posts/java-international/).
- **The real SSJS difference** isn't the API — it's that the deployment fact amplifies the trap: XPages runs on the server, so "read International = read the server" bites hardest in a web setting, where it tempts you to format a user (who may be from another locale) using the server's regional panel. Take the view's locale for the user; leave `International` for the server's own business.
