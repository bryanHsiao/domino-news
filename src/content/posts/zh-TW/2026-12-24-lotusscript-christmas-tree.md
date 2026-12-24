---
title: "平安夜用 LotusScript 種一棵聖誕樹：Rich Text 置中、等寬字和隨機燈泡"
description: "平安夜不辦正事，寫一支 agent 在 Notes 文件裡種一棵會亮燈的聖誕樹。先用 Formula 的 @For 和 @Prompt 畫一棵 ASCII 樹當暖身，再用 LotusScript 的 NotesRichTextStyle、NotesRichTextParagraphStyle 和 NotesColorObject 把彩色的樹寫進 Rich Text，每跑一次燈泡位置都不一樣。"
pubDate: 2026-12-24T08:00:00+08:00
lang: zh-TW
slug: lotusscript-christmas-tree
tags:
  - "LotusScript"
  - "Formula"
  - "Tutorial"
sources:
  - title: "@Prompt (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_PROMPT.html"
  - title: "@For (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_FOR_FUNCTION.html"
  - title: "@Repeat (Formula Language) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REPEAT.html"
  - title: "SetRGB (NotesColorObject - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETRGB_METHOD_COLOR.html"
  - title: "AppendParagraphStyle (NotesRichTextItem - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_APPENDPARAGRAPHSTYLE_METHOD_1636_ABOUT.html"
  - title: "AppendStyle (NotesRichTextItem - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_APPENDSTYLE_METHOD.html"
  - title: "NotesFont (NotesRichTextStyle - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESFONT_PROPERTY.html"
  - title: "EditDocument (NotesUIWorkspace - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EDITDOCUMENT_METHOD.html"
  - title: "NotesTimer (LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESTIMER_CLASS.html"
  - title: "RefreshHideFormulas (NotesUIDocument - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_REFRESHHIDEFORMULAS_METHOD.html"
  - title: "AddNewLine (NotesRichTextItem - LotusScript) — HCL Domino Designer Help"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ADDNEWLINE_METHOD.html"
relatedJava: ["RichTextStyle", "RichTextParagraphStyle", "ColorObject"]
relatedSsjs: ["RichTextStyle", "RichTextParagraphStyle", "ColorObject"]
cover: "/covers/lotusscript-christmas-tree.webp"
coverStyle: "ukiyo-e"
---

今天平安夜，手上的 agent 都排好了，乾脆寫一支不辦正事的：在 Notes 文件裡種一棵聖誕樹，樹上掛彩色燈泡，每跑一次燈泡的位置都不一樣。

順便把站上講過的幾個 rich text 類別拿出來用一次：[`NotesRichTextStyle`](/domino-news/posts/notes-rich-text-style/) 管字的顏色和字型，[`NotesRichTextParagraphStyle`](/domino-news/posts/notes-rich-text-paragraph-style/) 管段落對齊，`NotesColorObject` 把 RGB 換成 Domino 色號。先用 Formula 畫一棵最陽春的 ASCII 樹暖身，再換 LotusScript 種一棵有顏色的。

---

## 重點摘要

- Formula 版用 `@For` 疊出每一層、`@Prompt([Ok]; ...)` 顯示。`@Prompt` 裡換行要用 `@Char(13)`，官方頁寫明 `@NewLine` 在這裡不能用。
- LotusScript 版把樹寫進 Rich Text：段落設 `ALIGN_CENTER`，每一行自己置中，不用像 ASCII 版那樣算前面要補幾個空白。
- 字型設 `FONT_COURIER`（等寬），樹葉和燈泡才會一樣寬，樹的輪廓不會歪。
- 顏色用 `NotesColorObject.SetRGB` 從 RGB 換成最接近的 Domino 色號，再指派給 `NotesRichTextStyle.NotesColor`。
- 每換一次顏色就 `AppendStyle` 一次，之後 `AppendText` 的字都套用這個 style，直到下一次 `AppendStyle`。
- 想讓燈真的閃：表單 `PostOpen` 掛一個 `NotesTimer`，預先畫好三格畫面，用 hide-when 輪流顯示。rich text 的換行要用 `AddNewLine(1, False)`，否則 hide-when 藏不住整棵樹。
- 兩支程式都在 Notes 12.0.2 用戶端跑過，截圖附在文中。Formula 版的樹會歪，原因在下面。

