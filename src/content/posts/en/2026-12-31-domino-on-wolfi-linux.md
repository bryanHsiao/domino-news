---
title: "Keep Domino, swap the Linux underneath: Daniel Nashed moves the Domino container to Wolfi"
description: "On 2026-12-29 Daniel Nashed published his Domino on Wolfi experiment: no HCL installer run, the Domino files are copied at build time from an existing official container image into a Wolfi base image (sponsored by Chainguard), so the OS layer can be rebuilt whenever you like. His Trivy scan shows 99 Linux packages and zero OS-level CVEs, with 19 findings left in Domino's bundled Java and Apache Tika. This piece covers how it works, how to read those numbers (a zero on Wolfi is not comparable with other distributions), the pitfalls documented in the README, the run-time hardening, and the fact that this is an experiment outside HCL support."
pubDate: 2026-12-31T07:30:00+08:00
lang: en
slug: domino-on-wolfi-linux
tags:
  - "Domino Server"
  - "Container"
  - "Security"
  - "Community"
sources:
  - title: "Running HCL Domino on Wolfi Linux — Daniel Nashed's Blog (2026-12-29)"
    url: "https://blog.nashcom.de/nashcomblog.nsf/dx/running-hcl-domino-on-wolfi-linux.htm"
  - title: "nashcom/domino-startscript — wolfi directory on the develop branch (dockerfile, install.sh, build.sh, compose.yml)"
    url: "https://github.com/nashcom/domino-startscript/tree/develop/wolfi"
  - title: "Domino on Wolfi — README (unusual steps, checks, hardening, scan notes)"
    url: "https://github.com/nashcom/domino-startscript/blob/develop/wolfi/README.md"
  - title: "wolfi-dev/os — the Wolfi package repository (sponsored by Chainguard)"
    url: "https://github.com/wolfi-dev/os"
  - title: "Build Commands — HCL Domino Container project docs (-from= for a different base image)"
    url: "https://opensource.hcltechsw.com/domino-container/reference_build/"
  - title: "build.sh — HCL Domino Container project (falls back to ubi, i.e. Red Hat UBI 10, without -from=)"
    url: "https://github.com/HCL-TECH-SOFTWARE/domino-container/blob/main/build.sh"
  - title: "aquasecurity/trivy — container vulnerability scanner"
    url: "https://github.com/aquasecurity/trivy"
relatedJava: []
relatedSsjs: []
cover: "/covers/domino-on-wolfi-linux.webp"
coverStyle: "bw-grain"
---

If you run Domino in containers, you have probably seen this kind of report: scan the image and get dozens or hundreds of CVEs, most of them in operating-system packages that have nothing to do with Domino. Clearing them means waiting for a new image or rebuilding your own, and rebuilding with domino-container means running the HCL installer again.

