# Contributing

- Open an issue first for features and UI changes. Bug fixes can go straight to
  a pull request.
- Run `bun run check` (type check, tests, `bb plugin build`). CI runs the same.
- Keep pure logic in `src/` and unit-test it. Server and host behavior is
  tested with `@get-bb/plugin-sdk/testing`; do not mock the fake host's
  storage.
- Never bundle Cua Driver binaries, and never run its installer or request
  permissions without the user's explicit confirmation.
- Any BB SDK surface you rely on must exist in the `@get-bb/plugin-sdk` version
  pinned in `package.json`; raise `engines.bbPluginSdk` with it.
- For a release, set the same version in `package.json` and `PLUGIN_VERSION` in
  `host.ts`, and add a `CHANGELOG.md` entry.

## Follow a new Cua Driver version

Install the new Cua Driver, then regenerate the bundled tool schemas and review
the diff:

```sh
bun run sync:schemas
```

`src/catalog.ts` picks which tools get their own `cua_*` entry. Keep names and
parameters identical to
[upstream](https://cua.ai/docs/reference/cua-driver/mcp-tools), so `cua_call`
and the typed tools agree.

`bun run test:live` drives Calculator and a separate Chrome with a throwaway
profile through the installed Cua Driver. It opens real apps on your desktop.
