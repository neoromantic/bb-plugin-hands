Ask an agent to do something that only exists in a window: fill in a form in a desktop app, check a dialog, click through a page in Chrome. It reads the window, acts, and checks the result while you keep working.

## What you get

- 24 `cua_*` tools for desktop apps, Chrome, Edge and Electron pages, and the clipboard. Screenshots come back as images the model can see.
- The `hands` skill, which teaches agents to read a window before acting and verify afterwards.
- Routing for each provider. Codex can keep its own computer use while Claude Code, Pi and others use Hands, or every agent can use Hands.
- A setup checklist for each machine, with guided install, updates and macOS permissions.
- The `bb hands` command for status, routing and direct tool calls.

Tools run on the machine that owns the thread, including remote BB machines.

## Requirements

- BB 0.40 or later.
- [Cua Driver](https://cua.ai/docs/how-to-guides/driver/install) 0.86 or later on each machine: a separate, free, open-source program from Cua AI, Inc. Hands runs its official installer only after you confirm.
- On macOS, the Accessibility and Screen Recording permissions. Hands has been used on macOS; on Windows and Linux only automated tests cover it.

## Data and access

Hands sends no telemetry. Screenshots, window text and clipboard text that tools return go to the agent's model provider. Cua Driver sends its own usage events unless you run `cua-driver telemetry disable`. Agents act with your access to the machine.

Hands is not affiliated with Cua AI, Inc. It continues [bb-plugin-cua-driver](https://github.com/juanbermudez/bb-plugin-cua-driver) by Juan Bermudez. If you have that plugin (Computer Use), [remove it before installing Hands](https://github.com/neoromantic/bb-plugin-hands#move-from-computer-use-cua-driver).

[Setup and settings](https://github.com/neoromantic/bb-plugin-hands#readme)
