---
title: "不重裝 Domino，只換底下的 Linux：Daniel Nashed 把 Domino 容器搬上 Wolfi"
description: "Daniel Nashed 在 2026-12-29 發表 Domino on Wolfi 實驗：不跑 HCL installer，build 時把 Domino 檔案從現成的官方容器 image 複製到 Chainguard 贊助的 Wolfi base image，作業系統那層可以自己隨時重建。他的 Trivy 掃描是 99 個 Linux 套件、作業系統層零 CVE，Domino 內建的 Java 與 Apache Tika 仍有 19 筆。這篇整理做法、數字該怎麼讀（Wolfi 上的零不能直接跟其他發行版比）、README 裡幾個踩坑細節、執行時的強化設定，以及它目前是實驗、不在 HCL 支援範圍內這件事。"
pubDate: 2026-12-31T07:30:00+08:00
lang: zh-TW
slug: domino-on-wolfi-linux
tags:
  - "Domino Server"
  - "Container"
  - "Security"
  - "Community"
sources:
  - title: "Running HCL Domino on Wolfi Linux — Daniel Nashed's Blog（2026-12-29）"
    url: "https://blog.nashcom.de/nashcomblog.nsf/dx/running-hcl-domino-on-wolfi-linux.htm"
  - title: "nashcom/domino-startscript — develop 分支 wolfi 目錄（dockerfile、install.sh、build.sh、compose.yml）"
    url: "https://github.com/nashcom/domino-startscript/tree/develop/wolfi"
  - title: "Domino on Wolfi — README（特殊步驟、檢查、強化設定、掃描說明）"
    url: "https://github.com/nashcom/domino-startscript/blob/develop/wolfi/README.md"
  - title: "wolfi-dev/os — Wolfi 套件庫（Chainguard 贊助）"
    url: "https://github.com/wolfi-dev/os"
  - title: "Build Commands — HCL Domino Container 專案文件（-from= 換 base image）"
    url: "https://opensource.hcltechsw.com/domino-container/reference_build/"
  - title: "build.sh — HCL Domino Container 專案（沒指定 -from= 時用 ubi，對到 Red Hat UBI 10）"
    url: "https://github.com/HCL-TECH-SOFTWARE/domino-container/blob/main/build.sh"
  - title: "aquasecurity/trivy — 容器弱點掃描工具"
    url: "https://github.com/aquasecurity/trivy"
relatedJava: []
relatedSsjs: []
cover: "/covers/domino-on-wolfi-linux.webp"
coverStyle: "bw-grain"
---

跑 Domino 容器的人多半看過這種報告：拿弱點掃描工具掃一遍 image，結果幾十上百筆 CVE，大部分落在作業系統套件，跟 Domino 本身無關。要清掉，就得等新版 image，或自己重 build，而用 domino-container 重 build 又得重跑一次 HCL installer。

