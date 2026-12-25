# Changelog

Versions up to 0.4.0 were released as Computer Use (`cua-driver`). 0.1.0 and
0.2.0 are by [Juan Bermudez](https://github.com/juanbermudez/bb-plugin-cua-driver),
later ones come from [Sergey Petrov's fork](https://github.com/neoromantic/bb-plugin-cua-driver).

## 0.5.1

- Calls from several threads on one machine now wait for each other. Cua Driver
  0.86 refuses a call while another is running, so agents working at the same
  time got "A call is in progress. No actions queued."

## 0.5.0

The plugin is now called **Hands**. Apart from the names, it works as Computer
Use 0.4.0 did, with the two corrections at the end of this list.

- The plugin id is `hands` (was `cua-driver`), and the package is
  `bb-plugin-hands`. BB sees a new plugin, so settings do not carry over.
- The command is `bb hands` (was `bb cua`), and the agent skill is `hands` (was
  `cua-computer-use`).
- A new icon replaces the one derived from Cua's logo.
- The settings page says "Provider tools" where it said "Harness-native", and
  gives the browser and clipboard tools the names agents see.
- Unchanged: the `cua_*` tool names, the setting keys, and the routing values
  (`cua`, `native`, `off`, `cua-everywhere`, `prefer-native`).
- **Signed-in browser profiles** is macOS only. On Windows and Linux it has no
  effect; before, turning it on could make every tool call fail there.
- The stated minimum is BB 0.40. BB 0.39 already refused to install 0.4.0,
  because its plugin SDK is too old.

To move from `cua-driver`, note your settings, run
`bb plugin remove cua-driver`, install Hands, and set them again with
`bb plugin config hands set <key> <value>` and `bb hands policy`. Do not keep
both plugins: their tools have the same names, so agents would get only the old
plugin's. See the
[README](README.md#move-from-computer-use-cua-driver).

## 0.4.0

Requires Cua Driver 0.86, which merged several desktop tools into others.

- Removed the tools Cua Driver no longer has. Use instead:
  - `cua_double_click`: `cua_click` with `count: 2`
  - `cua_right_click`: `cua_click` with `button: "right"`
  - `cua_hotkey`: `cua_press_key` with `modifiers`
  - `cua_get_screen_size`: `cua_get_desktop_state` with `metadata_only: "display"`
  - `cua_zoom`: `cua_get_window_state` with `max_image_dimension: 0`
- Through `cua_call`, `page` is gone (use `cua_browser_cdp`), and one
  `set_agent_cursor` replaces the four cursor tools.
- Installs with Bun and type-checks with TypeScript 7.

## 0.3.2

- `bb cua call` outside a thread has its own session. In 0.3.1 an `end_session`
  from there ended the shared connection's unnamed session, after which
  `list_sessions` was refused for every thread.

## 0.3.1

- `cua_call` and `bb cua call` ignore a `session` argument. It could name, and
  end, another thread's session; every call now runs in the caller's own.
- Ended sessions and missing macOS permissions are recognized by Cua Driver's
  refusal code instead of words in the message. A script that already ran is
  never repeated, and a closed window no longer asks for macOS permissions.

## 0.3.0

Requires Cua Driver 0.85, which replaced its typed browser tools.

- The host starts `cua-driver mcp --legacy-mcp`. Plain `cua-driver mcp` now
  serves a compact set that keeps the selected app and browser per connection,
  which threads sharing one connection cannot use safely.
- Browser pages are driven with `cua_browser_cdp`. Removed the tools Cua Driver
  no longer has: `cua_browser_navigate`, `cua_browser_click`,
  `cua_browser_type`, `cua_browser_pointer`, `cua_browser_dialog`,
  `cua_browser_download`, `cua_browser_set_input_files`, and
  `cua_get_accessibility_tree`.
- New `cua_run_steps`: several known actions and checks in one call.
- Tool schemas and the skill follow 0.85: `<snapshot_id>:N` element tokens,
  `query` and `since` reads, and page scripts instead of refs.

## 0.2.0

Validated live against Cua Driver 0.28.2 on macOS.

- Tool schemas now come from Cua Driver itself (`npm run sync:schemas`), and
  arguments are forwarded untouched. The hand-written 0.1.0 schemas had
  drifted: they rejected the valid `scroll` `by: "line"` and `"page"`, and
  silently dropped newer parameters such as `click` `target` and `from_zoom`,
  `browser_prepare` `profile` and `strategy`, and `launch_app`
  `creates_new_application_instance`.
- A machine whose driver version differs from the bundled snapshot advertises
  its own `tools/list` to agents.
- New tools: `cua_browser_download`, `cua_browser_set_input_files`,
  `cua_get_accessibility_tree`.
- Sessions: a dropped driver connection ends every session it carried, and
  Cua Driver refuses a reused label ("session … has ended"). The plugin now
  forgets a machine's session labels when its connection drops and retries a
  refused call once with a fresh label.
- **Signed-in browser profiles** setting: restarts the driver service with
  `--grant existing-profile` on macOS when on; refuses existing-profile
  attaches when off. (`cua-driver mcp --grant` is refused while a daemon
  listens, so the grant belongs to the service.)
- Update awareness: status reports the newest release, the machine checklist
  offers **Update to vX…**, and `bb cua update --yes` stops the driver before
  running the installer so the new binary is the one that restarts.
- The skill covers 0.28 browser behavior: `input_route: "dom_event"` for
  background clicks on macOS, refusals returned as ordinary results, and
  approved download folders.
- `live.test.ts` (`npm run test:live`) drives Calculator and an attached Chrome
  through the plugin's own server and host code.

## 0.1.0 (unreleased)

- First release: 30 `cua_*` agent tools, `cua-computer-use` skill, per-provider
  routing (`prefer-native`, `cua-everywhere`, `off` plus overrides), driver
  readiness per machine, `bb cua` CLI, multi-machine execution through the bb
  host daemon and one persistent `cua-driver mcp` session per machine.
- Opt-in installer and macOS permission request from the settings page and
  the CLI (`bb cua install --yes`, `bb cua grant`); never runs without an
  explicit confirmation.
- Settings use separate cards for routing, provider overrides, machines, and
  Cua attribution. Secondary lists and commands are collapsible, and row
  details sit behind a hover `?` tooltip so every row stays on one line. The
  tool list is available from `bb cua tools`.
- The installer runs in a reopenable progress dialog with phase estimates,
  status animation, retry states, and expandable terminal output.
- Machine setup is now an expandable checklist with install, service, and
  macOS permission state, including direct-capture guidance. Tool calls preflight
  readiness and link permission failures directly back to the settings panel.
- Resuming an idle thread now starts a fresh Cua session label instead of
  reusing the ended label from the previous turn.
- The user-facing plugin name is **Computer Use**; Cua Driver and Cua AI remain
  credited and linked in the listing, settings, README, and notice.
