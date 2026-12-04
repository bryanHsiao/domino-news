---
title: "Guide to Processing XML Data with NotesXMLProcessor"
description: "An in-depth look at using the NotesXMLProcessor class in LotusScript to handle XML data, including parsing, transforming, and importing operations."
pubDate: "2026-12-04T19:28:15+08:00"
lang: "en"
slug: "notes-xml-processor"
tags:
  - "Tutorial"
  - "LotusScript"
  - "Domino Server"
sources:
  - title: "Process (NotesXMLProcessor - LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/11.0.1/basic/H_PROCESS_METHOD_XMLPROCESSOR.html"
  - title: "Using XML with LotusScript"
    url: "https://help.hcl-software.com/dom_designer/12.0.0/basic/H_USING_XML_WITH_LOTUSSCRIPT_METHODS_XML.html"
  - title: "NotesDXLExporter (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESDXLEXPORTER_CLASS.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Slug collision: "notes-xml-processor" already exists. The model ignored the FORBIDDEN SLUGS list — refusing to overwrite an existing post.
  - Inline-link diversity check failed: "https://help.hcl-software.com/dom_designer/11.0.1/basic/H_PROCESS_METHOD_XMLPROCESSOR.html" appears 2/4 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: notes-xml-processor
-->

## Introduction

In HCL Domino development, handling XML data is a common requirement. LotusScript provides the `NotesXMLProcessor` class as a foundation for processing XML, supporting various operations such as parsing, transforming, and importing. This article explores how to effectively use `NotesXMLProcessor` and its related classes to manage XML data.

## Overview of NotesXMLProcessor Class

`NotesXMLProcessor` serves as the base class for all XML processing classes, offering common properties and methods. Key properties include:

- **ExitOnFirstFatalError**: A Boolean value; if set to `True`, processing terminates upon encountering a fatal error.
- **Log**: A read-only string containing errors generated during processing.
- **LogComment**: A writable string added as a comment at the beginning of the log.

Primary methods include:

- **SetInput**: Specifies the input for the XML process.
- **SetOutput**: Specifies the output for the XML process.
- **Process**: Initiates the XML data conversion.

## Exporting Domino Data to DXL Using NotesDXLExporter

`NotesDXLExporter`, inheriting from `NotesXMLProcessor`, is used to convert Domino data into DXL (Domino XML) format. Here's an example:

```lotusscript
Dim session As New NotesSession
Dim db As NotesDatabase
Dim doc As NotesDocument
Dim exporter As NotesDXLExporter
Dim stream As NotesStream

Set db = session.CurrentDatabase
Set doc = db.GetDocumentByUNID("DocumentUNID")
Set exporter = session.CreateDXLExporter
Set stream = session.CreateStream

Call stream.Open("C:\exported_doc.dxl")
Call exporter.SetInput(doc)
Call exporter.SetOutput(stream)
Call exporter.Process

stream.Close
```

In this example, we create a `NotesDXLExporter` instance and export a specific document to DXL format, saving it to the specified path.

## Importing DXL into Domino Using NotesDXLImporter

`NotesDXLImporter`, also inheriting from `NotesXMLProcessor`, is used to import DXL data into Domino. Here's an example:

```lotusscript
Dim session As New NotesSession
Dim db As NotesDatabase
Dim importer As NotesDXLImporter
Dim stream As NotesStream

Set db = session.CurrentDatabase
Set importer = session.CreateDXLImporter
Set stream = session.CreateStream

Call stream.Open("C:\imported_doc.dxl")
Call importer.SetInput(stream)
Call importer.SetOutput(db)
Call importer.Process

stream.Close
```

In this example, we create a `NotesDXLImporter` instance to import a specified DXL file into the current database.

## Parsing XML Using NotesDOMParser

`NotesDOMParser` is used to parse XML into a DOM tree. Here's an example:

```lotusscript
Dim session As New NotesSession
Dim parser As NotesDOMParser
Dim stream As NotesStream

Set parser = session.CreateDOMParser
Set stream = session.CreateStream

Call stream.Open("C:\sample.xml")
Call parser.SetInput(stream)
Call parser.Process

Dim doc As NotesDOMDocumentNode
Set doc = parser.Document

' Process the DOM tree here

stream.Close
```

In this example, we use `NotesDOMParser` to parse an XML file and obtain the DOM tree for further processing.

## Conclusion

`NotesXMLProcessor` and its derived classes provide robust functionalities, enabling developers to effectively handle XML data within LotusScript. By understanding and applying these classes, you can perform various operations, from exporting and importing Domino data to parsing XML, to meet diverse business requirements.

For more detailed information, refer to the [Process Method (NotesXMLProcessor - LotusScript)](https://help.hcl-software.com/dom_designer/11.0.1/basic/H_PROCESS_METHOD_XMLPROCESSOR.html) and [Using XML with LotusScript](https://help.hcl-software.com/dom_designer/12.0.0/basic/H_USING_XML_WITH_LOTUSSCRIPT_METHODS_XML.html).
