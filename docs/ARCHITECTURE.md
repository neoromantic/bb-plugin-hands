# Architecture

Hands has three parts: server code in the BB server, a settings page, and a host
entry that BB runs on the machine being driven. Only the host entry talks to Cua
Driver.

## Components

```mermaid
flowchart LR
  subgraph bbServer["bb server (any machine)"]
    S[server.ts<br/>settings · policy · tools · rpc · cli]
    UI[app.tsx<br/>settings section]
    UI -- rpc --> S
  end
  subgraph daemon["bb host daemon (thread's machine)"]
    H[host.ts<br/>binary lookup · status probe · MCP session]
    M[cua-driver mcp<br/>stdio JSON-RPC]
    H -- spawn + stdio --> M
  end
  subgraph cua["Cua Driver runtime"]
    D{{macOS: CuaDriver.app daemon<br/>Windows/Linux: in-process}}
    OS[(Desktop apps · Chromium windows · clipboard)]
    M --> D --> OS
  end
  P[Provider bridge<br/>Claude Code · Codex · Pi] -- tool call --> S
  S -- "host RPC: callTool {hostId}" --> H
  H -- "connectionChanged signal" --> S
```

## A tool call, end to end

```mermaid
sequenceDiagram
  participant A as Agent (provider)
  participant B as bb server
  participant S as plugin server.ts
  participant H as plugin host.ts (target machine)
  participant C as cua-driver mcp
  A->>B: cua_click {pid, element_token}
  B->>S: execute(args, {threadId, signal})
  S->>B: threads.get → environments.get
  B-->>S: hostId
  S->>H: callTool {name: click, arguments, session: bb-thr_x-…} (hostId)
  alt no MCP session yet
    H->>C: spawn `cua-driver mcp --legacy-mcp`, initialize, tools/list
    H-->>S: signal connectionChanged {connected: true}
  end
  H->>C: tools/call click {..., session}
  C-->>H: content[text, image], structuredContent
  H-->>S: {content, isError}
  S-->>B: PluginAgentToolResult
  B-->>A: text + image blocks
```

## Session configuration

```mermaid
flowchart TD
  T[thread.start / turn.submit] --> C[bb.agents.configure ctx]
  C --> O{override for provider?}
  O -- yes --> D[decision = override]
  O -- no --> M{mode}
  M -- off --> OFF[tools: none]
  M -- cua-everywhere --> CUA[tools: enabled groups<br/>skill: hands<br/>instructions: readiness line]
  M -- prefer-native --> N{provider has native computer use?}
  N -- yes (codex) --> OFF
  N -- no --> CUA
  D --> CUA
  D --> OFF
```

## Process model per OS

| OS                   | What `cua-driver mcp --legacy-mcp` does                                               | Who owns permissions                              | bb daemon requirement                                           |
| -------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------- |
| macOS                | proxies to the LaunchServices-launched `CuaDriver.app` daemon over a 0600 Unix socket | `CuaDriver.app` (Accessibility, Screen Recording) | none beyond a logged-in user                                    |
| Windows              | owns the runtime in-process                                                           | the interactive session the daemon runs in        | daemon must run in an interactive session (not Session 0 / SSH) |
| Linux (X11/XWayland) | owns the runtime in-process                                                           | AT-SPI + X server                                 | daemon inside the graphical session                             |

## Lifecycle rules the plugin relies on

- Plugin tools and skills are static registrations; `configure()` only selects
  them per resolution. Changes land on the next provider session start.
- Host workers are lazy and evicted after 5 idle minutes unless retained; the
  plugin retains the worker only while an MCP session is open and releases it
  on the 10-minute idle disconnect, so an idle machine runs no extra process.
- Every thread on a machine shares one MCP connection. `--legacy-mcp` is Cua
  Driver's name for its full tool registry; its default compact server keeps
  the selected app and browser per connection, so threads would steer each
  other.
- Cua Driver 0.86 refuses a second call on a connection that is still busy, so
  `McpStdioClient` queues tool calls. The next one goes out when the driver has
  answered the last, even if the agent aborted that one. A long call in one
  thread therefore delays the others on the same machine.
- Each active thread run has its own Cua session label,
  `<prefix>-<threadId>-<suffix>`. The plugin ends the session when the thread
  goes idle, fails, or is archived or deleted, and starts a new label when work
  resumes. A `session` argument from an agent is dropped.
- When Cua Driver answers `session_ended`, the call is retried once with a
  fresh label. Only a refusal code counts: a failure inside a tool or script
  that already ran has none, whatever its text says, and is never repeated.
- `bb hands call` outside a thread has its own session too. Ending the
  connection's unnamed one would break `list_sessions` for every thread.
- A dropped connection ends every session it carried, so the server forgets that
  machine's labels.
- On macOS, grants belong to the Cua Driver service, which refuses `mcp --grant`
  while it runs. For signed-in browser profiles the host restarts the service with the
  grant added, which drops the shared connection. It never removes a grant,
  because another client may have started the service that way. The restart goes
  through LaunchServices so that `CuaDriver.app` keeps its macOS permissions.
  On Windows and Linux there is no service to restart, and the host adds no
  grant.
- An update disconnects and stops the running driver before the installer
  replaces its binary.
- Reload replaces the server registration set atomically; the host worker
  moves to the new generation on its next call.

## Tools and schemas

`src/catalog.ts` picks the Cua Driver tools that get their own `cua_<name>`
tool. Their input schemas come from `src/upstream-schemas.generated.ts`, a
snapshot of `tools/list`. Arguments are forwarded untouched, so Cua Driver
validates its own API. A machine whose driver version differs from the snapshot
advertises its own `tools/list` once it has been read.

BB rejects a per-session schema that is over 128 KiB or has a recursive
reference, and one rejected schema drops every tool selected for that session.
Such a schema falls back to the bundled one.

Text and images in a result stay as they are. `structuredContent` is appended as
JSON text of at most 200,000 characters.

Tool names are unique across BB plugins, and the plugin that loads first keeps a
name. If another plugin already registered one of these names, `configure()`
selects a tool Hands does not own, and BB leaves out everything Hands
contributes to that session.

## Finding Cua Driver

The host entry looks in this order and caches the answer for a minute:

1. `CUA_DRIVER_PATH`
2. every `PATH` entry
3. `~/.local/bin/cua-driver` on macOS and Linux, or
   `%LOCALAPPDATA%\Programs\Cua\cua-driver\bin\cua-driver.exe` on Windows

Before each action the server checks a readiness status at most 30 seconds old.
If the driver or a required macOS permission is missing, the tool returns the
setup step and a link to the settings page instead of acting. A
`permissions_pending` refusal from Cua Driver gets the same guidance.

Each check also asks for updates. Cua Driver caches that answer on disk for an
hour, so frequent checks stay cheap.

## Stored data

| Where          | Key                                                                                                      | Value                                                         |
| -------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| BB settings    | `mode`, `browserTools`, `clipboardTools`, `passthroughTools`, `signedInBrowserProfiles`, `sessionPrefix` | see the README                                                |
| Plugin storage | `policy-overrides`                                                                                       | provider id to `cua`, `native` or `off`; `inherit` is removed |
| Plugin storage | `driver-status:<hostId>`                                                                                 | the last readiness check of that machine                      |

Provider ids are dynamic because plugins add providers, so overrides live in
plugin storage instead of declared settings.
