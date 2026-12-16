---
title: "OpenNTF 25 週年出了一款 3D 小遊戲，排行榜靠兩支 LotusScript agent"
description: "OpenNTF 25 週年，董事 Keith Brooks 做了一款瀏覽器 3D 小遊戲送給社群。遊戲本體是一個約 2.3 MB 的 HTML 檔，放在 NSF 裡當 File resource；排行榜是同一個 NSF 裡的兩支 LotusScript web agent。這篇整理它怎麼分配 Domino 跟 Supabase 的工作、匿名玩家只有 Reader 權限要怎麼寫入成績，以及想照做時要留意的三件事。"
pubDate: 2026-12-16T07:30:00+08:00
lang: zh-TW
coversHarbour: "openntf"
slug: openntf-25th-anniversary-game
tags:
  - "OpenNTF"
  - "LotusScript"
  - "Community"
sources:
  - title: "Happy Anniversary OpenNTF....The Game — OpenNTF Blog（Keith Brooks，2026-12-11）"
    url: "https://www.openntf.org/main.nsf/blog.xsp?permaLink=KBRS-E2NFR6"
  - title: "OpenNTF 25th Anniversary Edition（遊戲本體）"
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

OpenNTF 今年滿 25 歲，慶祝方式是[送社群一款遊戲](https://www.openntf.org/main.nsf/blog.xsp?permaLink=KBRS-E2NFR6)。

你扮演社群的系統管理員，在一間 3D 辦公室裡跑來跑去：救援一場 webinar、發布一個專案、搞定一場董事會。辦公室裡的開發者用姓名縮寫登場，NTF 是 Nathan T. Freeman，PW 是 Paul Withers，DN 是 Daniel Nashed，都是 Domino 圈的熟面孔。作者是 OpenNTF 董事 Keith Brooks（B2B Whisperer）。

[打開瀏覽器就能玩](https://openntf.org/game)，不用安裝。不過對 Domino 開發者來說，後台的做法也很值得看：遊戲放在 NSF 裡，排行榜則是兩支 LotusScript web agent。

---

## 重點摘要

- 遊戲是**一個約 2.3 MB 的 HTML 檔**，3D 模型都包在裡面，以 File resource 的形式放在 NSF。
- 排行榜在同一個 NSF，由兩支 LotusScript web agent 負責：`lbSubmit` 收成績，`lbTop` 回傳前十名的 JSON。
- 匿名玩家只有 **Reader** 權限。寫入文件的是 agent，用的是**簽署者的權限**。
- 多人即時連線交給 **Supabase**[^supabase]。排行榜成績只存在 Domino，玩家位置則不進 Domino。
- OpenNTF 的文章沒有附 agent 原始碼。下面關於伺服器端的描述來自那篇文章，前端的部分是我看遊戲頁原始碼確認的。

## 一個 HTML 檔，放進 NSF

三年五年後還想打得開的小工具，最怕一堆檔案散在各處。這款遊戲把 three.js[^threejs] 跟 3D 模型全部塞進同一個 HTML 檔，再把這個檔案當成 File resource 放進 NSF，由 Domino 的 HTTP 直接送出去。

所謂「一個檔案」有兩個小例外：Supabase 的 JavaScript 函式庫跟 Google Fonts 字型，還是從外部 CDN 載入。

遊戲頁跟 agent 在同一個 NSF、同一個網域，瀏覽器呼叫 agent 就是一般的同站請求，不必另外處理跨網域設定。

## 排行榜：兩支 agent

一個班次 5 分鐘。時間到了，遊戲會把成績 `POST` 給 `lbSubmit`。打開遊戲頁的原始碼，送出去的是一小段 JSON：

```javascript
fetch(LB_URL + 'lbSubmit?OpenAgent', {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain' },
  cache: 'no-store',
  body: JSON.stringify({
    pid: myId,                    // 玩家 ID
    name: myName || 'Sysadmin',
    token: lbTok(),               // 之前存檔時拿到的 token
    score: Math.round(sc)
  })
})
```

（為了好讀重新排版，註解是我加的。）

`lbSubmit` 替每位玩家維護一份 Score 文件，記最佳成績、最近一次成績和玩過幾個班次。`lbTop` 從一個依最佳成績排序的隱藏 view 讀前十名，用 JSON 回傳。

這類 web agent 通常是這樣寫的：請求從 `DocumentContext` 進來，回應用 `Print` 印出去。想自己做一支，可以看站上的 [LotusScript web agent 的 I/O 模型](/domino-news/posts/lotusscript-web-agent-io/)。

## 匿名只有 Reader，成績怎麼寫得進去？

整套設計裡，我覺得這部分最值得學起來，用在自己的專案。

公開網站的玩家不會登入 Domino，全部是匿名使用者。如果為了讓他們存成績，就把匿名權限開到可以建立文件的程度，任何人都能繞過遊戲，直接往資料庫裡塞文件。

沒登入的人在 Domino 裡也有權限，看的是 ACL 的 `Anonymous` 這一項，[沒有這一項就套用 `-Default-`](https://help.hcl-software.com/domino/14.5.1/admin/conf_defaultaclentries_c.html)。OpenNTF 只給匿名玩家 Reader：可以載入遊戲，也可以執行那兩支 agent，但不能自己建立或修改文件。真正寫入的是 agent，用簽署者的權限執行。

這跟官方文件的兩條規則對得上：

- 共用 agent 的執行權看資料庫 ACL，[「Users with Reader access or higher can run shared agents」](https://help.hcl-software.com/dom_designer/14.5.1/basic/h_setup_agent_security_steps.html)，有 Reader 就能執行。
- Web agent 沒勾 **Run as web user** 時，[用的是簽署者的權限](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_LOTUSSCRIPT_AND_JAVA_AGENTS_WEB.html)。這個選項在這裡也不能勾，勾了 Domino 會要求輸入帳號密碼，匿名玩家就用不了。

所以玩家能寫進什麼，全看 agent 願意替他寫什麼。反過來說，寫入這一側只剩 agent 裡的檢查在把關，傳進來的每個值都要當成不可信的輸入。

讀取則是另一回事。Reader 本來就能讀文件，不必經過 agent，把 view 隱藏起來也擋不住。如果你的文件裡有不想公開的內容，例如 token 的雜湊值，要另外用 [Readers 欄位](/domino-news/posts/readers-authors-fields/)保護。

簽署者跟執行身分的差別，可以看[你的 agent 是用誰的身分在跑](/domino-news/posts/agent-run-as-identity/)。

## 沒有 Domino 帳號，怎麼認出同一個玩家？

玩家 ID 來自 Supabase 的匿名登入，Domino 這邊並不認識他。那要怎麼防止別人拿你的 ID 蓋掉你的成績？

第一次存檔時，系統會產生一組隨機 token，存在玩家的瀏覽器裡。之後每次存檔都要帶著它。NSF 裡不存 token 原文，只存雜湊值，用的是公式語言的 `@HashPassword`。

[`@HashPassword`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_HASHPASSWORD.html) 從 Release 6 就有了。官方說明是把字串做「double digest encoded」，比 `@Password` 安全。OpenNTF 的文章說他們存的是加鹽[^salt]的雜湊；HCL 這一頁沒有提到鹽，文章也沒說明是怎麼加的。

想照著做的話，LotusScript 可以直接呼叫 `NotesSession.HashPassword`，不必繞 `Evaluate`。比對時用搭配的 [`@VerifyPassword`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_VERIFYPASSWORD.html) （LotusScript 是 `NotesSession.VerifyPassword`）就好，不要自己重算雜湊再比字串。官方範例是這樣，結果為真：

```text
@VerifyPassword("tolstoy"; @HashPassword("tolstoy"))
```

有個要小心的地方：我們在 12.0.2 FP8 上測公式版和 Java，左括號開頭的字串都不會被雜湊。四種語言的寫法、實測結果和陷阱，我另外寫在[《@HashPassword 每次算出來都不同》](/domino-news/posts/hashpassword-verifypassword/)。

## 即時連線不靠 Domino

多人模式要讓玩家看到彼此在辦公室裡走動，這部分交給 Supabase：驗證團體密碼、把玩家加進名單、開一個私有的即時頻道，用來傳位置、班次計時，還有班次進行中的即時分數。從程式碼的註解看，位置大約每秒更新三次，沒有變動時每三秒送一次，是為了省 Supabase 免費方案的用量。

分工很乾脆。要留下來的成績存進 Domino，傳完就丟的即時狀態走 Supabase，OpenNTF 的說法是「each does the job it is best at」。

有個小地方玩之前可以先知道：可以不加入團體直接單人玩，但從前端程式看，**沒有加入團體就不會送出成績**。想上排行榜，要先在標題畫面輸入名字和團體密碼。

## 想照做的話，留意三件事

**一、token 擋冒名，不擋灌分。** 分數是瀏覽器算好再送出的。token 存在瀏覽器裡，只能證明「這次跟之前是同一個瀏覽器」，沒辦法證明分數是真的打出來的。文章沒提到伺服器端有沒有另外檢查分數。慶生小遊戲這樣沒什麼關係；如果你的排行榜會發獎品，至少要在 agent 裡檢查分數上限和送出頻率。

**二、短網址會影響相對路徑。** 前端是從目前網址裡找 `.nsf/` 那一段，來決定 agent 的路徑。但公告給的網址是 `openntf.org/game`，裡面沒有 `.nsf`，請求就會變成 `openntf.org/lbTop`。我在 2026-12-15 從這個短網址進去測試，排行榜的請求拿到 404。送成績用的是同一套路徑，應該也會失敗，不過我沒有實際送資料測試。你看到文章時他們也許已經調整了。自己做的時候，如果會替頁面設短網址，agent 路徑就直接寫從根目錄開始的完整路徑，例如 `/apps/game.nsf/lbTop?OpenAgent`。

**三、簽署者的權限別開太大。** 匿名使用者可以觸發這支 agent，而它用簽署者的權限跑。找一個專用的 ID 來簽，ACL 只給它這個 NSF 需要的權限，再到 Server document 的 Security 分頁允許它執行 agent。一般的讀寫文件用 restricted 等級應該就夠了，不必開到 unrestricted。

## 值得玩，也值得拆

這款遊戲用到的 Domino 功能都不新：File resource、web agent、隱藏 view、ACL，加上一個 Release 6 就有的公式函數。手上如果有 Domino 伺服器，想做個活動頁、投票或報名小工具，這個組合現在就能用。

先去[玩一輪](https://openntf.org/game)吧，記得找找鳳梨披薩在哪。OpenNTF，25 歲生日快樂。

[^supabase]: Supabase：以 PostgreSQL 為基礎的雲端後端服務，提供資料庫、登入驗證和即時訊息頻道。
[^threejs]: three.js：在瀏覽器裡繪製 3D 畫面的 JavaScript 函式庫。
[^salt]: 加鹽（salt）：計算雜湊前先混入一段隨機資料，讓相同的內容算出不同的結果，別人就很難用事先算好的對照表反查。
