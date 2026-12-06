---
title: "International in Java: You're Reading the Settings of the Machine the Code Runs On — Not the User's"
description: "Your app formats a date and it comes out American MM/DD even though the user is in Taipei. You check session.getInternational() expecting the user's locale — and it reports the server's, because that's the operating environment the code runs in. The International class is a read-only mirror of the environment's regional settings: date order, separators, 24-hour time, currency, time zone, and the localized Today / Yesterday strings. This covers what it reflects (and why it's the server for a server agent or XPages), the read-only property tour, the TimeZone integer convention, International.isDST being a format flag (not DateTime's 'currently in DST'), and the thing it does not do — parse strings for you."
pubDate: 2026-12-06T07:30:00+08:00
lang: en
slug: java-international
tags:
  - "Java"
sources:
  - title: "International class (Java) (settings of the operating environment; session.getInternational) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESINTERNATIONAL_CLASS_JAVA.html"
  - title: "isDST (International - Java) (whether the time FORMAT reflects daylight savings) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISDST_PROPERTY_INTL_JAVA.html"
  - title: "TimeZone (International - Java) (the UTS/GMT value of the time zone) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_TIMEZONE_PROPERTY_INTL_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass: "International"
apiLang: "java"
cover: "/covers/java-international.webp"
coverStyle: "bw-grain"
---

Your code formats a date and it comes out `12/06/2026` — American month-first — even though the user is in Taipei and expects `2026/12/06`. You reach for `session.getInternational()` to read "the user's" date settings and fix it. Here's the catch that sends people in circles: the [`International`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESINTERNATIONAL_CLASS_JAVA.html) object reports the settings of the **operating environment the code runs in** — which, for a server agent or an XPages request, is the *server*. Not the end user's desktop, not the document's author.

The class "Represents the international settings in the operating environment" — date order, separators, 24-hour time, currency, time zone, and the localized words for today and yesterday. Every property is read-only: you're reading the environment, not configuring it. This covers what it mirrors, which machine that actually is, the `TimeZone` integer, the `isDST` that isn't what you think, and the one thing it quietly does **not** do.

---

## What it reflects, and which machine that is

You get the object from the session: "Access an International object for the current session through getInternational in Session." The settings track the environment live — "When settings change in the operating environment, Notes recognizes the new settings immediately."

The question that matters is *whose* environment. The class page is explicit about the remote case: "For remote (IIOP) operations, these settings represent the session's server." And the companion `DateTime` page defines the general rule it shares: "For local operations, the current computer is the computer on which the program is running." Put together: a server-side Java agent, or XPages server code, reads the **server's** regional settings. The browser's locale, the user's Notes client settings, the document author's machine — none of those. If your server runs US English, your code sees month-day-year and a `$` currency symbol no matter where the user sits.

That's the whole concept trap. `International` is an honest mirror — of the wrong machine, if you assumed it was the user's.

## The read-only locale mirror

All of these are read-only properties (Java `get*` / `is*`). The ones you'll actually read:

- **Date order** — `isDateMDY()`, `isDateDMY()`, `isDateYMD()`, each "Indicates whether the order of the date format is month-day-year" (and the DMY / YMD equivalents). Three booleans for the three orderings.
- **Separators** — `getDateSep()` "The character used to separate months, days, and years, for example, the slash.", plus `getTimeSep()`, `getDecimalSep()` ("the decimal point"), `getThousandsSep()` ("the comma"). All `String`.
- **Time** — `isTime24Hour()` ("true if the time format is 24-hour"; false means 12-hour), with `getAMString()` / `getPMString()` ("AM" / "PM" in English).
- **Currency** — `getCurrencySymbol()` ("the dollar sign"), `getCurrencyDigits()` ("the number of decimal digits"), and the booleans `isCurrencySuffix()` (symbol after the number), `isCurrencySpace()`, `isCurrencyZero()`.
- **Localized words** — `getToday()` "The string that means today in a time-date specification, for example, "Today" in English.", plus `getYesterday()` / `getTomorrow()`.

## TimeZone and isDST: the two that confuse

These two are worth slowing down on, because both are easy to read backwards.

**`getTimeZone()`** returns an `int`, and the [`International` TimeZone page](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_TIMEZONE_PROPERTY_INTL_JAVA.html) is terse — just "The UTS/GMT value of the time zone." The convention is spelled out on the related `DateTime` TimeZone page: the integer "indicates the number of hours that must be added to the time to get Greenwich Mean Time" "when daylight-saving time is not in effect", and "May be positive or negative." Read that carefully — it's hours *added to local to reach GMT*, so a zone **ahead** of GMT (like Taipei, UTC+8) yields a **negative** number, which is the opposite of most people's intuition.

**`isDST()`** on `International` is a **format** flag: [it](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISDST_PROPERTY_INTL_JAVA.html) "Indicates whether the time format reflects daylight savings time." That is *not* the same as `DateTime.isDST()`, which "Indicates whether the time reflects daylight-saving time" — i.e. whether a given date-time is actually in DST right now. One is "does the format account for DST"; the other is "is this moment in DST." Grab the wrong one and your logic inverts.

## What it does not do: parse your strings

Here's the boundary worth stating, because it's tempting to assume otherwise: `International` is a read-only *mirror*. The documentation describes it as reporting the environment's settings — it does **not** document the class as parsing or converting strings for you. There's no method here that takes `"12/06/2026"` and resolves it using `DateSep` and `isDateMDY`; those properties tell you *what the conventions are*, and acting on them (formatting output, deciding how to interpret input) is your code's job. Treat it as a source of truth about the environment, not a formatter or a parser.

(This is also why "all read-only" matters: you can't set the server's locale through this object to force a format — you read what's there and adapt.)

## What about LotusScript and SSJS?

The same settings:

- **LotusScript**: `NotesInternational` via `session.International`, with the same `IsDateMDY` / `DateSep` / `TimeZone` / `IsDST` / currency properties, all read-only. The DST-format-vs-DST-state distinction is the same across languages.
- **SSJS / XPages**: reading the *server's* `International` is rarely what you want for a web user — the whole point of a web app is that users arrive from different locales, and you'd format for the browser's locale rather than the server's regional panel. Reach for `International` only when you genuinely need the server environment's conventions.
- **What's Java-specific** isn't the API (it's shared) — it's the setting: a back-end Java agent that formats output or branches on the server's locale. Just hold the one fact everyone gets wrong first: this reports the machine the code runs on — the server — not the user; read `TimeZone` as hours-to-add-for-GMT (so UTC+8 is negative); and don't expect it to parse a date string for you.