On 2026-12-29 Daniel Nashed published [Running HCL Domino on Wolfi Linux](https://blog.nashcom.de/nashcomblog.nsf/dx/running-hcl-domino-on-wolfi-linux.htm). He leaves Domino alone and replaces only the Linux underneath it. The three Domino servers in his lab have been running on it for several days, and he moved the production server behind his blog over before publishing the post.

This piece covers how he does it, how to read the numbers, and what to know before trying it. One thing up front: this is a community experiment and **not an HCL-supported configuration**. He says so himself, both in the post and in the README.

---

## TL;DR

- **The approach**: no HCL installer run. At build time an existing official Domino container image is mounted, and its Domino files are copied unchanged into a Wolfi base image. The Domino binaries stay the same; the OS layer can be rebuilt independently.
- **What Wolfi is**: a minimal Linux distribution designed for containers, sponsored by Chainguard, with the glibc environment Domino needs.
- **The numbers**: his Trivy scan shows 99 Linux packages, zero CVEs at the OS level, and 19 findings in the Java libraries and Apache Tika bundled with Domino. A new base image can't fix those; he says they need separate maintenance, and since they ship with Domino that in practice usually means waiting for HCL.
- **Read the zero carefully**: the README says that on Wolfi, Trivy only reports vulnerabilities that already have a fixed package, so the zero can't be compared directly with other distributions.
- **The README has the detail the post doesn't**: version pins, the gdb package, packages that are easy to miss, and how the build checks itself.
- **Status**: it lives in the `wolfi` directory of the `develop` branch of [nashcom/domino-startscript](https://github.com/nashcom/domino-startscript/tree/develop/wolfi), and it changed several times between 12/27 and 12/29.

---

## Which layer changes

The earlier piece [Two Paths to HCL Domino on Container](/domino-news/en/posts/build-your-own-domino-container/) covered HCL's two options: download HCL's prebuilt image, or build your own with HCL's open-source domino-container project. The second one already lets you change the base image: the `-from=` option in the [build command reference](https://opensource.hcltechsw.com/domino-container/reference_build/) picks another Linux to build on, and without it the build uses Red Hat UBI (see the project's [build.sh](https://github.com/HCL-TECH-SOFTWARE/domino-container/blob/main/build.sh)).

So swapping the base OS isn't new in itself. What sets the Wolfi experiment apart is that **it doesn't install Domino at all**. The dockerfile shows it:

```dockerfile
ARG DOMINO_IMAGE=hclcom/domino:latest
ARG BASE_IMAGE=cgr.dev/chainguard/wolfi-base:latest

FROM ${DOMINO_IMAGE} AS domino

FROM ${BASE_IMAGE}
...
RUN --mount=type=bind,source=install.sh,target=/mnt/install.sh \
    --mount=type=bind,from=domino,target=/mnt/domino \
    sh /mnt/install.sh
```

The first stage is the official Domino image you already have; the second is Wolfi. The dockerfile bind-mounts the official image read-only at `/mnt/domino` during the build; `install.sh` then installs the Wolfi packages it needs, creates the `notes` user, and copies `/opt`, `/local`, the start scripts and so on with `cp -a`. `cp -a` keeps owners, modes and file capabilities, so `bindsock`'s ability to bind ports below 1024 comes along too.

The benefit is the one he names: whenever Linux security fixes land, you can rebuild the image yourself with no need to run the Domino installer again. In other words, OS-level fixes don't have to wait for a new HCL image.

That runs in the opposite direction from another piece on this site, [Containerizing HCL Domino 9.0.1 Outside HCL's Official Scope](/domino-news/en/posts/build-hcl-domino-9-container/). That one installs from scratch on a version HCL publishes no image for. The Wolfi experiment takes HCL's finished product and replaces only the operating system beneath it.

## Reading the numbers

He scanned his Wolfi-based Domino image with [Trivy](https://github.com/aquasecurity/trivy):

| Item | Result |
|---|---|
| Linux packages | 99 |
| CVEs in Wolfi (OS) packages | 0 |
| Domino-bundled Java libraries and Apache Tika | 19 findings |

Three things to keep apart:

1. **The zero is an OS-level zero.** The 19 findings sit in components Domino ships itself. A new base image doesn't touch them, and he notes they need their own maintenance; since they ship with Domino, that in practice usually means waiting for HCL.
2. **The zero doesn't compare across distributions.** This is at the end of the [README](https://github.com/nashcom/domino-startscript/blob/develop/wolfi/README.md): on Wolfi, Trivy only reports vulnerabilities that have a fixed package, while other distributions may list unfixed ones as well. Putting Wolfi's 0 next to a few dozen findings on UBI or Ubuntu compares two different things.
3. **A scan is a point in time.** In his words, "A vulnerability scan is always a snapshot in time." Today's zero may not be next month's. Wolfi keeps its packages very current, which only helps if you actually rebuild regularly.

## Details in the README worth reading

The blog post is short; the engineering is in the README. These are the points I'd expect someone doing this themselves to trip over:

**1. The base image's version pins make `apk upgrade` a no-op.** Every line of `/etc/apk/world` in the Wolfi base image pins an exact version (for example `glibc-2.44=2.44-r32`). `apk upgrade` respects the pins and upgrades nothing. His first build kept glibc findings for exactly that reason, even though the fixed package was out. `install.sh` strips everything after the `=` with `sed` before upgrading.

He spells out the cost too: the same dockerfile can produce different package versions on another day. His advice is to test an image and ship that exact image, not rebuild it somewhere else.

**2. Install the small gdb.** NSD needs gdb for call stacks. Asking for plain `gdb` pulls in `gdb-multiarch` (147 MiB); writing `gdb !gdb-multiarch` selects the plain `gdb` (34 MiB). `install.sh` also gives gdb `cap_sys_ptrace`, so the container must run with `SYS_PTRACE` or gdb won't start.

**3. Packages that are easy to miss.** The README has a table:

| Package | Provides | Without it |
|---|---|---|
| `util-linux-misc` | `whereis` | `nsd.sh` calls itself endlessly |
| `posix-libc-utils` | `locale` | the start script fails with `locale: command not found` |
| `iproute2` | `ip`, `ss` | the NSD report has no network section |
| `glibc-locale-en`, `-de` | locales | no `en_US.UTF-8` or `de_DE.UTF-8` |

He traces the `whereis` one to a bug in `nsd.sh` itself: its fallback for a missing `whereis` reads `$Rummage $1` instead of `Rummage $1`.

**4. The package manager doesn't know what Domino needs.** Domino arrives as copied files, so `apk` resolves no dependencies for it. `build.sh` therefore finishes with a check (also available on its own as `./build.sh -check`) that lists missing shared libraries and commands the scripts use but can't find. The domino-container project's `AutomationTest.sh` then runs a real test pass.

## Run-time hardening

`install.sh` strips SUID and SGID from every file in the image and fails the build if any remain. The rest of the hardening is applied when the container starts; the README ships a `compose.yml` example:

| Setting | Why |
|---|---|
| Read-only root | Domino writes only to the `/local` volume and `/tmp` |
| tmpfs for `/tmp` | writable, not persistent |
| Volume for `/local` | all of `/local` must be writable, not just `/local/notesdata` |
| `cap_drop: ALL` | only the two below are added back |
| `NET_BIND_SERVICE` | lets `bindsock` bind ports below 1024 |
| `SYS_PTRACE` | NSD uses gdb to write call stacks |

Note that `compose.yml` publishes no ports on purpose, so it can run next to another server on the same host. Add `ports` for real use, or reach the container by its IP.

Two warnings the README calls out:

- **Don't set `no-new-privileges`.** It disables file capabilities, which `bindsock` and gdb rely on.
- **The setup page has no login.** The example does first-time setup in a browser on port 1352, and that page needs no login, so finish setup right away and only on a trusted network. `DOMSETUP_PASSWORD` adds a password for the user `admin`.

## Should you follow?

- **Think it through before production.** This is outside HCL support. The README says up front: "This is an experiment and not an HCL supported platform."
- **It's still moving.** The `develop` branch changed several times in three days; pin a specific commit if you build on it.
- **It's good for learning.** Even if you never switch to Wolfi, the README shows which Linux tools and capabilities a Domino container actually depends on. That's useful to anyone building their own image or chasing an NSD problem.

He puts this in his container-security plan for 2027: minimal images such as Wolfi inside the container, and minimal Docker hosts outside it. For the host side he recently wrote about [using Alpine Linux to reduce the attack surface of DMZ servers](https://blog.nashcom.de/nashcomblog.nsf/dx/alpine-linux-reducing-the-attack-surface-of-dmz-servers.htm). Wolfi's own packages live in [wolfi-dev/os](https://github.com/wolfi-dev/os) if you want to see how it is maintained.