Daniel Nashed 在 2026-12-29 發了一篇 [Running HCL Domino on Wolfi Linux](https://blog.nashcom.de/nashcomblog.nsf/dx/running-hcl-domino-on-wolfi-linux.htm)，做法是 Domino 不動，只把它底下的 Linux 換掉。他實驗室的三台 Domino 已經在上面跑了幾天，連部落格本身的正式環境也在發文前遷過去了。

這篇整理他怎麼做、那幾個數字該怎麼讀，以及想試的話要先知道什麼。先說清楚：這是社群實驗，**不是 HCL 官方支援的組態**，作者自己在文章和 README 裡都寫明了。

---

## 重點摘要

- **做法**：不重跑 HCL installer。build 時把現成的官方 Domino 容器 image 掛進來，把 Domino 檔案原封不動複製到 Wolfi base image。Domino 二進位不變，作業系統那層可以獨立重建。
- **Wolfi 是什麼**：Chainguard 贊助、專為容器設計的精簡 Linux 發行版，提供 Domino 需要的 glibc 環境。
- **數字**：作者的 Trivy 掃描結果是 99 個 Linux 套件、作業系統層零 CVE，Domino 內建的 Java 和 Apache Tika 仍有 19 筆。後者換 base image 解決不了，作者說要另外維護；這些元件隨 Domino 一起出貨，實務上多半得等 HCL 修補。
- **讀數字要小心**：作者 README 寫明，Trivy 在 Wolfi 上只列「已有修補版」的漏洞，這個零不能直接拿去跟其他發行版的數字比。
- **README 比部落格文章詳細**：版本鎖定、gdb 套件、容易漏裝的套件、build 完的檢查方式都寫在裡面。
- **狀態**：放在 [nashcom/domino-startscript](https://github.com/nashcom/domino-startscript/tree/develop/wolfi) 的 `develop` 分支 `wolfi` 目錄，12/27 到 12/29 幾天內改了好幾次，還在動。

---

## 這次換的是哪一層

站上之前的〈[HCL Domino 容器化部署的兩條路](/domino-news/posts/build-your-own-domino-container/)〉介紹過官方的兩條路：下載 HCL 預先 build 好的 image，或用 HCL 開源的 domino-container 專案自己 build。後者本來就能換 base image，[build 指令說明](https://opensource.hcltechsw.com/domino-container/reference_build/)裡的 `-from=` 參數可以指定其他 Linux 當底，沒指定時用 Red Hat UBI（見專案的 [build.sh](https://github.com/HCL-TECH-SOFTWARE/domino-container/blob/main/build.sh)）。

所以「換 base OS」本身不新。Wolfi 這個實驗不同的地方在於**它完全不安裝 Domino**。看 dockerfile 就很清楚：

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

第一階段就是你已經有的官方 Domino image，第二階段是 Wolfi。dockerfile 在 build 時把官方 image 唯讀掛到 `/mnt/domino`，`install.sh` 再裝好需要的 Wolfi 套件、建 `notes` 使用者，再用 `cp -a` 把 `/opt`、`/local`、啟動腳本這些檔案複製過去。`cp -a` 會保留擁有者、權限和 file capability，所以 `bindsock` 綁 1024 以下 port 的能力也一起帶過去。

好處是作者說的這句：Linux 套件出安全修補時，可以自己隨時重新 build image，不必重跑 Domino installer。換句話說，作業系統這層的修補不用等 HCL 出新 image。

這跟站上另一篇〈[在 HCL 官方支援範圍外把 Domino 9.0.1 包進 Container](/domino-news/posts/build-hcl-domino-9-container/)〉方向剛好相反。那篇是在官方不提供 image 的版本上，自己從 installer 一路裝起；Wolfi 這篇是拿官方已經裝好的成品，只換掉底下的作業系統。

## 數字怎麼讀

作者用 [Trivy](https://github.com/aquasecurity/trivy) 掃他的 Wolfi 版 Domino image，結果是：

| 項目 | 結果 |
|---|---|
| Linux 套件數 | 99 個 |
| Wolfi（作業系統）套件的 CVE | 0 |
| Domino 內建 Java 函式庫與 Apache Tika | 19 筆 |

三個地方要分開看：

1. **零是作業系統層的零。** 19 筆落在 Domino 自己帶的元件，換 base image 碰不到，作者也寫明這部分要另外維護；這些元件隨 Domino 出貨，實務上多半得等 HCL。
2. **零不能直接跨發行版比。** 這點寫在 [README](https://github.com/nashcom/domino-startscript/blob/develop/wolfi/README.md) 最後：Trivy 在 Wolfi 上只回報已經有修補套件的漏洞，其他發行版可能連「還沒修」的也列出來。所以拿 Wolfi 的 0 去對 UBI 或 Ubuntu 的幾十筆，比的不是同一件事。
3. **掃描只代表當下。** 作者自己說 "A vulnerability scan is always a snapshot in time."，今天的零，下個月可能就不是了。Wolfi 的套件版本很新，但前提是你真的定期重 build。

## README 裡值得看的幾個細節

部落格文章很短，真正的工程細節在 README。下面幾個是我覺得別人自己動手時最容易卡住的：

**1. base image 的版本鎖定會讓 `apk upgrade` 什麼都不做。** Wolfi base image 的 `/etc/apk/world` 每一行都鎖了精確版本（例如 `glibc-2.44=2.44-r32`），`apk upgrade` 會遵守這些鎖定，結果什麼都沒升級。作者第一次 build 就因此留下 glibc 的弱點，明明修補版已經出了。`install.sh` 先用 `sed` 拿掉 `=` 之後的版本號再升級。

代價也寫得很清楚：同一份 dockerfile 換一天 build，裝到的套件版本可能不同。作者的建議是測過哪個 image 就部署哪個，不要換台機器重新 build。

**2. 要裝小的 gdb。** NSD 需要 gdb 才能抓 call stack。套件清單只寫 `gdb` 會裝到 `gdb-multiarch`（147 MiB），寫成 `gdb !gdb-multiarch` 才會選到一般的 `gdb`（34 MiB）。另外 `install.sh` 會幫 gdb 設 `cap_sys_ptrace`，執行容器時要加 `SYS_PTRACE`，不然 gdb 起不來。

**3. 容易漏裝的套件。** README 列了一張表：

| 套件 | 提供 | 少了會怎樣 |
|---|---|---|
| `util-linux-misc` | `whereis` | `nsd.sh` 會無限呼叫自己 |
| `posix-libc-utils` | `locale` | 啟動腳本報 `locale: command not found` |
| `iproute2` | `ip`、`ss` | NSD 報告少了網路那一段 |
| `glibc-locale-en`、`-de` | 語系 | 沒有 `en_US.UTF-8`、`de_DE.UTF-8` |

`whereis` 那條，作者判斷是 `nsd.sh` 本身的 bug：找不到 `whereis` 時的備用寫法把 `Rummage $1` 寫成了 `$Rummage $1`。

**4. 套件管理員不知道 Domino 需要什麼。** Domino 是當檔案複製進來的，`apk` 不會替它解決相依。所以 `build.sh` 最後會跑一次檢查（也可以單獨跑 `./build.sh -check`），列出缺少的 shared library 和腳本會用到但不存在的指令，再搭配 domino-container 專案的 `AutomationTest.sh` 實際測一輪。

## 執行時的強化設定

`install.sh` 會拿掉 image 裡所有檔案的 SUID 和 SGID，留下任何一個就讓 build 失敗。其他強化放在啟動容器時設定，README 附了 `compose.yml` 範例：

| 設定 | 原因 |
|---|---|
| 根目錄唯讀 | Domino 只寫 `/local` volume 和 `/tmp` |
| `/tmp` 用 tmpfs | 可寫、不保留 |
| `/local` 掛 volume | 整個 `/local` 都要可寫，不只 `/local/notesdata` |
| `cap_drop: ALL` | 只加回下面兩個 |
| `NET_BIND_SERVICE` | 讓 `bindsock` 綁 1024 以下的 port |
| `SYS_PTRACE` | NSD 用 gdb 寫 call stack |

另外 `compose.yml` 範例刻意沒開任何 port，方便跟別台 server 放在同一台主機。實際使用要自己加 `ports`，沒開 port 時就用容器的 IP 連。

兩個 README 特別提醒的地方：

- **不要設 `no-new-privileges`。** 它會讓 file capability 失效，`bindsock` 和 gdb 都靠這個。
- **初始設定頁沒有登入。** 範例用瀏覽器開 1352 port 做首次設定，這頁不需要登入，所以要立刻設定完，而且只在信任的網路上做。可以用 `DOMSETUP_PASSWORD` 幫 `admin` 加一組密碼。

## 要不要跟

- **正式環境先想清楚。** 這不在 HCL 的支援範圍內，README 開頭就寫 "This is an experiment and not an HCL supported platform."。
- **它還在變。** `develop` 分支三天內改了好幾次，引用時最好釘住某個 commit。
- **適合拿來學。** 就算不打算換 Wolfi，README 那幾段也說明了 Domino 容器實際依賴哪些 Linux 工具、哪些 capability，對自己 build image 或排查 NSD 問題的人都有參考價值。

作者把這件事放在他 2027 年的容器安全計畫裡：容器內換成 Wolfi 這類精簡 image，Docker 主機也精簡化，主機那一側他前陣子寫過 [用 Alpine Linux 減少 DMZ 伺服器攻擊面](https://blog.nashcom.de/nashcomblog.nsf/dx/alpine-linux-reducing-the-attack-surface-of-dmz-servers.htm)。Wolfi 本身的套件來源在 [wolfi-dev/os](https://github.com/wolfi-dev/os)，想了解它怎麼維護可以從那裡看起。
