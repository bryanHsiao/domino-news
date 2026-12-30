---
title: "Can Notes be agentic? Hermes wires Notes/Domino into an AI agent with one OSGi plugin"
description: "The reflex is that an old system like Notes has nothing to do with AI agents. At Let's Connect 2026, Heiko Voigt and Serdar Basegmez showed the opposite: an OSGi plugin wraps the HCL Notes Client environment as a local MCP Server plus REST API, so the Hermes Agent — running under its own Notes ID, bounded by standard ACLs — can read mail, schedule jobs, and call your existing LotusScript Agents. It all runs locally, no cloud LLM. This recap walks the architecture, a few demos, and why wiring an agent into Domino is pragmatic when your business logic still lives in NSFs."
pubDate: 2026-12-08T07:30:00+08:00
lang: en
slug: openntf-hermes-agentic-notes
tags:
  - "Notes Client"
  - "AI"
  - "Community"
sources:
  - title: "Who says HCL Notes can't be agentic? Let Hermes Agent be your Notes-Butler! — Let's Connect 2026 slides (Serdar Basegmez / SpeakerDeck)"
    url: "https://speakerdeck.com/sbasegmez/lets-connect-2026-who-says-hcl-notes-cant-be-agentic-let-hermes-be-your-notes-butler"
  - title: "Our presentation from Let's Connect — Heiko Voigt (slides PDF download)"
    url: "https://heikos-blog.ghost.io/our-presentation-from-lets-connect/"
  - title: "OpenNTF Webinars (recording archive)"
    url: "https://www.openntf.org/webinars"
  - title: "Model Context Protocol — official spec site"
    url: "https://modelcontextprotocol.io/"
relatedJava: []
relatedSsjs: []
cover: "/covers/openntf-hermes-agentic-notes.webp"
coverStyle: "photoreal-3d"
---

You run a Domino app that has been alive for a decade: leave requests, quotes, approvals — all NSFs and a pile of LotusScript Agents. Everyone is talking about AI agents that get things done for you, and you probably assume that's a game for new systems. Notes? Surely not.

At Let's Connect 2026 (Oslo on the 20th, Stockholm on the 22nd of October), [Heiko Voigt and Serdar Basegmez aimed a talk straight at that assumption](https://speakerdeck.com/sbasegmez/lets-connect-2026-who-says-hcl-notes-cant-be-agentic-let-hermes-be-your-notes-butler): the title asks "Who says HCL Notes can't be agentic?", and then they wire an AI agent into Notes so it reads mail, schedules work, and runs your existing business logic.

The point isn't "another AI demo." It's *how* they wired it — in a way that respects the security model Notes already has, and without shipping your data to the cloud. Here's the architecture and the demos.

---

## TL;DR

- The core is an **OSGi plugin** for the HCL Notes Client. It exposes a **local MCP Server[^mcp] plus REST API** that reaches the Notes/Domino environment under the currently active user id.
- The agent side is the **Hermes Agent**[^agent]. It has **its own Notes ID**, so what it can and can't touch is governed by **standard ACLs** — not a side door.
- The plugin defines an extension point that wraps existing **LotusScript Agents** as agent skills, exchanging data as JSON. You don't rewrite business logic; old agents become tools.
- Everything runs locally: **Ollama** runs a local LLM[^llm], alongside the Notes Client and the plugin. The demo used no cloud LLM, SaaS, or hosting provider at all.
- It can also run on a Domino Server — paired with OIDC authentication.
- The demos did three things: auto-handle calendar invitations, turn sensor data arriving in an NSF into a chart posted to Mattermost, and run a scheduled "warn below threshold" watchdog.

---

## The architecture: the plugin is the bridge, the ACL is the gate

Sort the terms first. An **agent** here is the thing that talks to you, leans on an LLM to plan a task, uses whatever tools it has to carry the plan out, and remembers how it did it for next time. This talk used the Hermes Agent, chosen for its learning and persistence — the skills and knowledge it picks up stick around for later sessions.

What makes the Notes side reachable is the **OSGi plugin** they wrote. In the slides' own words, it:

> Offers a local MCP Server and a local REST-API accessing the HCL Notes/Domino Environment with the currently active user id

That unpacks into three things:

1. **It runs inside your Notes Client**, as your currently logged-in user id — not some service account loose on the server.
2. **It wraps that REST API as an MCP Server**, so an agent gets a standardized interface to call. MCP is becoming the common protocol between agents and external tools; wrapping it as MCP means *any* MCP-capable agent can connect, not only Hermes.
3. **The Hermes Agent has its own Notes ID**, and access is "managed via standard ACLs." That line is the heart of the design: the agent doesn't act as *you* with free rein — it's a bounded identity. Want it to read only certain databases and never delete? Set the ACL the way you always have. The **Readers / Authors fields** and ACLs you've leaned on for twenty years keep doing exactly that job here.

There's a fourth layer for developers: the plugin defines an extension point to **expose N/D business logic simply — by calling LotusScript Agents and exchanging data via JSON**. Your decade-old agents don't change; wrapped, they become skills the agent can call. That's the practical bit, and the demos lean on it.

The plugin [works on a Domino Server too](https://heikos-blog.ghost.io/our-presentation-from-lets-connect/), paired with OIDC authentication.

## Why let an agent touch Notes/Domino

Worth a pause, because this is what separates the idea from a party trick. The reasons given are very Domino:

- **Notes/Domino already provides collaborative services** — mail, calendaring — that an agent can leverage instead of reinventing.
- **Existing application logic can be reused**: reading a database, filling a form, generating a report are things you wrote long ago; the agent is just a new user that decides when to call them.
- **Domino's security model is an asset, not baggage**: document-level access control is exactly the guard rail an agent needs. Wrap logic as a skill and the security boundary is already there.

For an organization whose data and logic still live in Domino, "add an agent" isn't a rewrite — it's a layer of automation on top of assets you already own. That's the same direction as [Domino IQ moving the inference engine into the server](/domino-news/en/posts/domino-iq/), or [RAG wired to your own data](/domino-news/en/posts/openntf-domino-iq-rag-webinar/): AI goes to the data, rather than the data going to the AI.

## What the demos did

Everything ran on one Mac Studio with a local model via Ollama — deliberately all-local. Three scenarios:

**1. Calendar agent.** Hermes reads new meeting invitations in the inbox, checks whether you're free, and accepts or declines automatically. Behind it are three LotusScript Agents — `FindFreetime`, `ReadInvitations`, `ActOnInvitation` — each wrapped as an MCP tool. That's the "old agent becomes a skill" idea made concrete: the PIM logic already existed; the agent just learned when to call it.

**2. Sensor data to a chart.** An external stream writes sensor data into an NSF; Hermes reads it, generates a chart, and posts it to a Mattermost channel.

**3. Threshold watchdog.** On the same data, Hermes stood up a scheduled job: hourly from 08:00 to 23:00, read the latest entry, and if soil moisture drops below 9%, post "watering is needed" to Mattermost. One detail here is worth stealing: it's **edge-triggered** with a state file — one warning per drying episode, quiet until the sensor recovers above 9% and resets the watchdog. Without that you'd get 16 identical warnings a day. That "don't spam the channel" detail is the kind of thing you only build after actually running it — not slideware.

## What this means for Domino developers

The closing stretch opens the aperture: expose business-app transactions to Hermes (read an inquiry email → gather the parts → generate a quote → drop it in your drafts for review), pull data from external systems via API into new Notes documents, push orders from a Domino Web DB to SAP, analyze the Domino Log and act on it — even **read and write design elements via DXL**.

That list is a roadmap, not shipped features, and it's worth hearing it as such. But the underlying pattern is solid: **an agent calls, through MCP, a REST interface guarded by ACLs, and behind that interface sit LotusScript Agents you already wrote.** Every NSF still in service is a potential source of skills.

Whether to put it into production is a separate question — this is a community demo, not an HCL product. But it knocks down the "Notes is too old to touch AI" reflex pretty concretely. The full recording lands on the [OpenNTF webinars page](https://www.openntf.org/webinars) in time; a longer OpenNTF webinar in late November 2026 went deeper on the same topic. The protocol the whole thing rides on is documented at [the MCP spec site](https://modelcontextprotocol.io/).

[^mcp]: MCP (Model Context Protocol): an open protocol that lets an AI agent talk to external tools and data sources, standardizing "tools" into an interface the agent can call. Wrapping something as an MCP Server means any MCP-capable agent can connect — no single-vendor lock-in.
[^agent]: AI agent: a program that converses with the user, uses an LLM to break down and plan a task, carries it out step by step with the tools at hand, and records the process and results for later. The Hermes Agent is the implementation used in this talk.
[^llm]: LLM (Large Language Model): the model an agent uses to interpret instructions and plan tasks. This talk ran it locally with Ollama, so no data left the machine.
