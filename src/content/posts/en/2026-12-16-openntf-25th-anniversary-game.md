---
title: "OpenNTF turned 25 and shipped a 3D browser game. Two LotusScript agents run the leaderboard"
description: "For OpenNTF's 25th anniversary, board member Keith Brooks built the community a 3D browser game. The game is one HTML file of about 2.3 MB, stored in an NSF as a File resource, and the leaderboard is two LotusScript web agents in the same NSF. Here is how it splits the work between Domino and Supabase, how anonymous players with only Reader access get a score saved, and three things to watch if you copy the design."
pubDate: 2026-12-16T07:30:00+08:00
lang: en
coversHarbour: "openntf"
slug: openntf-25th-anniversary-game
tags:
  - "OpenNTF"
  - "LotusScript"
  - "Community"
sources:
  - title: "Happy Anniversary OpenNTF....The Game — OpenNTF Blog (Keith Brooks, 2026-12-11)"
    url: "https://www.openntf.org/main.nsf/blog.xsp?permaLink=KBRS-E2NFR6"
  - title: "OpenNTF 25th Anniversary Edition (the game itself)"
    url: "https://openntf.org/game"
  - title: "Web agents — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LOTUSSCRIPT_AND_JAVA_AGENTS_WEB.html"
  - title: "Security for agents on servers and the Web — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/h_setup_agent_security_steps.html"
  - title: "@HashPassword (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD.html"
  - title: "@VerifyPassword (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_VERIFYPASSWORD.html"
relatedJava: []
relatedSsjs: []
cover: "/covers/openntf-25th-anniversary-game.webp"
coverStyle: "claymation"
---