## 暖身：Formula 版，一個對話框裝一棵樹

```text
h := 7;
tree := "";
@For(i := 1; i <= h; i := i + 1;
  tree := tree + @Repeat(" "; h - i) + @Repeat("*"; 2 * i - 1) + @Char(13)
);
tree := tree + @Repeat(" "; h - 1) + "|";
@Prompt([Ok]; "Merry Christmas"; tree)
```

第 i 層前面補 `h - i` 個空白、放 `2i - 1` 顆星，這是畫 ASCII 三角形的老公式。`@For` 的用法在 [`@For` 那篇](/domino-news/posts/formula-for-loop/)講過，`@Repeat` 就是把字串重複 n 次。

換行這裡有個小坑。直覺會寫 `@NewLine`，但 [`@Prompt`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_PROMPT.html) 頁寫得很清楚：

> @NewLine cannot be used in prompt. Use @Char(13) to insert a carriage return.

同一段還寫了對話框文字最多 255 個字元，所以樹別種太高。7 層加樹幹大約 80 個字元，夠用。`@Prompt` 其他樣式的用法可以看 [`@Prompt` 那篇](/domino-news/posts/formula-prompt-picklist/)。

在 Notes 12.0.2 跑出來長這樣：

![Notes 12.0.2 的 @Prompt 對話框，標題 Merry Christmas，裡面是用星號疊成的 ASCII 聖誕樹，左側邊緣不對齊、樹幹偏左](/domino-news/post-images/xmas-tree-formula-prompt.png)

樹是出來了，不過不太好看：左側邊緣歪歪的，樹幹也沒對準樹中間。原因是對話框用的是比例字型，空白比 `*` 窄，「補 h - i 個空白」的算法前提是每個字一樣寬，在這裡不成立。`@Prompt` 沒有參數可以換字型，所以 Formula 版大概就到這裡。要種一棵整齊的樹，得換到可以控制字型和對齊的地方，也就是 Rich Text。

## 主菜：LotusScript 把樹寫進 Rich Text

這支 agent 新增一份 Memo，把樹寫進 `Body`，存檔後直接打開來看。觸發選 Action menu selection、target 選 None。

```lotusscript
Option Public
Option Declare

Sub Initialize
	Const HEIGHT = 9                      ' 樹有幾層
	Dim session As New NotesSession
	Dim ws As New NotesUIWorkspace
	Dim db As NotesDatabase
	Dim doc As NotesDocument
	Dim body As NotesRichTextItem
	Dim style As NotesRichTextStyle
	Dim para As NotesRichTextParagraphStyle
	Dim c As NotesColorObject
	Dim leaf As Integer, trunk As Integer, star As Integer
	Dim bulbs(3) As Integer
	Dim i As Integer, j As Integer

	' 1. 用 RGB 調顏色，SetRGB 回傳最接近的 Domino 色號
	Set c = session.CreateColorObject
	leaf = c.SetRGB(0, 128, 0)
	trunk = c.SetRGB(128, 64, 0)
	star = c.SetRGB(255, 200, 0)
	bulbs(0) = c.SetRGB(255, 0, 0)
	bulbs(1) = c.SetRGB(255, 200, 0)
	bulbs(2) = c.SetRGB(0, 128, 255)
	bulbs(3) = c.SetRGB(255, 0, 255)

	Set db = session.CurrentDatabase
	Set doc = db.CreateDocument
	doc.Form = "Memo"
	doc.Subject = "Merry Christmas from LotusScript"
	Set body = doc.CreateRichTextItem("Body")

	' 2. 段落置中：每一行自己置中，不必算前面要補幾個空白
	Set para = session.CreateRichTextParagraphStyle
	para.Alignment = ALIGN_CENTER
	Call body.AppendParagraphStyle(para)

	' 3. 等寬字型，樹葉和燈泡才會一樣寬
	Set style = session.CreateRichTextStyle
	style.NotesFont = FONT_COURIER
	style.FontSize = 16
	style.Bold = True

	style.NotesColor = star
	Call body.AppendStyle(style)
	Call body.AppendText("*")
	Call body.AddNewLine(1)

	' 4. 一層一層長，兩成機率掛一顆彩色燈泡
	Randomize
	For i = 1 To HEIGHT
		For j = 1 To 2 * i - 1
			If Rnd < 0.2 Then
				style.NotesColor = bulbs(Int(Rnd * 4))
				Call body.AppendStyle(style)
				Call body.AppendText("o")
			Else
				style.NotesColor = leaf
				Call body.AppendStyle(style)
				Call body.AppendText("^")
			End If
		Next
		Call body.AddNewLine(1)
	Next

	style.NotesColor = trunk
	Call body.AppendStyle(style)
	For i = 1 To 2
		Call body.AppendText("###")
		Call body.AddNewLine(1)
	Next

	style.NotesColor = bulbs(0)
	style.FontSize = 12
	Call body.AppendStyle(style)
	Call body.AppendText("Merry Christmas")

	Call doc.Save(True, False)
	Call ws.EditDocument(False, doc)      ' 存檔後直接用讀取模式打開
End Sub
```

