# Settings page

Where: **Settings → Installed plugins → Hands**, or `/settings/plugins/hands`.

BB renders the declared settings first. Hands then adds four cards:

1. **Routing mode** keeps the three choices visible because this is the primary
   decision.
2. **Provider overrides** starts collapsed and expands to the provider list.
3. **Cua Driver on your machines** gives every online machine an expandable
   setup checklist; offline machines are only listed. Machines that need attention open automatically. Manual
   setup and troubleshooting commands stay collapsed beneath the list.
4. **About Hands** credits Cua AI and links to the Cua Driver documentation and
   source.

Rows stay on one line. Where a routing mode or checklist item has more detail, a
`?` icon appears on hover and shows it in a tooltip on hover or keyboard focus.
The tooltip is portaled, so a collapsing panel cannot cut it off.

The routing card and BB's own `Routing mode` select edit the same setting. The
card writes through `bb.sdk.plugins.updateSettings`, so both stay in sync with
`bb plugin config`.

## Installer dialog

**Install Cua Driver…** and **Update to vX…** open a dialog with four states:

- **Confirmation** names the official script and the target machine, links to
  Cua's installation docs, and waits for **Run installer**.
- **Running** shows the phase and a progress bar estimated from it. Raw output is
  behind a disclosure.
- **Failed** opens the output and offers **Retry installation**.
- **Complete** confirms readiness and keeps the output for review.

The dialog can be closed while the installer runs. The machine panel then shows
**View progress**, which reopens the same live state.

## Checklist per machine

The collapsed header shows the online state and the overall status. When something
needs attention, it also counts the completed checks, such as `3/5`. Expanding it
shows:

- the BB machine connection,
- the Cua Driver version, and a newer one if available,
- the driver service, which starts by itself on the first call,
- the macOS Accessibility and Screen Recording permissions,
- macOS direct-capture consent, which macOS may ask for on the first screenshot.

A completed check shows a tick, labelled Ready for screen readers; the others
show a text status. Actions appear only when they apply: **Install Cua Driver…**,
**Update to vX…**, **Grant macOS permissions** and **Check setup**. A machine that
has never been checked offers only **Check setup**. The latest driver error is shown in the panel.

Results are stored and refresh through the `state-changed` realtime channel.
Installer output arrives as host signals and is not stored.

## Small windows

Cards and machine panels stack without a horizontal table. Actions are at least
40 px high, and the installer dialog scrolls inside the window.
