---
title: "更新 HCL Domino REST API 至最新版本"
description: "本文提供如何將 HCL Domino REST API 更新至最新版本的詳細步驟，涵蓋 Docker、Linux、Mac 和 Windows 平台的操作指南。"
pubDate: "2026-12-04T19:27:59+08:00"
lang: "zh-TW"
slug: "domino-rest-api-update"
tags:
  - "Tutorial"
  - "Domino REST API"
  - "Admin"
sources:
  - title: "Update Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/howto/production/versionupdate.html"
  - title: "Domino REST API v1.1.8 - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/whatsnew/v1.1.8.html"
  - title: "Download Domino REST API - HCL Domino REST API Documentation"
    url: "https://opensource.hcltechsw.com/Domino-rest-api/tutorial/installconfig/install/downloaddrapi.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - zh body must have >= 2 inline links, got 1.
  - en body must have >= 2 inline links, got 1.
attempt: 1
slug: domino-rest-api-update
-->

## 更新 HCL Domino REST API 至最新版本

為了充分利用 HCL Domino REST API 的新功能和改進，建議將其更新至最新版本。以下提供在不同平台上更新的詳細步驟。

### Docker

1. **移除現有的 Docker 容器**：
   ```bash
   docker rm -f [容器名稱]
   ```

2. **下載最新版本的 Docker 映像檔**：
   - 若從 My HCLSoftware 入口網站下載，請先解壓縮 `.tar.gz` 文件，然後載入映像檔：
     ```bash
     docker load -i [映像檔名稱].tar
     ```
   - 若從 HCL Container Repository (Harbor) 下載，請記下最新的 Docker 映像版本。

3. **更新 `.env` 文件中的 `CONTAINER_IMAGE` 變數**：
   - 將其設置為最新的 Docker 映像名稱。

4. **啟動新的 Docker 容器**：
   在存放 `server.id` 和 `docker-compose.yml` 文件的目錄中執行：
   ```bash
   docker-compose up
   ```

   > **注意**：若提示需要訪問 HCL Container Repository，請使用 `docker login hclcr.io` 命令並輸入相應的憑證。

### Linux

1. **下載最新版本的安裝程序**。

2. **執行以下命令進行更新**：
   ```bash
   sudo java -jar restapiInstall.jar \
     -d="/local/notesdata" \
     -i="/local/notesdata/notes.ini" \
     -r="/opt/hcl/restapi" \
     -p="/opt/hcl/domino/notes/latest/linux" \
     -u \
     -a
   ```

   > **注意**：從版本 1.0.7 開始，安裝程序的文件名包含 Domino 版本，例如 `restapiInstall-r12.jar`。從版本 1.1.5 開始，提供三個安裝程序文件，分別對應 Domino 14.5、14 和 12。

### Mac

1. **下載最新版本的安裝程序**。

2. **執行以下命令進行更新**：
   ```bash
   java -jar restapiInstall.jar \
     -d="/Users/[您的用戶名]/Library/Application Support/HCL Notes Data" \
     -i="/Users/[您的用戶名]/Library/Preferences/Notes Preferences" \
     -r="/Users/[您的用戶名]/Applications/restapi" \
     -p="/Applications/HCL Notes.app" \
     -u \
     -a
   ```

   > **注意**：從版本 1.0.7 開始，安裝程序的文件名包含 Domino 版本，例如 `restapiInstall-r12.jar`。從版本 1.1.5 開始，提供三個安裝程序文件，分別對應 Domino 14.5、14 和 12。

### Windows

1. **下載最新版本的安裝程序**。

2. **以管理員身份執行以下命令進行更新**：
   - **對於 Domino 伺服器**：
     ```bash
     java -jar restapiInstall.jar ^
       -d="C:\Program Files\HCL\Domino\Data" ^
       -i="C:\Program Files\HCL\Domino\notes.ini" ^
       -p="C:\Program Files\HCL\Domino" ^
       -r="C:\Program Files\HCL\Domino\restapi" ^
       -u ^
       -a
     ```
   - **對於 Notes 客戶端**：
     ```bash
     java -jar restapiInstall.jar ^
       -d="C:\Program Files\HCL\Notes\Data" ^
       -i="C:\Program Files\HCL\Notes\notes.ini" ^
       -r="C:\Program Files\HCL\Notes\restapi" ^
       -p="C:\Program Files\HCL\Notes" ^
       -u ^
       -a
     ```

   > **注意**：從版本 1.0.7 開始，安裝程序的文件名包含 Domino 版本，例如 `restapiInstall-r12.jar`。從版本 1.1.5 開始，提供三個安裝程序文件，分別對應 Domino 14.5、14 和 12。

   > **提示**：對於 Windows Notes 客戶端，安裝程序會在 Domino REST API 安裝目錄中創建一個 `runrestapi.cmd` 腳本。執行該腳本以啟動 Domino REST API。

## 重要更新資訊

在更新至最新版本之前，請注意以下事項：

- **CORS 配置**：
  - 若您從 v1.1.2 或更早版本升級，請參閱關於使用正則表達式配置 CORS 的重要資訊。

- **已知問題**：
  - 在 v1.1.8 版本中，Admin UI 中的某些範圍連接到模式時，可能會顯示紅點而非綠點，錯誤地指示範圍與模式的連接未正常運作。這僅是視覺問題，實際 API 和連接的範圍與模式仍正常運作。詳情請參閱技術說明。

透過遵循上述步驟，您可以成功地將 HCL Domino REST API 更新至最新版本，並充分利用其新功能和改進。更多詳細資訊，請參閱 [官方文檔](https://opensource.hcltechsw.com/Domino-rest-api/howto/production/versionupdate.html)。
