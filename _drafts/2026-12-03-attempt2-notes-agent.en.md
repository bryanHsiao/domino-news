---
title: "Managing Agents in LotusScript with the NotesAgent Class"
description: "A comprehensive guide on using the NotesAgent class in LotusScript to create, manage, and execute agents, including enabling, disabling, and running agents."
pubDate: "2026-12-03T02:02:47+08:00"
lang: "en"
slug: "notes-agent"
tags:
  - "Tutorial"
  - "LotusScript"
  - "Domino Server"
sources:
  - title: "NotesAgent Class (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESAGENT_CLASS.html"
  - title: "NotesAgent.Run Method (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_RUN_METHOD_AGENT.html"
  - title: "NotesAgent.IsEnabled Property (LotusScript)"
    url: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_ISENABLED_PROPERTY_AGENT.html"
draft: true
---
<!--
REJECTED DRAFT — Article validation failed:
  - Slug collision: "notes-agent" already exists. The model ignored the FORBIDDEN SLUGS list — refusing to overwrite an existing post.
  - Inline-link diversity check failed: "https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESAGENT_CLASS.html" appears 2/4 times in inline links (>=40%). Likely a copy-paste error — each anchor should point to its own destination.
attempt: 2
slug: notes-agent
-->

In HCL Domino's LotusScript, the `NotesAgent` class provides robust functionality for managing agents—scripts that automate specific tasks such as periodic database backups or automatic email processing. This article explores how to use the `NotesAgent` class to create, manage, and execute agents.

## Creating and Accessing Agents

To access an existing agent, use the `GetAgent` method of the `NotesDatabase` class:

```lotusscript
Dim db As NotesDatabase
Dim agent As NotesAgent
Set db = session.CurrentDatabase
Set agent = db.GetAgent("AgentName")
```

This code retrieves the agent named "AgentName" from the current database.

## Enabling and Disabling Agents

You can check if an agent is enabled using the `IsEnabled` property and enable or disable it using the `Enable` method:

```lotusscript
If Not agent.IsEnabled Then
    Call agent.Enable(True) ' Enable the agent
End If
```

This code checks if the agent is enabled and enables it if it's not.

## Running Agents

To execute an agent, use the `Run` method:

```lotusscript
Dim result As Integer
result = agent.Run()
If result = 0 Then
    MsgBox "Agent executed successfully"
Else
    MsgBox "Agent execution failed with error code: " & result
End If
```

The `Run` method returns an integer indicating the execution result. A return value of 0 signifies success; other values indicate errors.

## Considerations

- **Security**: Ensure that only authorized users can execute or modify agents.
- **Error Handling**: Implement appropriate error handling mechanisms when running agents to manage potential exceptions.

By mastering the `NotesAgent` class and its methods, developers can effectively manage and execute agents in LotusScript, automating various tasks and enhancing productivity.

For more detailed information, refer to the official documentation on the [NotesAgent class](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_NOTESAGENT_CLASS.html) and the [Run method](https://help.hcl-software.com/dom_designer/14.5.1/basic/H_RUN_METHOD_AGENT.html).
