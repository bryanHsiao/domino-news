---
title: "AdministrationProcess in Java: When deleteUser Returns, the User Isn't Deleted Yet — It Just Queued a Request"
description: "You script 'delete these 50 leavers' accounts' in a Java agent. deleteUser returns instantly with a string, and the accounts are all still there. Not a bug: AdministrationProcess methods don't perform the admin action — each one 'Enters a request in the Administration Requests database,' and the server's AdminP task carries it out later. The return value proves it — it's 'the note ID of an entry created in the Administration Requests database,' a receipt for the request, not a result. This covers the queue model, why moveUserInHierarchy is two-phase (phase 2 takes phase 1's note ID), setting a certifier before you call, and that every method needs unrestricted server access."
pubDate: 2026-12-07T07:30:00+08:00
lang: en
slug: java-administrationprocess
tags:
  - "Java"
sources:
  - title: "AdministrationProcess class (Java) (each method enters a request in the Administration Requests database) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESADMINISTRATIONPROCESS_CLASS_JAVA.html"
  - title: "deleteUser (AdministrationProcess - Java) (returns a request note ID; mailfileaction constants) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DELETEUSER_METHOD_ADMINP_JAVA.html"
  - title: "moveUserInHierarchyComplete (AdministrationProcess - Java) (phase 2 takes phase 1's request note ID) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MOVEUSERINHIERARCHYCOMPLETE_METHOD_ADMINP_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass: "AdministrationProcess"
apiLang: "java"
cover: "/covers/java-administrationprocess.webp"
coverStyle: "oil-chiaroscuro"
---

You write a Java agent to offboard 50 leavers: loop the names, call `deleteUser` on each. It runs in a second, returns a string for every call, and when you check the directory, all 50 accounts are still there. Nothing errored. You did it right.

[`AdministrationProcess`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESADMINISTRATIONPROCESS_CLASS_JAVA.html) is the programmatic front door to Domino's administration process, and its one defining trait is the thing that trips everyone: its methods **don't perform the admin action**. Every one of them, in the docs' own words, "Enters a request in the Administration Requests database" — and the server's administration process (the AdminP task, working through what admins know as `admin4.nsf`) carries it out later, on its own schedule. Your `deleteUser` call filed the paperwork; it didn't delete anyone.

This covers the queue model, the return value that proves it, why `moveUserInHierarchy` comes in two phases, and the certifier you have to set before any of it works.

---

## The queue model, and the receipt you get back

You create the object from a session — "To create an AdministrationProcess object, call createAdministrationProcess in Session." — passing the server whose administration requests you're filing. Then every method you call files one request. Read the method summaries on the class page and they mostly take the same shape: "Enters a request in the Administration Requests database to..." delete a user, rename a group, create a replica, recertify a user.

The return value is the giveaway. From the method pages, each returns a `String`: "The note ID of an entry created in the Administration Requests database." That is a **receipt** — the note ID of the request document you just created — not a result. The identity-certifying methods (rename, move-in-hierarchy) add one more case: "or an empty string if the certificate authority processes the request." — an empty string when the CA handles it; deleteUser doesn't certify, so its return has no such clause. It tells you the request was filed, not that the action happened. (Walk away expecting the return to confirm the deletion and you've misread the whole class.)

One hard requirement up front: "All AdministrationProcess methods require unrestricted server access." This is privileged server automation; the ID running it needs that access on the target server.

## The two-phase move that proves it

If the queue model feels abstract, `moveUserInHierarchy` makes it concrete, because the API forces you to carry the request's note ID across two calls.

```java
AdministrationProcess ap = session.createAdministrationProcess("Mail/Acme");
// phase 1: file the move request, get its note ID back
String reqId = ap.moveUserInHierarchyRequest("CN=Jo Lee/O=Acme", "O=AcmeNew");
// ... AdminP processes phase 1, the source certifier approves ...
// phase 2: complete the move, passing phase 1's request note ID
ap.moveUserInHierarchyComplete(reqId);
```

`moveUserInHierarchyRequest(username, targetcertifier)` is, per the docs, "phase 1 of the move." It returns the request note ID — the same receipt. [`moveUserInHierarchyComplete`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_MOVEUSERINHIERARCHYCOMPLETE_METHOD_ADMINP_JAVA.html) is "phase 2 of the move," and its parameter is "The note ID of the previous request to move the user in the hierarchy." You literally feed phase 1's return value into phase 2 — hard proof that the return value is a request handle, and that nothing is instantaneous. (The docs add a gotcha: "Do not duplicate the targetcertifier from the moveUserInHierarchyRequest method.")

## Set a certifier before you call

Anything that creates or re-certifies an identity needs a certifier, and like `Registration`, you set it as properties before calling the method. The `renameNotesUser` / `moveUserInHierarchy` pages state it: "The AdministrationProcess properties must specify a certifier."

Two ways to satisfy that. Either point at a certifier ID file — `CertifierFile` is "The file specification of the certifier ID file" (plus `CertifierPassword`), which per its page "applies when IsUseCertificateAuthority is false and a certifier is required" — or set `IsUseCertificateAuthority` true to let the CA process handle certification (that's the case where the method returns an empty string instead of a note ID). Set the properties first, then call — the same rhythm `Registration` has.

## A couple of the requests themselves

Two you'll reach for, with their sharp edges:

- [`deleteUser`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_DELETEUSER_METHOD_ADMINP_JAVA.html) is `deleteUser(username, boolean immediate, int mailfileaction, String denygroup)`. The `mailfileaction` is a constant — `AdministrationProcess.MAILFILE_DELETE_ALL` "deletes the mail file on the user's home server and all replicas," with `MAILFILE_DELETE_HOME` and `MAILFILE_DELETE_NONE` as the narrower choices. `immediate` true "delete[s] all references to the user in the Domino Directory before issuing an administration process request." Note there's no "give their mail file to someone" parameter here — transferring a mail file's ownership is a separate request (`delegateMailFile`, which "changes the ACLs of the mail file").
- `renameNotesUser(username, lastname, firstname, middleinitial, orgunit)` (with longer overloads) has a parameter convention worth memorising: "An empty string means just that. An asterisk (*) means no change." — so to change only the last name you pass the new last name and `*` for the rest; passing `""` would blank a field. And "You must specify at least one of these parameters".

## What about LotusScript and SSJS?

The same administration process:

- **LotusScript**: `NotesAdministrationProcess` via `session.CreateAdministrationProcess(server)`, with the same methods, the same "enters a request / returns the request note ID" model, the same certifier properties, and the same unrestricted-server-access requirement.
- **SSJS / XPages**: administering users and servers is not web-request work — you wouldn't rename or delete directory users from an XPages form. This belongs in a scheduled or admin-triggered back-end agent, running under an ID with unrestricted server access.
- **What's Java-specific** isn't the API (it's shared with LotusScript) — it's the setting: a back-end Java agent that automates onboarding/offboarding or bulk directory maintenance, filing AdminP requests in a loop. It pairs naturally with [`Registration`](/domino-news/en/posts/java-registration/) (which creates the IDs). Just hold the one fact: these methods queue requests and hand you a note ID — the work happens later, in AdminP, not when the method returns.
