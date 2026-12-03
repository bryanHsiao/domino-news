---
title: "Replication in Java: getReplicationInfo Gives You Settings — Change Them and They're Lost Unless You save()"
description: "A Java agent needs to script a database's replication settings — disable replication on an archive copy, set a 90-day cutoff-delete, carve out selective replication to one server. db.getReplicationInfo() hands you a Replication object with all those knobs. Two things trip people up: it is a settings object, not a trigger — changing it replicates nothing (that's db.replicate()) — and nothing you change persists until you call save(), or 'your changes are lost.' And selective replication is worse: a ReplicationEntry has its own save(), distinct from Replication's — 'You call save for ReplicationEntry not Replication.' This covers the property tour, the two save()s, and the CutoffInterval / CutoffDate relationship."
pubDate: 2026-12-04T07:30:00+08:00
lang: en
slug: java-replication
tags:
  - "Java"
sources:
  - title: "Replication class (Java) (settings of a database; must call Save or changes are lost) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESREPLICATION_CLASS_JAVA.html"
  - title: "save (Replication - Java) (changes lost if you don't call save before closing) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SAVE_METHOD_REPLICATION_JAVA.html"
  - title: "ReplicationEntry class (Java) (selective replication; has its own save) — HCL Domino 14.5 Designer Help (official)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESREPLICATIONENTRY_CLASS_JAVA.html"
relatedJava: []
relatedSsjs: []
coversClass: "Replication"
apiLang: "java"
cover: "/covers/java-replication.webp"
coverStyle: "ukiyo-e"
---

A Java agent needs to script a database's replication settings: disable replication on an archived copy, set a 90-day cutoff-delete so old documents purge themselves, or carve out selective replication so only part of the database flows to one server. [`db.getReplicationInfo()`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESREPLICATION_CLASS_JAVA.html) hands you a `Replication` object — "Represents the replication settings of a database." — with every one of those knobs on it.

Two things trip people up, and both are the kind that fail silently. First, this is a **settings** object, not a trigger — changing it replicates nothing (actually replicating is `db.replicate()`). Second, and the one that burns an afternoon: **nothing you change persists until you call `save()`**. The docs are blunt — "If you do not call Save, your changes are lost."

And selective replication adds a twist that's easy to miss: a `ReplicationEntry` has its **own** `save()`, separate from `Replication`'s. This covers the settings tour, the two `save()`s, and the one property relationship worth getting straight.

---

## A settings object, not a trigger

`getReplicationInfo` gives you the *configuration*. Reading or writing it never moves a single document between replicas. The class description is exactly that: "Represents the replication settings of a database." When you actually want replication to happen, that's a different method — `db.replicate()`, which the docs describe as "Replicates a local database with its replica(s) on a server."

So the mental model is: `getReplicationInfo()` → adjust knobs → `save()` the knobs; and separately, if you want it to run now, `replicate()`. Conflating the two — expecting `getReplicationInfo().setDisabled(false)` to kick off a replication — is a category error.

## The rule that burns an afternoon: save() or lose it

Every read-write property on `Replication` is held in memory until you commit it. The class Usage note: "After setting a read-write property, you must call Save for the changes to take effect." And the [`save()`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SAVE_METHOD_REPLICATION_JAVA.html) page spells out the failure mode: "If you don't call save before closing the database, any changes to the replication properties are lost."

```java
Replication rep = db.getReplicationInfo();
rep.setDisabled(true);        // archive copy: stop replicating
rep.setCutoffDelete(true);
rep.setCutoffInterval(90);    // purge documents older than 90 days
rep.save();                   // ← without this, the three lines above did nothing
```

No error, no warning — skip `save()` and your agent runs clean and changes nothing. This is the same trap `Registration` and `Newsletter` have in their own way: the object is a staging area, and the commit is explicit.

## The property tour

The knobs you'll reach for most (Java accessors shown; most are `is*`/`set*` booleans):

