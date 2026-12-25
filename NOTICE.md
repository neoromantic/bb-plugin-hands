# Third-party notices

## bb-plugin-cua-driver (Juan Bermudez)

Hands continues [bb-plugin-cua-driver](https://github.com/juanbermudez/bb-plugin-cua-driver),
the "Computer Use" plugin by Juan Bermudez, released under the MIT License. His
copyright notice is in [LICENSE](LICENSE), and this repository keeps the
original commit history.

## Cua Driver (Cua AI, Inc.)

Hands is an independent integration for [BB](https://getbb.app) that drives the
**Cua Driver** runtime. It is not affiliated with or endorsed by Cua AI, Inc.

- Cua Driver, the `cua-driver` CLI, the MCP server, and the SDKs are developed
  by Cua AI, Inc. and released under the MIT License:
  <https://github.com/trycua/cua> (see `LICENSE.md` in that repository).
- "Cua" is a name of Cua AI, Inc. Hands uses it, and the `cua_` tool prefix,
  only to identify the runtime. The icon in `icons/hands.svg` is original
  artwork and is not derived from Cua's logo.
- The agent skill in `skills/hands/SKILL.md` is adapted from the upstream Cua
  Driver skill pack (`libs/cua-driver/rust/Skills/cua-driver/`, MIT). Sections
  on the snapshot-before-action invariant, the verify-then-escalate ladder, and
  the pitfalls list are condensed from that source and adjusted to BB's tool
  names.
- The tool schemas in `src/upstream-schemas.generated.ts` are generated from
  Cua Driver's own `tools/list` output (MIT).

The adapted skill sections and the generated schemas are
Copyright (c) 2025 Cua AI, Inc., under the MIT permission notice printed in
[LICENSE](LICENSE).

Hands never bundles Cua Driver binaries. Users install Cua Driver separately
from <https://cua.ai/docs/how-to-guides/driver/install>.

## BB component registry and shadcn/ui

`components/ui/` and `lib/utils.ts` are copied from the plugin component
registry of [BB](https://github.com/get-bb/bb), Copyright (c) 2026 Michael Yong,
and derive from [shadcn/ui](https://github.com/shadcn-ui/ui), Copyright (c) 2023
shadcn. Both are released under the MIT License; its permission notice is
printed in [LICENSE](LICENSE).

## Trademarks

Apple, macOS, Microsoft, Windows, and Linux are trademarks of their respective
owners.
