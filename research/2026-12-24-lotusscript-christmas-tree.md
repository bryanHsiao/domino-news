---
article: lotusscript-christmas-tree
status: published
review_model: Opus 5.5（獨立 general-purpose 子代理，只用 WebFetch/Read/Glob 重抓 17 個官方頁）
review_result: ISSUES → 已修（0 BLOCKER / 3 minor / 2 nit，全部採納）
---

# 研究紀錄：平安夜 LotusScript 聖誕樹（2026-12-24，Path B 當日發布）

## NotebookLM

- 未使用。原因：時間只剩約 2 小時要趕平安夜當天上線；這篇用到的 API 都是單一屬性／方法，直接抓官方方法頁比 notebook 精準。LS notebook（bb543ae4）本次沒問。
- Java／SSJS notebook 仍為汙染狀態（同 12 月系列 sidecar）。

## WebFetch（curl 抓 help.hcl-software.com 14.5.1，全部非 404）

| 頁面 | 取得的事實 |
|---|---|
| H_PROMPT.html | 「@NewLine cannot be used in prompt. Use @Char(13) to insert a carriage return.」；顯示文字上限 255 字元；[Ok] 樣式 |
| H_NEWLINE.html | 「In Notes, this function does not work in ... or inside of @Prompt. If you need to insert a carriage return inside an @Prompt formula, see @Char.」（與 @Prompt 頁一致） |
| H_FOR_FUNCTION.html | @For(initialize; condition; increment; statement; ...)，R6 新增 |
| H_REPEAT.html | @Repeat(string; number; numberchars)；結果不能超過 1,024 字元 |
| H_SETRGB_METHOD_COLOR.html | 回傳「Closest Domino color to the RGB value」；參數 0-255 |
| H_CREATECOLOROBJECT_METHOD_SESSION.html | Set obj = session.CreateColorObject()，R6 新增 |
| H_NOTESCOLOR_PROPERTY.html（RTStyle） | Integer，0-240 Domino color index；STYLE_NO_CHANGE 255 |
| H_EXAMPLES_NOTESCOLOR_PROPERTY.html | 官方範例：改 NotesColor 後再 AppendStyle（COLOR_RED / COLOR_DARK_MAGENTA） |
| H_NOTESFONT_PROPERTY.html | 預定義 FONT_COURIER(4)/FONT_HELV(1)/FONT_ROMAN(0)，其他「starting at 5, with GetNotesFont」 |
| H_FONTSIZE_PROPERTY.html | 1–250 |
| H_BOLD_PROPERTY.html | True/False/STYLE_NO_CHANGE |
| H_ALIGNMENT_PROPERTY_6587.html | ALIGN_CENTER (3) 等 |
| H_APPENDPARAGRAPHSTYLE_METHOD_1636_ABOUT.html | 「Text following the paragraph style is rendered using that paragraph style's attributes.」；edit mode 需 close/reopen |
| H_APPENDSTYLE_METHOD.html | 「Text following the style is rendered using that style's attributes until another style is appended.」 |
| H_APPENDTEXT_METHOD.html | AppendText 內的換行不產生新段落，新段落用 AddNewLine；edit mode 需 close/reopen |
| H_ADDNEWLINE_METHOD.html | AddNewLine(n% [, forceParagraph])，forceParagraph 預設 True |
| H_EDITDOCUMENT_METHOD.html | EditDocument([editMode],[notesDocument],...)；False = Read mode |

- 顏色常數：本機 C:/HCL/NotesR1202/lsconst.lss 沒有 COLOR_* 常數（Notes 類別常數內建於 LSX），所以範例改用 SetRGB 而不是不確定名稱的常數。

## 矛盾檢查

- @NewLine 頁與 @Prompt 頁對「@Prompt 內不能用 @NewLine」說法一致。
- 無其他矛盾。

## 推論／待實測

- `AddNewLine` 開的新段落是否沿用 `ALIGN_CENTER`：AppendParagraphStyle 頁只說「Text following...」，以使用者 Notes 12.0.2 實測截圖為準。
- `@Prompt` 對話框是否為比例字型（ASCII 樹會不會歪）：官方沒寫，以實測為準。
- `@Repeat(" "; 0)` 回傳空字串：官方沒寫，以實測為準（第 7 層 h-i=0）。

## 實測（使用者 Notes 12.0.2 用戶端，2026-12-24 晚）

- Formula 版：@Prompt 對話框為比例字型，空白比 * 窄，樹左緣不齊、樹幹偏左（截圖 public/post-images/xmas-tree-formula-prompt.png）。@Repeat(" "; 0) 未報錯。
- LS 版：每一層都置中 → AddNewLine 開的新段落沿用 ALIGN_CENTER（截圖 public/post-images/xmas-tree-richtext.png）；SetRGB 顏色、隨機燈泡皆正常。
- 在 mail file 跑（Memo 表單、Body 為 Rich Text）。

## 加碼段：閃燈（2026-12-24 晚追加）

