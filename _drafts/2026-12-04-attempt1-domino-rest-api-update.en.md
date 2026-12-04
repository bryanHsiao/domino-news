---
title: "Updating HCL Domino REST API to the Latest Version"
description: "This article provides detailed steps to update the HCL Domino REST API to the latest version, covering procedures for Docker, Linux, Mac, and Windows platforms."
pubDate: "2026-12-04T19:27:59+08:00"
lang: "en"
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

## Updating HCL Domino REST API to the Latest Version

To leverage the new features and improvements of the HCL Domino REST API, it's recommended to update to the latest release. Below are detailed steps for updating on various platforms.

### Docker

1. **Remove the existing Docker container**:
   ```bash
   docker rm -f [container_name]
   ```

2. **Download the latest Docker image**:
   - If downloading from the My HCLSoftware portal, first extract the `.tar.gz` file and then load the image:
     ```bash
     docker load -i [image_name].tar
     ```
   - If downloading from the HCL Container Repository (Harbor), note the latest Docker image version.

3. **Update the `CONTAINER_IMAGE` variable in your `.env` file**:
   - Set it to the latest Docker image name.

4. **Start the new Docker container**:
   In the directory containing your `server.id` and `docker-compose.yml` files, run:
   ```bash
   docker-compose up
   ```

   > **Note**: If prompted for access to the HCL Container Repository, use the `docker login hclcr.io` command with your credentials.

### Linux

1. **Download the latest installer**.

2. **Run the following command to update**:
   ```bash
   sudo java -jar restapiInstall.jar \
     -d="/local/notesdata" \
     -i="/local/notesdata/notes.ini" \
     -r="/opt/hcl/restapi" \
     -p="/opt/hcl/domino/notes/latest/linux" \
     -u \
     -a
   ```

   > **Note**: Starting from version 1.0.7, the installer filename includes the Domino version, e.g., `restapiInstall-r12.jar`. From version 1.1.5, three installer files are provided for Domino 14.5, 14, and 12.

### Mac

1. **Download the latest installer**.

2. **Run the following command to update**:
   ```bash
   java -jar restapiInstall.jar \
     -d="/Users/[your_username]/Library/Application Support/HCL Notes Data" \
     -i="/Users/[your_username]/Library/Preferences/Notes Preferences" \
     -r="/Users/[your_username]/Applications/restapi" \
     -p="/Applications/HCL Notes.app" \
     -u \
     -a
   ```

   > **Note**: Starting from version 1.0.7, the installer filename includes the Domino version, e.g., `restapiInstall-r12.jar`. From version 1.1.5, three installer files are provided for Domino 14.5, 14, and 12.

### Windows

1. **Download the latest installer**.

2. **Run the following command as an administrator to update**:
   - **For Domino Server**:
     ```bash
     java -jar restapiInstall.jar ^
       -d="C:\Program Files\HCL\Domino\Data" ^
       -i="C:\Program Files\HCL\Domino\notes.ini" ^
       -p="C:\Program Files\HCL\Domino" ^
       -r="C:\Program Files\HCL\Domino\restapi" ^
       -u ^
       -a
     ```
   - **For Notes Client**:
     ```bash
     java -jar restapiInstall.jar ^
       -d="C:\Program Files\HCL\Notes\Data" ^
       -i="C:\Program Files\HCL\Notes\notes.ini" ^
       -r="C:\Program Files\HCL\Notes\restapi" ^
       -p="C:\Program Files\HCL\Notes" ^
       -u ^
       -a
     ```

   > **Note**: Starting from version 1.0.7, the installer filename includes the Domino version, e.g., `restapiInstall-r12.jar`. From version 1.1.5, three installer files are provided for Domino 14.5, 14, and 12.

   > **Tip**: For Windows Notes Client, the installer creates a `runrestapi.cmd` script in the Domino REST API installation directory. Run this script to launch the Domino REST API.

## Important Update Information

Before updating to the latest version, please note the following:

- **CORS Configuration**:
  - If upgrading from v1.1.2 or earlier, refer to important information regarding CORS using Regex.

- **Known Issues**:
  - In version v1.1.8, the Admin UI may display a red dot instead of a green dot on schema tiles, incorrectly indicating that the scope-to-schema connection is not functioning correctly. This is a visual-only issue; the underlying APIs and connections continue to function correctly. For more details and the recommended workaround, refer to the technical note.

By following the steps above, you can successfully update the HCL Domino REST API to the latest version and take advantage of its new features and improvements. For more detailed information, refer to the [official documentation](https://opensource.hcltechsw.com/Domino-rest-api/howto/production/versionupdate.html).
