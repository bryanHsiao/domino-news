---
slug: openntf-25th-anniversary-game
title: "OpenNTF 25 週年出了一款 3D 小遊戲，排行榜靠兩支 LotusScript agent"
lang: zh-TW · en
pubDate: 2026-12-16T07:30:00+08:00
tags: ["OpenNTF", "LotusScript", "Community"]
status: staged
requester: 使用者（貼 OpenNTF blog 連結詢問，指定 12/16 發布）
author_model: Opus 5.5
review_model: general-purpose (獨立 fact-check subagent)
review_result: "ISSUES→已修：1 BLOCKER（即時分數會經過 Supabase）+ 3 minor + 5 nit 全數處理"
created: 2026-12-15
updated: 2026-12-15
---

# Research trail — openntf-25th-anniversary-game (2026-12-16)

**Topic**: OpenNTF 25 週年紀念遊戲的 Domino 架構：NSF File resource + 兩支 LotusScript web agent + Supabase。社群新聞，帶技術內容。

## 研究來源

- **NotebookLM**：Formula notebook https://notebook.google.com/notebook/88a36413-60b3-4884-b78d-726de79832d6 ｜ 問了兩次。第一次完整問句（@HashPassword 的語法／回傳值／是否加鹽／@VerifyPassword 比對／與 @Password 關係／限制／範例）只抓到「正在搜尋來源」。第二次問句："What do the sources say about @HashPassword, @VerifyPassword and @Password? Give syntax, return value, usage notes and examples, quoting verbatim. Do the sources say whether the @HashPassword result is salted? Mark anything absent as Missing Information." ｜ ⚠️ 有回答，但 notebook 只有一行摘要，其餘皆 Missing Information → 改抓官方頁。
- **直接抓取**（curl，全部 200 且 title 非 404 頁）：
  - https://www.openntf.org/main.nsf/blog.xsp?permaLink=KBRS-E2NFR6 — 主來源：伺服器端架構、ACL、token、Supabase 分工
  - https://openntf.org/game — 遊戲原始碼（2,391,393 bytes，server: Lotus-Domino）：fetch 內容、LB_URL 邏輯、外部資源、Supabase 匿名登入、更新頻率註解
  - https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD.html — "double digest encoded for maximum security"、Release 6、沒提到 salt
  - https://help.hcl-software.com/dom_designer/14.5.1/basic/H_VERIFYPASSWORD.html — 比對函式與 tolstoy 範例
  - https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LOTUSSCRIPT_AND_JAVA_AGENTS_WEB.html — 沒勾 Run as web user 就用簽署者權限
  - https://help.hcl-software.com/dom_designer/14.5.1/basic/h_setup_agent_security_steps.html — "Users with Reader access or higher can run shared agents"；勾 Run as web user 時 "prompts Web users for their name and password"
  - https://help.hcl-software.com/domino/14.5.1/admin/conf_defaultaclentries_c.html — 沒有 Anonymous 項目時，匿名使用者套用 -Default-（發布前依站長提問補查）
  - 註：官方頁沒有直接寫「匿名可以執行 agent」，由 Reader 規則推得，與 OpenNTF 公告「Anonymous players are Readers… run the two agents」一致。公告沒說是用 Anonymous 還是 -Default- 設定，文中不指明。
- **實測（2026-12-15）**：瀏覽器開 openntf.org/game，location.pathname = /game，LB_URL 為空字串，GET lbTop 回 404。只做 GET；lbSubmit 沒有送資料測試，文中已註明。
- **矛盾檢查**：
  - 原文說「Scores never go to Supabase」，但前端 mpTick 每次廣播都帶 `sc:shiftScore`。收斂：文章改寫成「排行榜成績只存在 Domino」，並寫明即時分數走 Supabase 頻道。
  - 原文說雜湊有加鹽，HCL 頁面沒提 salt。收斂：歸因給原文，並寫明 HCL 頁沒提。
- **未能查證**：agent 的 LotusScript 原始碼沒有公開，伺服器端描述全部歸因給原文。

## 獨立審查 (review)

- reviewer 模型：general-purpose（獨立 fact-check subagent，重新抓所有來源）
- VERDICT：ISSUES（已修）
- 抓到的問題：
  - BLOCKER：「成績不進 Supabase」與前端原始碼不符 → 改寫
  - minor：「agent 是唯一關卡」只適用寫入 → 限定為寫入，補 Reader 可直接讀文件、需用 Readers 欄位保護
  - minor：短網址 404 應一併提到送成績 → 補上，標明未實測
  - minor：簽署 ID 漏提 Server document 的 agent 執行權限 → 補上
  - nit：token 證明的是同一個瀏覽器、Domino 帳號的標題、註解用字、推論語氣、11.0.1 連結改 14.5.1 → 皆已改

## 查證 checklist

- [x] NotebookLM → WebFetch 研究鏈走完（NotebookLM 缺資料，改抓官方頁）
- [x] 交叉驗證無矛盾（兩處矛盾已收斂，見上）
- [x] 所有 URL 非 404
- [x] inline-link diversity（單一 URL 最高 29%）
- [x] build 通過（暫放 posts/ 驗證後移回）
- [x] humanizer-zh-tw（作者依規則自審，未評分）
- [x] 獨立審查

## 標題候選

- [汰除] 概念：`一個 NSF 撐起一款網頁遊戲` — 多人連線其實靠 Supabase，承諾過頭
- [汰除] 問題先行：`匿名只有 Reader，成績怎麼寫進 NSF？` — 重點清楚，但看不出是 OpenNTF 週年遊戲
- [選定] 反差：`OpenNTF 25 週年出了一款 3D 小遊戲，排行榜靠兩支 LotusScript agent` — 事件與技術重點都在，沒有誇大

## 異動日誌

- 2026-12-15 建檔、研究、雙語草稿（Opus 5.5）
- 2026-12-15 獨立審查 ISSUES → 全數修正
- 2026-12-15 標題自決、進 _pending
- 2026-12-15 補 NotesSession.HashPassword 與左括號提醒，連到同日的 hashpassword-verifypassword（該段由新文的獨立審查一併核對）