- H_NOTESTIMER_CLASS.html：「Represents a mechanism for triggering an event every fixed number of seconds.」；New NotesTimer(interval [, comment])；「The interval is not guaranteed」；Interval 為 Integer 秒（H_INTERVAL_PROPERTY）。
- H_EXAMPLES_NOTESTIMER_CLASS.html：官方範例在 PostOpen 建 timer、On Event Alarm From ... Call handler。
- H_ALARM_EVENT.html：handler 用 On Event 建立。
- H_REFRESHHIDEFORMULAS_METHOD.html：「Recalculates the hide-when formulas on the current document form.」
- H_REFRESH_METHOD_UIDOC.html：Refresh(True) 是前端→後端同步 rich text、只在 Edit mode 有效 → 不適用。
- H_CLOSE_METHOD_UIDOC.html：Close([immediate])。
- H_ADDNEWLINE_METHOD.html：forceParagraph False「the new line is added, but does not force a new paragragh」（官方原文拼錯，照引）。
- 使用者另一個 app（員工打卡 Main.form）用同樣 PostOpen + NotesTimer + FieldSetText 每秒更新時鐘，佐證 timer 事件間用戶端會重畫。
- 實測：① agent 內 Sleep + Close(True) + EditDocument 迴圈 → 看不出變化（原因推論：agent 執行中不重畫）。② 兩格 hide-when，DrawTree 用 AppendParagraphStyle + AddNewLine(1) → 兩棵樹同時顯示、只上下跳一行（推論：hide-when 只管表單段落，不管 RT 內容自己的段落）。③ 拿掉 AppendParagraphStyle、改 AddNewLine(1, False)、置中交給表單段落、三格 → 單棵樹每秒換燈（影片 public/post-images/xmas-tree-blink.mp4）。讀取模式改 uidoc.Document 的 Phase，hide-when 讀得到新值（官方沒寫，實測）。
- 表單以 DXL 寫進使用者的 ODP（odp-xmas/Forms/XmasTree.form，無 noteinfo，Designer Refresh + Sync 成功匯入）。

## 獨立審查 (review)

VERDICT：ISSUES（0 BLOCKER）→ 全部修正後 ship

- minor 1：pubDate 22:00 會被 posts.ts 過濾、且違反 07:30 慣例 → 改 07:30。
- minor 2：TL;DR「已實測、附截圖」在截圖前不成立 → 截圖補齊後保留，並加一句 Formula 樹會歪。
- minor 3：「新段落各自置中」是推論 → 改寫為官方沒明寫、實測每層置中。
- nit 4：「預設字型」→「字型常數」，補「編號從 5 開始」。
- nit 5：寄卡片寫明加兩行 `doc.SendTo` 與 `Call doc.Send(False)`。
- 審查者確認：所有引述逐字、LS／Formula 範例方法名參數型別、SSJS 類別名稱、站內連結 slug、inline link 多樣性。

## 加碼段獨立審查

VERDICT：ISSUES（1 BLOCKER）→ 全部修正後 ship

- BLOCKER：文中說「沿用前面的 DrawTree」但主菜沒有這個 Sub → 改放完整閃燈版 agent（Initialize + DrawTree，含 Dim f）。
- minor：片段缺 Dim f；「前面引過 close and reopen」方向錯（實際在後面）；實測描述「三格同時出現」與 sidecar「兩格」不符 → 改「當時只做兩格」。
- nit：zh 照引 paragragh 補「原文拼錯，照引」；補 NotesTimer 頁「intended for use in Notes UI objects and not agents」；補 RefreshHideFormulas「is an expensive operation」提醒。
- 審查者確認：NotesTimer / RefreshHideFormulas / AddNewLine 引述逐字、官方範例在 PostOpen 建 timer、表單程式碼語法、推論標示。

## 檢查清單

- [x] 使用者 Notes 12.0.2 實測（Formula + LS）截圖
- [x] build 通過
- [x] 獨立審查（VERDICT 見上）
- [x] inline link：zh/en 各 4 個外部連結、4 個不同 URL（各 25%）
- [x] 站內連結 slug 全部存在

## 標題候選

- 平安夜用 LotusScript 種一棵聖誕樹：Rich Text 置中、等寬字和隨機燈泡（採用）
- 在 Notes 文件裡種聖誕樹：NotesRichTextStyle 換色、ParagraphStyle 置中
- 一支不辦正事的 agent：用 Rich Text 畫一棵會亮燈的聖誕樹

## 變更紀錄

- 2026-12-24 初稿 —— 本 session
- 2026-12-24 審查修正＋實測截圖，Path B 當日發布 —— 本 session
- 2026-12-24 追加「加碼：讓燈真的閃起來」（NotesTimer + hide-when，實測影片）—— 本 session
- 2026-12-24 依使用者意見，加碼段拿掉失敗嘗試（Sleep 迴圈、兩棵樹同時出現），只講可行做法與原理 —— 本 session
- 2026-12-24 pubDate 改 08:00，讓首頁排在同日的 check-stored-formula 前面 —— 本 session