- `CutoffInterval` — `long`, "Number of days after which documents are automatically deleted if isCutoffDelete is in effect." Note it's a `long`, not an `int`.
- `IsCutoffDelete` — "Indicates whether documents that are older than the cutoff date should be automatically deleted." This is the switch that makes `CutoffInterval` live.
- `CutoffDate` — **read-only**, a `DateTime`: "Today's date minus the cutoff interval." And the catch: "This property is null if isCutoffDelete is false." You don't set the date; you set the *interval* and the flag, and the date is derived. Reading `CutoffDate` without `IsCutoffDelete` on gets you null.
- `IsDisabled` — "Indicates whether replication is disabled." The archive-copy switch.
- `IsIgnoreDeletes` — "whether outgoing deletions should not be replicated to other databases." (don't push my deletions out)
- `IsIgnoreDestDeletes` — "whether incoming deletions should not be replicated to the current database." (don't let others' deletions remove my documents) — the two deletion flags point in opposite directions, so read them carefully.
- `DontSendLocalSecurityUpdates` — "whether local security (encryption) updates are sent." Note this one is `get`/`set`, **not** `is`, and it's "new with Release 6.5."
- `Priority` — an `int`, set from the constants `Replication.CNOTES_REPLCONST_PRIORITYHIGH` / `PRIORITYMED` / `PRIORITYLOW` (there's also `PRIORITYNOTSET`, which the docs note is "obsolete in Release 5.0.1"). Compare against the named constants, not literal numbers.

The `CutoffInterval` / `IsCutoffDelete` / `CutoffDate` trio is the one place people get confused: you set the **interval** (days) and flip **IsCutoffDelete** on; `CutoffDate` is then computed for you and is null while the flag is off.

## Selective replication: ReplicationEntry saves itself, not Replication

To replicate only part of a database to a given server, you work with `ReplicationEntry` — "Represents the replication settings for a pair of servers in a database." You get or create one through `Replication.getEntry(source, destination[, createflag])`:

```java
Replication rep = db.getReplicationInfo();
String ANY = "-";                               // "A hyphen (-) means any server."
ReplicationEntry re = rep.getEntry(ANY, ANY, false);   // false = null if none exists
if (re == null) re = rep.getEntry(ANY, ANY, true);     // true = create it
re.setFormula("SELECT Form = \"Invoice\"");     // default is "@All"
re.save();                                      // ← ReplicationEntry's own save()
```

`createflag` is "true to create a new entry if the entry does not exist" / "false (default) to return null if the entry does not exist." The [`ReplicationEntry`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESREPLICATIONENTRY_CLASS_JAVA.html) carries `Formula` ("The replication formula", default "@All", and it "must be a valid replication formula"), `Source` / `Destination` (both read-only), the `IsIncludeDocuments` / `IsIncludeForms` / `IsIncludeAgents` / `IsIncludeACL` / `IsIncludeFormulas` toggles, and `Views`.

The twist that catches everyone: the entry has its own `save()`, and the docs say it outright — "You call save for ReplicationEntry not Replication." So after setting a `ReplicationEntry`'s formula you call `re.save()`, **not** `rep.save()`. Two sibling objects, two independent commits.

## What about LotusScript and SSJS?

The same replication settings:

- **LotusScript**: `NotesReplication` (via `db.ReplicationInfo`) and `NotesReplicationEntry`, with the same `CutoffInterval` / `CutoffDelete` / `Disabled` / `Priority`, the same `Save`-or-lose rule, and the same split where the entry saves itself. No recycle.
- **SSJS / XPages**: there's no reason to touch replication settings from an XPages request — this is server / administration work, run from a scheduled agent or an admin tool, not a web form. (The web layer never administers how an NSF replicates.)
- **What's Java-specific** isn't the API (it's shared with LotusScript) — it's the setting: a scheduled Java agent that standardises replication settings across a set of databases, or sets up selective replication programmatically. Just hold the two rules: `Replication.save()` for the settings, `ReplicationEntry.save()` for a selective-replication entry — and remember none of it takes effect until that `save()`.