OpenNTF turns 25 this year, and it celebrated by [giving the community a game](https://www.openntf.org/main.nsf/blog.xsp?permaLink=KBRS-E2NFR6).

You play the community sysadmin, running around a 3D office: rescue a webinar, publish a project, wrangle a board meeting. The developers in the office go by their initials. NTF is Nathan T. Freeman, PW is Paul Withers, DN is Daniel Nashed, all familiar names if you work with Domino. The author is OpenNTF board member Keith Brooks of B2B Whisperer.

[It runs in the browser](https://openntf.org/game) with nothing to install. For a Domino developer, though, the back end is just as interesting: the game lives in an NSF, and the leaderboard is two LotusScript web agents.

---

## TL;DR

- The game is **a single HTML file of about 2.3 MB**, 3D models included, stored in an NSF as a File resource.
- The leaderboard sits in the same NSF and is handled by two LotusScript web agents: `lbSubmit` takes scores, `lbTop` returns the top 10 as JSON.
- Anonymous players have **Reader** access only. The agents write the documents, using **the signer's rights**.
- Live multiplayer runs on **Supabase**[^supabase]. Leaderboard scores are stored only in Domino, and player positions never go there.
- OpenNTF's post doesn't include the agent source. What I say about the server side comes from that post; the front-end details I checked in the game page's own source.

## One HTML file in an NSF

If you want a small tool to still open in five years, files scattered across several places are the usual problem. This game packs three.js[^threejs] and its 3D models into one HTML file, stores that file in an NSF as a File resource, and lets Domino's HTTP task serve it.

"One file" has two small exceptions: the Supabase JavaScript library and the Google Fonts typefaces still load from external CDNs.

Because the page and the agents share an NSF and a domain, calling an agent is an ordinary same-site request. There is no cross-site setup to maintain.

## The leaderboard: two agents

A shift lasts five minutes. When it ends, the game `POST`s your score to `lbSubmit`. The page source shows a small piece of JSON going out:

```javascript
fetch(LB_URL + 'lbSubmit?OpenAgent', {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain' },
  cache: 'no-store',
  body: JSON.stringify({
    pid: myId,                    // player ID
    name: myName || 'Sysadmin',
    token: lbTok(),               // token received on an earlier save
    score: Math.round(sc)
  })
})
```

(Reformatted for readability; the comments are mine.)

`lbSubmit` keeps one Score document per player, holding the best shift, the last shift, and the number of shifts played. `lbTop` reads the top 10 from a hidden view sorted by best score and returns them as JSON.

A web agent like this is normally written the same way: the request arrives through `DocumentContext`, the response goes out through `Print`. If you want to build one, start with [the LotusScript web agent I/O model](/domino-news/en/posts/lotusscript-web-agent-io/).

## Anonymous players are Readers, so who writes the score?

Of the whole design, this is the part I think is most worth using in your own projects.

Players on a public site don't log in to Domino, so they are all anonymous. If you raised Anonymous far enough to create documents, just so scores could be saved, anyone could skip the game and write documents into the database directly.

People who haven't logged in still have an access level in Domino. It comes from the `Anonymous` entry in the ACL, or [from `-Default-` if there is no such entry](https://help.hcl-software.com/domino/14.5.1/admin/conf_defaultaclentries_c.html). OpenNTF gives anonymous players Reader access and nothing more: they can load the game and run the two agents, but they can't create or change documents themselves. The agents do the writing, with the signer's rights.

Two rules in the official docs back this up:

- The database ACL decides who can run a shared agent: ["Users with Reader access or higher can run shared agents."](https://help.hcl-software.com/dom_designer/14.5.1/basic/h_setup_agent_security_steps.html)
- When **Run as web user** is not checked, a web agent [runs with the rights of its signer](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LOTUSSCRIPT_AND_JAVA_AGENTS_WEB.html). It has to stay unchecked here: with it checked, Domino asks for a name and password, and anonymous players can't get past that.

So what players can write is exactly what the agent is willing to write for them. The flip side is that, for writes, the checks inside the agent are the only gate, and every value that comes in has to be treated as untrusted.

Reading is a different matter. A Reader can read documents without going through the agent, and hiding the view doesn't prevent it. If your documents hold anything private, such as a token hash, protect them separately with a [Readers field](/domino-news/en/posts/readers-authors-fields/).

For more on signer versus effective user, see [whose identity is your agent running as](/domino-news/en/posts/agent-run-as-identity/).

## No Domino account, so how does it recognise a returning player?

The player ID comes from a Supabase anonymous sign-in, so Domino has no idea who the player is. What stops someone from using your ID to overwrite your score?

Your first save creates a random token that stays in your browser, and every later save has to bring it back. The NSF doesn't hold the token itself, only a hash of it, made with the formula-language function `@HashPassword`.

[`@HashPassword`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD.html) has been around since Release 6. HCL describes the result as "double digest encoded" and more secure than `@Password`. OpenNTF's post says the stored hash is salted[^salt]; HCL's page doesn't mention a salt, and the post doesn't explain how it is added.

If you do the same, LotusScript can call `NotesSession.HashPassword` directly, with no need for `Evaluate`. Let the companion function [`@VerifyPassword`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_VERIFYPASSWORD.html) (`NotesSession.VerifyPassword` in LotusScript) do the comparison instead of recomputing the hash and comparing strings. This one is from the official examples, and it returns true:

```text
@VerifyPassword("tolstoy"; @HashPassword("tolstoy"))
```

One thing to be careful about: when we tested the formula and Java versions on 12.0.2 FP8, a string that begins with an open parenthesis was not hashed at all. The syntax in four languages, test results and pitfalls are in [@HashPassword gives a different result every time](/domino-news/en/posts/hashpassword-verifypassword/).

## Live play is not Domino's job here

In multiplayer you see the other players walking around the office. Supabase handles that: it checks the group password, adds you to the player list, and opens a private live channel that carries positions, the shift timer, and the running score during a shift. According to a comment in the code, positions go out about three times a second while things change and every three seconds otherwise, to stay light on Supabase's free plan.

The split is clean. Saved scores, which need to last, go to Domino. Live state, which is useless a moment later, goes through Supabase. In OpenNTF's words, "each does the job it is best at."

One thing to know before you play: you can skip the group and play solo, but judging from the front-end code, **scores are only sent if you have joined the group**. To get on the leaderboard, enter your name and the group password on the title screen first.

## Three things to watch if you copy this

**1. The token stops impersonation, not inflated scores.** The browser works out the score and sends it. The token lives in the browser, so it shows only that this is the same browser as before; it can't show that the score was earned. The post doesn't say whether the server checks scores in any other way. For a birthday game that hardly matters. If your leaderboard hands out prizes, at least have the agent check for a maximum score and a submission rate.

**2. Short URLs change relative paths.** The front end works out the agent path by looking for the `.nsf/` part of the current URL. The announced address is `openntf.org/game`, which has no `.nsf` in it, so the request becomes `openntf.org/lbTop`. When I tried it through that short URL on 2026-12-15, the leaderboard request returned a 404. Score submission uses the same path logic, so it probably fails too, though I did not send any data to test that. It may be fixed by the time you read this. If you plan to put a short URL in front of your own page, write the agent path in full from the root, such as `/apps/game.nsf/lbTop?OpenAgent`.

**3. Don't sign with too much power.** Anonymous visitors can trigger this agent, and it runs with the signer's rights. Sign it with a dedicated ID whose ACL access covers only what this NSF needs, then allow that ID to run agents on the Security tab of the Server document. Restricted rights should be enough for ordinary document reads and writes; there is no need to go to unrestricted.

## Worth playing, worth taking apart

None of the Domino features here are new: File resources, web agents, a hidden view, the ACL, and a formula function from Release 6. If you have a Domino server and need an event page, a poll, or a sign-up tool, this combination works today.

Go [play a round](https://openntf.org/game) first, and keep an eye out for the pineapple pizza. Happy 25th, OpenNTF.

[^supabase]: Supabase: a hosted back-end service built on PostgreSQL, offering a database, authentication, and real-time message channels.
[^threejs]: three.js: a JavaScript library for drawing 3D graphics in the browser.
[^salt]: Salt: random data mixed in before hashing, so identical inputs give different results and precomputed lookup tables are of little use.