在 Notes 12.0.2 跑一次的結果：

![Notes 12.0.2 用讀取模式打開的 Memo，Body 裡是一棵置中的彩色聖誕樹：金色星星、綠色 ^ 樹葉、紅黃藍紫的 o 燈泡、棕色 ### 樹幹，最下面是紅字 Merry Christmas](/domino-news/post-images/xmas-tree-richtext.png)

每一層都對齊中線，燈泡隨機散在樹上。再跑一次，燈泡就換位置、換顏色。

### 置中取代補空白

ASCII 版最麻煩的是算空白：第 i 層要補幾格，樹才會對齊。Rich Text 不用算，開頭 [`AppendParagraphStyle`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_APPENDPARAGRAPHSTYLE_METHOD_1636_ABOUT.html) 放一個 `Alignment = ALIGN_CENTER` 的段落 style，官方說法是「Text following the paragraph style is rendered using that paragraph style's attributes」。每一層用 `AddNewLine(1)` 收尾，`forceParagraph` 預設是 True，所以每一層都是一個獨立段落。官方頁沒有明寫之後開出來的段落會不會沿用置中，實測截圖裡每一層都置中了。

置中只管左右位置，字寬一不一樣它不管。如果用比例字型，`^` 和 `o` 寬度不同，同一層的寬度就會跟著燈泡數量浮動。所以 `NotesFont` 設成 `FONT_COURIER`。官方頁列出的字型常數只有 `FONT_COURIER`、`FONT_HELV`、`FONT_ROMAN` 三個，其他字型要另外用 `GetNotesFont` 取得（編號從 5 開始）。

### 顏色：SetRGB 給的是「最接近的」色號

`NotesRichTextStyle.NotesColor` 吃的是 Domino 色號（0–240），不是 RGB。想用自己挑的綠色和金色，先交給 `NotesColorObject`：[`SetRGB`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_SETRGB_METHOD_COLOR.html) 的回傳值是「Closest Domino color to the RGB value」。所以畫面上的顏色是調色盤裡最接近的那一格，不一定是你給的 RGB 原值。同一個 `NotesColorObject` 可以重複呼叫，每次拿回傳值就好。

### 換色就要重新 AppendStyle

`AppendStyle` 頁的描述是：

> Text following the style is rendered using that style's attributes until another style is appended.

所以改了 `style.NotesColor` 之後，一定要再 `AppendStyle(style)` 一次，新顏色才會生效。程式裡每畫一格都 append 一次，寫法最直白。想省一點，可以記住上一格的顏色，相同就不 append。

`Randomize` 加 `Rnd` 決定每一格是樹葉還是燈泡：`Rnd < 0.2` 大約兩成的格子掛燈泡，`Int(Rnd * 4)` 從四種顏色挑一個。所以每跑一次，燈泡的位置和顏色都會換。

## 加碼：讓燈真的閃起來

靜態的樹貼出來之後，下一個念頭一定是「能不能閃」。可以，但要繞一點路。

第一個試法是在 agent 裡用迴圈：畫一次、打開、`Sleep`、關掉、重畫，連跑幾次。實測看不出什麼變化。我推測是 agent 執行期間用戶端不會重畫畫面，但官方頁沒有寫，這點是推論。

真正可行的是 [`NotesTimer`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESTIMER_CLASS.html)，也就是 LotusScript 版的 `setInterval`。官方的定義是「Represents a mechanism for triggering an event every fixed number of seconds」，間隔用整數秒指定，而且官方提醒「The interval is not guaranteed」。類別頁也寫明「NotesTimer is intended for use in Notes UI objects and not agents」，所以它要掛在表單事件上，官方範例就是在 `PostOpen` 裡 `New NotesTimer(1, ...)`，再用 `On Event Alarm From` 掛處理函式。

剩下的問題是：開著的文件改 rich text，官方說要關掉重開才看得到（後面「跑之前要知道的幾件事」引的「close and reopen」）。所以換個做法，不在開著的文件裡重畫，而是**先畫好三格畫面，用 hide-when 輪流顯示**。計時器每秒切換一個欄位的值，再呼叫 `RefreshHideFormulas` 重算 hide-when，官方說明它「Recalculates the hide-when formulas on the current document form」。

表單 `XmasTree` 的設計：

| 段落 | 內容 | 段落設定 |
|---|---|---|
| 1 | 欄位 `Phase`（Text，預設 `"1"`） | 永遠隱藏 |
| 2 | 欄位 `Lights1`（Rich Text） | 置中；Hide-when `Phase != "1"` |
| 3 | 欄位 `Lights2`（Rich Text） | 置中；Hide-when `Phase != "2"` |
| 4 | 欄位 `Lights3`（Rich Text） | 置中；Hide-when `Phase != "3"` |

表單的 LotusScript：

```lotusscript
' (Globals) XmasTree → (Declarations)
Dim tick As NotesTimer
Dim ui As NotesUIDocument
Const FRAMES = 3

' (Globals) XmasTree
Sub Blink(Source As NotesTimer)
	Dim doc As NotesDocument
	Dim p As Integer
	Set doc = ui.Document
	p = Cint(doc.GetItemValue("Phase")(0)) + 1
	If p > FRAMES Then p = 1
	Call doc.ReplaceItemValue("Phase", Cstr(p))
	Call ui.RefreshHideFormulas
End Sub

' XmasTree → Postopen
Sub Postopen(Source As Notesuidocument)
	Set ui = Source
	Set tick = New NotesTimer(1, "xmas blink")
	On Event Alarm From tick Call Blink
End Sub

' XmasTree → Queryclose
Sub Queryclose(Source As Notesuidocument, Continue As Variant)
	If Not tick Is Nothing Then tick.Enabled = False
End Sub
```

agent 把主菜那段畫樹的程式抽成 `DrawTree`，主程式畫三格、用 `XmasTree` 表單打開。完整程式如下，`DrawTree` 已經是閃燈版的寫法（原因見下一段）：

```lotusscript
Option Public
Option Declare

' 產生三格畫面（各自隨機的燈泡），交給 XmasTree 表單每秒輪流顯示
' 整棵樹只用一個段落：換行用 AddNewLine(1, False)，置中和 hide-when 交給表單的段落
Const HEIGHT = 9

Sub Initialize
	Dim session As New NotesSession
	Dim ws As New NotesUIWorkspace
	Dim db As NotesDatabase
	Dim doc As NotesDocument
	Dim f As Integer

	Randomize
	Set db = session.CurrentDatabase
	Set doc = db.CreateDocument
	doc.Form = "XmasTree"
	doc.Subject = "Merry Christmas from LotusScript"
	doc.Phase = "1"
	For f = 1 To 3
		Call DrawTree(session, doc.CreateRichTextItem("Lights" & Cstr(f)))
	Next
	Call doc.Save(True, False)
	Call ws.EditDocument(False, doc)
End Sub

Sub DrawTree(session As NotesSession, body As NotesRichTextItem)
	Dim style As NotesRichTextStyle
	Dim c As NotesColorObject
	Dim leaf As Integer, trunk As Integer, star As Integer
	Dim bulbs(3) As Integer
	Dim i As Integer, j As Integer

	Set c = session.CreateColorObject
	leaf = c.SetRGB(0, 128, 0)
	trunk = c.SetRGB(128, 64, 0)
	star = c.SetRGB(255, 200, 0)
	bulbs(0) = c.SetRGB(255, 0, 0)
	bulbs(1) = c.SetRGB(255, 200, 0)
	bulbs(2) = c.SetRGB(0, 128, 255)
	bulbs(3) = c.SetRGB(255, 0, 255)

	Set style = session.CreateRichTextStyle
	style.NotesFont = FONT_COURIER
	style.FontSize = 16
	style.Bold = True

	style.NotesColor = star
	Call body.AppendStyle(style)
	Call body.AppendText("*")
	Call body.AddNewLine(1, False)

	For i = 1 To HEIGHT
		For j = 1 To 2 * i - 1
			If Rnd < 0.2 Then
				style.NotesColor = bulbs(Int(Rnd * 4))
				Call body.AppendStyle(style)
				Call body.AppendText("o")
			Else
				style.NotesColor = leaf
				Call body.AppendStyle(style)
				Call body.AppendText("^")
			End If
		Next
		Call body.AddNewLine(1, False)
	Next

	style.NotesColor = trunk
	Call body.AppendStyle(style)
	For i = 1 To 2
		Call body.AppendText("###")
		Call body.AddNewLine(1, False)
	Next

	style.NotesColor = bulbs(0)
	style.FontSize = 12
	Call body.AppendStyle(style)
	Call body.AppendText("Merry Christmas")
End Sub
```

跟主菜比，`DrawTree` 改了兩個地方，這是實測踩到的坑。第一次測試（當時只做兩格）直接沿用主菜的畫法，兩棵樹同時出現在畫面上，計時器一跑只會整片上下跳一行。原因（我的推論）：hide-when 設在表單「放欄位的那個段落」，但 rich text 內容自己的段落不受它管。主菜的寫法一開頭就 `AppendParagraphStyle`，每一層又用 `AddNewLine(1)` 開新段落，整棵樹是十幾個獨立段落，被藏起來的只有開頭那一行。

所以閃燈版的 `DrawTree`：

- 拿掉 `AppendParagraphStyle`，置中改由表單段落負責。
- 所有換行改成 `AddNewLine(1, False)`。[`AddNewLine`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ADDNEWLINE_METHOD.html) 的 `forceParagraph` 設成 False 時，官方說「the new line is added, but does not force a new paragragh」（原文拼錯，照引），整棵樹就只有一個段落。

改完之後，畫面上只剩一棵樹，燈泡每秒換一次位置和顏色。在 Notes 12.0.2 錄下來的樣子：

<video src="/domino-news/post-images/xmas-tree-blink.mp4" autoplay loop muted playsinline controls style="width:100%;max-width:640px"></video>

在讀取模式改 `uidoc.Document` 的 `Phase`，hide-when 讀得到新值，這是這次實測的結果，官方頁沒有明寫。另外 `RefreshHideFormulas` 頁提醒它「is an expensive operation」，每秒呼叫一次在小表單上沒感覺，表單複雜的話要留意。

## 跑之前要知道的幾件事

- **先存檔再打開。** `AppendText`、`AppendStyle` 這些方法的頁面都寫了，在已經用編輯模式開著的文件上改 rich text，畫面不會立刻更新，「You must close and reopen the document to see changes」。所以這支 agent 是後端新增文件、`Save` 之後，才用 [`EditDocument`](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_EDITDOCUMENT_METHOD.html) 的第一個參數 `False` 以讀取模式打開。
- **在 mail file 跑會進 Drafts。** `Form` 設成 `Memo`、沒有寄出，所以會躺在草稿匣。測完記得刪。
- **想寄給同事。** 在 `doc.Save` 那行之前加兩行：`doc.SendTo = "同事的名字"` 和 `Call doc.Send(False)`，就是一張 Notes 聖誕卡。

## 同類別在其他語言

| LotusScript | Java | SSJS |
|---|---|---|
| `NotesRichTextStyle` | `RichTextStyle` | `NotesRichTextStyle` |
| `NotesRichTextParagraphStyle` | `RichTextParagraphStyle` | `NotesRichTextParagraphStyle` |
| `NotesColorObject` | `ColorObject` | `NotesColorObject` |

Java 版的寫法可以參考 [Java 的 RichTextStyle 那篇](/domino-news/posts/java-richtext-style/)，SSJS 版看 [SSJS 的 RichTextStyle 那篇](/domino-news/posts/ssjs-richtext-style/)。要注意 `NotesUIWorkspace` 是用戶端 UI 類別，Java 和 SSJS 的後端程式沒有對應的「存完直接打開」，要換成在畫面上開那份文件。

聖誕快樂。
