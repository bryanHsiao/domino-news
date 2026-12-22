---
title: "Triggering an existing agent from SSJS: use runOnServer for a status int, run returns void; parameters go through ParameterDocID"
description: "Triggering an existing Domino agent from XPages back-end SSJS (to reuse back-end logic) goes through NotesAgent, fetched with database.getAgent(name). The traps: run() returns void (you get no success/failure), runOnServer() returns an int (0 means success); the docs describe run() in terms of the Notes client / IIOP, so to run on the server and know the result you use runOnServer; the parameter you pass an agent isn't an in-memory document but a note ID that lands in the agent's ParameterDocID; and getAgents returns shared agents only with the database open, while getAgent returns null for a private agent you don't own."
pubDate: 2026-12-22T07:30:00+08:00
lang: en
tags:
  - "XPages"
  - "SSJS"
slug: ssjs-agent
sources:
  - title: "NotesAgent (JavaScript) (Represents an agent; obtained via getAgent / getAgents; OnBehalfOf is the run identity) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent.html"
  - title: "run (NotesAgent - JavaScript) (run() / run(noteID); returns void; noteID goes to ParameterDocID; cannot recurse) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent_run.html"
  - title: "runOnServer (NotesAgent - JavaScript) (returns int, 0 = success; Runs the agent on the computer containing the database) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent_runOnServer.html"
relatedJava: []
relatedSsjs: []
coversClass:
  - "Agent"
apiLang: "ssjs"
cover: "/covers/ssjs-agent.webp"
coverStyle: "collage"
---

You've got an agent already written — maybe it computes a rollup, builds a report, or runs a batch of data cleanup — and now you want an XPages button to trigger it without rewriting that logic in SSJS. `NotesAgent` lets you get the agent from SSJS and tell it to run.

Two things trip people up. One: there are **two similar-looking methods**, `run` and `runOnServer`, and their return value and where they run both differ — pick wrong and you can't even tell whether it succeeded. Two: **passing a parameter is unintuitive** — you don't hand it an in-memory document, you hand it a note ID, and the agent reads it from its own `ParameterDocID`. This piece pins down both, plus the edges of fetching an agent.

---

## TL;DR

- **Obtain it.** [`NotesAgent`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent.html) is officially "Represents an agent." Use `database.getAgent(name)` for one, `database.getAgents()` for all. Note `getAgents` **returns shared agents only**, and the database must be open; `getAgent` returns `null` if it's someone else's private agent and you aren't the owner.
- **Trap: `run` returns void, `runOnServer` returns an int.** [`run()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent_run.html) returns `void` — you get no success/failure back. [`runOnServer()`](https://help.hcl-software.com/dom_designer/14.5.1/reference/r_domino_Agent_runOnServer.html) returns an `int`, officially "Status of the operation, where 0 indicates success." To check the result, use `runOnServer`.
- **To run on the server, use `runOnServer`.** The docs describe `run` in terms of the Notes client and remote (IIOP); `runOnServer` "Runs the agent on the computer containing the database." XPages back-end code runs on the server, and you usually want that status code — so the default for triggering an existing agent is `runOnServer`.
- **Pass a parameter via a note ID → ParameterDocID.** Both methods take an optional `noteID`; official: "This value is passed to the ParameterDocID property of the called agent." The called agent reads it back with `getParameterDocID()`. It's not an in-memory document handed across.
- **run's limits**: it can't call itself recursively, the user can't interact with the called agent, its output goes to the Domino log, and you can't debug it.
- **Run identity**: the `OnBehalfOf` property is officially "Name of the user under whose identity the agent runs."; for `runOnServer`, if a Notes client invokes it, "security is through the signer of the agent."

---

## Obtaining: the two edges of getAgent / getAgents

```javascript
var agent:NotesAgent = database.getAgent("Daily Summary");
if (agent != null) {
    // run it
}
```

Two edges to state up front, because they're how you end up with `null` or a missing agent:

- `getAgent(name)` returns the agent whose name matches; but the official Usage note says if it's a private agent and the current user isn't its owner, it returns `null`. Always null-check.
- `getAgents()` returns a `java.util.Vector`, but "The return vector includes only shared agents." — **private agents aren't in it** — and "The database must be open to use this property."

## The trap: run and runOnServer aren't the same

The two methods have similar names and both "tell the agent to run," but the differences are real:

| | `run([noteID])` | `runOnServer([noteID])` |
|---|---|---|
| Returns | `void` (no status) | `int`, `0` = success |
| Documented as | Notes client / remote IIOP context | "Runs the agent on the computer containing the database." |

`run`'s official description: for local Notes client operations, the agent runs in the Notes client on the computer processing the XPage; for remote (IIOP) operations, on the server handling the remote calls — and it explicitly says "See runOnServer to do otherwise." It returns `void`, so afterwards you have **no** success/failure information.

`runOnServer` runs "on the computer containing the database" (the server), and returns an `int` status code, `0` for success. For the most common case — an XPages back-end button triggering an agent on the server, and wanting to know whether it ran — `runOnServer` is the right choice.

(The docs also note: for a **local** database, `runOnServer` behaves just like `run` — the two really diverge only when the database is remote. But in XPages back-end code you want that status code, so `runOnServer` either way.)

## The trap: the parameter isn't a document, it's a note ID

You might think "I want the agent to process a document, so I'll pass the doc in." The API isn't built that way. `run` / `runOnServer` take a `noteID` string, and officially "This value is passed to the ParameterDocID property of the called agent." — you pass a document's **note ID**, it lands in the called agent's `ParameterDocID`, and the agent reads that note ID back with `getParameterDocID()` and opens the document itself.

```javascript
var agent:NotesAgent = database.getAgent("Process Order");
if (agent != null) {
    var status = agent.runOnServer(doc.getNoteID());   // pass the note ID
    if (status == 0) {
        print("agent finished, success");
    } else {
        print("agent returned non-zero: " + status);
    }
}
```

The called agent, roughly:

```javascript
// inside the called agent
var pid = agentContext.getCurrentAgent().getParameterDocID();
var target = database.getDocumentByID(pid);   // open the document by note ID
```

A note ID is an identifier within the database (not a UNID), so this hand-off is only meaningful inside the same database.

## A few of run's limits

The docs list limits on `run` worth not ignoring: it **can't recurse** (an agent can't call itself), the **user can't interact** with the called agent directly (it isn't a foreground operation), its **output (print, etc.) goes to the Domino log**, and you **can't debug** it. All of these hold when you trigger a background agent from SSJS: you won't see its print on screen — look in the server log.

## What about Java and LotusScript?

`NotesAgent` is a back-end class, shared across the three languages:

- **LotusScript**: `NotesAgent`, `Run` / `RunOnServer` (PascalCase); `RunOnServer` likewise returns a status code, and `Run` is likewise positioned as the client-side case.
- **Java**: the same `run` (void) / `runOnServer` (int); the difference is that back-end Java recycles its own objects and the methods `throws NotesException`.
- **What to remember on the SSJS side**: for a server-side trigger where you want the status, use `runOnServer`; pass parameters via a note ID → `ParameterDocID`; null-check `getAgent`, and remember `getAgents` only gives you shared ones.
