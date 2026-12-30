---
slug: domino-on-wolfi-linux
title: "不重裝 Domino，只換底下的 Linux：Daniel Nashed 把 Domino 容器搬上 Wolfi"
lang: zh-TW · en
pubDate: 2026-12-31T07:30:00+08:00
tags: ["Domino Server", "Container", "Security", "Community"]
status: staged
requester: 使用者（Domino 晨報 2026-12-30 選題）
author_model: Opus 5.5
review_model: Opus 5.5（general-purpose 獨立 fact-check subagent，未參與寫作）
review_result: 獨立 fact-check VERDICT：ISSUES（10 項 minor/nit，已全部處理）；humanizer 自審
created: 2026-12-30
updated: 2026-12-30
---

# Research trail — domino-on-wolfi-linux (2026-12-30)

**Topic**: 社群新聞。Daniel Nashed 2026-12-29 發表 Domino on Wolfi 實驗：不跑 HCL installer，build 時從官方 Domino image 複製檔案到 Wolfi base image。接站上 5/21（容器兩條路）、5/22（9.0.1 容器 PoC）。

## 研究來源

- **NotebookLM**：未使用。站上沒有容器／Linux 發行版主題的 notebook（現有 notebook 是 LS／Java／SSJS／DRAPI／Admin／Formula／Domino IQ），而本文主張全部出自社群作者自己的文章與 repo，NotebookLM 無從佐證。改以第一手來源（原文 + repo 檔案）逐條核對，已在交付時告知使用者。
- **第一手來源**（全部 curl／gh api 驗證 200）：
  - https://blog.nashcom.de/nashcomblog.nsf/dx/running-hcl-domino-on-wolfi-linux.htm — 原文：multi-stage build、99 packages、0 OS CVE、19 findings（Java＋Tika）、lab 三台數日、部落格正式環境已遷、"community initiative and not an officially supported HCL Domino configuration"、"A vulnerability scan is always a snapshot in time."
  - https://github.com/nashcom/domino-startscript/tree/develop/wolfi — 分支名是 `develop`（晨報寫 development，已更正）；commits：首個 610a62c 為 2026-12-23（add Wolfi experimental build tooling），12/27 四個、12/29 一個；文章「12/27 到 12/29 改了好幾次」仍成立。README 內文寫 `docker-compose.yml`，repo 實際檔名是 `compose.yml`，文章用實際檔名。
  - wolfi/README.md（develop）— "This is an experiment and not an HCL supported platform."；/etc/apk/world 版本鎖定與 sed 解法＋可重現性代價；gdb !gdb-multiarch（147→34 MiB）；易漏套件表（whereis→nsd.sh 無限呼叫自己、`$Rummage $1` bug）；build.sh -check；SUID/SGID 移除；run-time 強化表；不要設 no-new-privileges；setup page 無登入、DOMSETUP_PASSWORD；"For Wolfi, Trivy only reports vulnerabilities for which a fixed package exists."
  - wolfi/dockerfile — `DOMINO_IMAGE=hclcom/domino:latest`、`BASE_IMAGE=cgr.dev/chainguard/wolfi-base:latest`、bind mount from=domino。
  - wolfi/install.sh — cp -a 複製 /opt /local 等；setcap gdb；殘留 SUID/SGID 則 exit 1。
  - wolfi/compose.yml — read_only、tmpfs /tmp、cap_drop ALL、cap_add NET_BIND_SERVICE＋SYS_PTRACE。
  - https://github.com/wolfi-dev/os — README："sponsored by Chainguard"、為容器設計。
  - https://opensource.hcltechsw.com/domino-container/reference_build/ — `-from=<image>` 可換 base image（佐證「換 base OS 本身不新」）。
  - https://github.com/HCL-TECH-SOFTWARE/domino-container/blob/main/build.sh — 未指定 -from= 時 `FROM_IMAGE=ubi`，`ubi|ubi10` 對到 `registry.access.redhat.com/ubi10`（reference_build 頁沒寫預設，故補此出處）。
  - https://github.com/aquasecurity/trivy — 工具連結。
  - https://blog.nashcom.de/nashcomblog.nsf/dx/alpine-linux-reducing-the-attack-surface-of-dmz-servers.htm — 主機端 Alpine 文。
- **矛盾檢查**：部落格與 README 一致；晨報「development branch」與 repo 實際 `develop` 不符 → 以 repo 為準。CVE 數字未自行重跑 Trivy，文中寫成作者實測。

## 獨立審查 (review)

- reviewer 模型：Opus 5.5（general-purpose subagent，WebFetch 重抓部落格、raw README/dockerfile/install.sh/compose.yml、wolfi-dev/os、domino-container reference_build 與 build.sh）
- VERDICT：ISSUES（已修）
- 抓到的問題：(1)「不必等 HCL 出新版」被寫成作者原話→改為作者原話＋「換句話說」推論；(2)「19 筆要等 HCL」寫成事實→改為作者說要另外維護＋「實務上多半得等 HCL」；(3)「預設 UBI」引用頁沒寫→補 build.sh 出處；(4)「README 第一段」不精確→「開頭」；(5) compose 範例沒開 port 未提→補一段；(6)「Wolfi 套件更新快」無出處→改「版本很新」（對應原文 very current）；(7) 掛載是 dockerfile 不是 install.sh→改；(8) 不在支援範圍講兩次→刪後句（未採用「不能找 HCL 開 case」，那也是推論）；(9) sidecar commit 範圍/檔名→補記；(10) 開場「重 build 要重跑 installer」→限定為用 domino-container 重 build。
- 確認無誤：99/0/19、147/34 MiB、`$Rummage $1`、所有英文引述逐字、兩張表、no-new-privileges、setup page 無登入、Trivy 在 Wolfi 只報有修補版、站內連結 slug。

## 查證 checklist

- [x] 第一手來源逐條核對（無 NotebookLM，原因見上）
- [x] 交叉驗證無矛盾（分支名已更正）
- [x] 所有 URL 非 404
- [x] inline-link diversity（每語言 8 條不重複 URL，單一 URL 12.5%）
- [x] build 通過
- [x] humanizer-zh-tw
- [x] 獨立審查

## 標題候選

- [汰除] 晨報切角：`第三條路：換掉 Domino 容器的 base OS` — domino-container 本來就能 -from= 換 base image，「換 base OS」不新，會誤導
- [汰除] 數字先行：`99 個套件、作業系統零 CVE：Domino 跑在 Wolfi 上` — 把零 CVE 當賣點，與「這個零不能跨發行版比」的重點相衝
- [選定] 做法先行：`不重裝 Domino，只換底下的 Linux：Daniel Nashed 把 Domino 容器搬上 Wolfi` — 點出真正的差異（不跑 installer、只換 OS 層）

## 異動日誌

- 2026-12-30 使用者從晨報選題、定 12/31；讀原文＋repo、zh/en 草稿、sidecar 建檔（Opus 5.5）
- 2026-12-30 獨立審查 ISSUES 10 項→全部處理；build 驗證；進 _pending
