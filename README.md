# Hands

Lets agents operate desktop apps and browser windows on your machines, in the background. Needs [Cua Driver](https://cua.ai/docs).

Hands is a plugin for [BB](https://getbb.app). Agents in BB threads get `cua_*` tools that read a window, click, type, use menus and drive browser pages on the machine that runs the thread. By default input goes to a window in the background, without moving your cursor or focus. You choose which agents get them: providers with their own computer use, such as Codex, can keep it.

Hands is an independent community plugin, not affiliated with or endorsed by Cua AI, Inc. or the BB team. It continues Juan Bermudez's [bb-plugin-cua-driver](https://github.com/juanbermudez/bb-plugin-cua-driver).

<img src="assets/hands.png" width="600" alt="A BB thread. Asked to work out 12 × 12 in Calculator without taking over the screen, the agent loads the hands skill, makes four cua_ tool calls, replies that Calculator, run in the background, shows 12 × 12 = 144, and shows a picture of the Calculator window.">

## Install

Requires BB 0.40 or later, and Cua Driver 0.86 or later on every machine agents should operate. Coming from the Computer Use plugin (`cua-driver`)? [Remove it first](#move-from-computer-use-cua-driver).

```sh
bb plugin install hands
```

Until the Community catalogue lists Hands, or to follow the Git releases directly:

```sh
bb plugin install "git:https://github.com/neoromantic/bb-plugin-hands.git@>=0.5.0"
```

### Set up Cua Driver

Hands never installs Cua Driver silently. Open **Settings → Installed plugins → Hands**, expand your machine, select **Check setup** and then **Install Cua Driver…**, or run `bb hands install --yes`. Both download Cua's official install script and run it as your user after you confirm. On macOS, then select **Grant macOS permissions** (or run `bb hands grant`) and approve Accessibility and Screen Recording.

<img src="assets/setup.png" width="600" alt="The Hands settings page with one machine, Studio Mac, marked Ready. Machine connection, Cua Driver v0.86.0, Driver service, Accessibility and Screen Recording are ticked; Direct screen capture says Automatic.">

To do it yourself:

```sh
# macOS and Linux
/bin/bash -c "$(curl -fsSL https://cua.ai/driver/install.sh)"
cua-driver doctor
cua-driver permissions grant   # macOS only
```

```powershell
# Windows
irm https://cua.ai/driver/install.ps1 | iex
cua-driver autostart kick
```

Cua's installer also connects Claude Code, Codex and Cursor on that machine to Cua Driver directly. Tools added that way do not follow Hands' routing. Set `CUA_DRIVER_NO_CONNECT=1` when you run the installer yourself to skip it.

Cua Driver [supports](https://cua.ai/docs/how-to-guides/driver/install) macOS 14+, Windows 10/11 and 64-bit Linux with X11 or XWayland. Hands has been used on macOS; on Windows and Linux only its automated tests cover it.

## Try it

Start a new thread and ask for something that lives in a window:

> Open Calculator, work out 6 × 7 and tell me what it shows.

New tools and settings reach a thread when its next provider session starts, never in the middle of one. Check a machine with `bb hands status`.

## What agents get

- **24 tools.** 16 for desktop apps (`cua_get_window_state`, `cua_click`, `cua_type_text`, `cua_invoke_menu`, `cua_run_steps` and others), 3 for Chrome, Edge and Electron pages, 2 for the clipboard, plus `cua_call`, `cua_describe` and `cua_status`. The names are Cua Driver's own with a `cua_` prefix. `cua_call` reaches every other Cua Driver tool.
- **Screenshots** as images the model can see, next to the window's accessibility tree.
- **The `hands` skill**, which teaches agents to read a window before acting, verify afterwards and prefer background input.
- **The right machine.** Calls run on the machine that owns the thread's environment, including remote BB machines.
- **Clear setup errors.** If Cua Driver or a macOS permission is missing, the tool stops before acting and links to the Hands settings.

## Choose who uses it

| Mode                      | Codex                      | Claude Code, Pi and others |
| ------------------------- | -------------------------- | -------------------------- |
| `prefer-native` (default) | Keeps its own computer use | Cua Driver tools           |
| `cua-everywhere`          | Cua Driver tools           | Cua Driver tools           |
| `off`                     | No Cua Driver tools        | No Cua Driver tools        |

An override for one provider (`cua`, `native`, `off` or `inherit`) beats the mode. `native` means Hands steps aside; it does not switch on the provider's own computer use.

```sh
bb hands mode cua-everywhere
bb hands policy codex native    # Codex keeps its own computer use
bb hands policy                 # show the decision for every provider
```

## Settings

Everything is in **Settings → Installed plugins → Hands**. Use `bb plugin config hands set <key> <value>` for the same settings from a terminal.

| Setting                    | Key                       | Default         | Effect                                                             |
| -------------------------- | ------------------------- | --------------- | ------------------------------------------------------------------ |
| Routing mode               | `mode`                    | `prefer-native` | See above.                                                         |
| Browser tools              | `browserTools`            | `true`          | `cua_get_browser_state`, `cua_browser_prepare`, `cua_browser_cdp`. |
| Clipboard tools            | `clipboardTools`          | `true`          | `cua_clipboard_read`, `cua_clipboard_write`.                       |
| Passthrough tools          | `passthroughTools`        | `true`          | `cua_call` and `cua_describe`.                                     |
| Signed-in browser profiles | `signedInBrowserProfiles` | `false`         | macOS only. Lets agents attach to your own Chrome or Edge window.  |
| Session label prefix       | `sessionPrefix`           | `bb`            | Start of the label shown beside the agent cursor.                  |

**Signed-in browser profiles** gives agents the sites you are signed in to. Hands restarts the Cua Driver service with `--grant existing-profile` for it. This works on macOS only; on Windows and Linux the setting has no effect. Turning the setting off blocks new attachments at once, but the running service keeps the grant until you run `cua-driver stop`.

## Commands

```text
bb hands status [--host <id>] [--json]
bb hands mode <prefer-native|cua-everywhere|off>
bb hands policy [<providerId> <cua|native|off|inherit>] [--json]
bb hands tools [--host <id>]
bb hands call <tool> [<json-args>] [--host <id>]
bb hands install --yes [--host <id>]
bb hands update --yes [--host <id>]
bb hands grant [--host <id>]
```

`bb hands update --yes` stops Cua Driver, runs Cua's installer and starts the new version. The settings page offers the same when an update exists.

## Move from Computer Use (cua-driver)

Hands is the same plugin under a new name and id. BB treats it as a separate plugin, so settings do not move by themselves.

1. Note your settings: `bb plugin config cua-driver` and `bb cua policy`.
2. Remove the old plugin: `bb plugin remove cua-driver`. This deletes its settings. Cua Driver and its macOS permissions stay.
3. [Install Hands](#install).
4. Set what you had. The keys and values are the same, for example `bb plugin config hands set mode cua-everywhere`. Provider overrides are set with `bb hands policy <providerId> <value>`.

`bb cua …` is now `bb hands …`, and the `cua-computer-use` skill is now `hands`. Tool names have not changed.

Do not keep both. Their tools have the same names, and BB gives a name to the plugin that loads first, which is `cua-driver`. Agents then keep the old plugin's tools and get nothing from Hands, although its commands and settings page still open. `bb plugin list` shows the conflict. If you installed Hands before removing `cua-driver`, run `bb plugin reload hands` after removing it.

## Data and safety

- **Hands sends nothing to its authors or to any analytics service.** Its settings and the last status of each machine stay on your BB server.
- **What tools return goes to the agent.** Screenshots, window text, page content and clipboard text become part of the BB thread and go to that agent's model provider.
- **Cua Driver sends its own usage events**, on by default. [Cua says](https://cua.ai/docs/reference/cua-driver/telemetry) they contain no prompts, typed text, screenshots, app names or URLs. Turn them off on each machine with `cua-driver telemetry disable`. Status checks also ask Cua Driver whether a newer version exists.
- **Agents act with your access.** The skill tells them not to launch apps or to delete, send or submit without your intent, but that is an instruction, not a lock. Every call is a row in the thread. Cua Driver's [permission modes](https://cua.ai/docs/reference/cua-driver/permission-modes) set hard limits; configure them on the machine.
- Like every BB plugin, Hands runs as full-trust code.

## Develop

```sh
bun install
bun run check          # format, lint, types, unused code
bun run test           # offline tests
bun run build          # bb plugin build
bb plugin install .    # install this checkout
```

[Architecture](docs/ARCHITECTURE.md) · [Settings page](docs/SETTINGS-UI.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## Credits and license

[Juan Bermudez](https://github.com/juanbermudez) wrote the original [bb-plugin-cua-driver](https://github.com/juanbermudez/bb-plugin-cua-driver); its full history is in this repository. Sergey Petrov maintains Hands. [Cua Driver](https://github.com/trycua/cua) is made by Cua AI, Inc.

[MIT](LICENSE). See [NOTICE.md](NOTICE.md) for third-party notices.
