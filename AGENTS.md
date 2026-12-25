# bb-plugin-hands

<!-- devkit:agents v1 -->
<!-- managed by devkit v1: edit in https://github.com/neoromantic/devkit/blob/main/agents/AGENTS.shared.md -->

## Shared rules (devkit)

These rules apply to people and coding agents in every repo that uses
[devkit](https://github.com/neoromantic/devkit). Project rules follow in `## Project` below.
Where they conflict, the project section wins.

### Data

- Use only made-up data in tests, fixtures, examples, docs and screenshots. No real people, chats,
  phone numbers, tokens, session files or local paths such as home directories.
- Never commit `.env` files with values, or credentials; `.env.example` and password-manager
  reference files are fine. Tests run offline by default; live API tests are opt-in and read
  their credentials from the environment.

### Commands

Use the project section's native commands for checks, offline tests and builds:

- Bun: `bun run <script>` (`check`, or `lint` and `typecheck`; `test`, `test:e2e`, `build`).
  `bun fmt` formats; `check` fails on unformatted code and on lint errors.
- Python: the documented `uv run` / `uvx` commands, such as pytest, unittest and ruff.
- Go: the documented `go` commands from `go.mod`. Do not add Bun wrappers for Python or Go.
- Use Bun, uv or Go modules for installs. Use npm only for `npm publish` and `npm view`.

### Code

- Make the smallest change that works, then make it smaller. No drive-by refactors.
- Validate input at the boundaries (CLI arguments, HTTP, files, environment) and trust it
  inside: no fallbacks or checks for states that can't happen, no compatibility code for
  callers that don't exist. Published interfaces change only as the release procedure allows.
- No helpers or abstractions for logic with a single caller. More in the
  [code patterns standard](https://github.com/neoromantic/devkit/blob/main/docs/standards/code-patterns.md).
- Where a `package.json` has a `mirrors` script, run `bun run mirrors` after committing a
  TypeScript change: import each repeat it prints from its `source`, or keep the copy and say why
  in the pull request ([Coherence](https://github.com/neoromantic/devkit/blob/main/docs/standards/coherence.md)).

### Definition of done

- The change works end to end and the project's applicable checks and tests pass locally.
  Verify with targeted checks and builds for what changed; wait for a full CI run only when the
  task needs its result. Required checks still gate the merge.
- README, docs and affected demos change with the behaviour they describe; follow the
  [product content standard](https://github.com/neoromantic/devkit/blob/main/docs/standards/product-content.md).
- No new warnings, no commented-out code, no stray debug output.
- JS and TS follow the [lint and format standard](https://github.com/neoromantic/devkit/blob/main/docs/standards/lint-format.md):
  no prose comments (rationale goes in the PR), tests beside their code, no mocks of the code
  under test, no fixed sleeps or retries. Fix the code; exceptions go in `bunfig.toml`.
- A test names the behaviour it protects and fails on a believable bug. Strengthen the test that
  owns a contract instead of adding another; delete tests that repeat one or restate the code.
  Tests run in parallel workers, each with its own temp dir, port, database and environment
  ([testing standard](https://github.com/neoromantic/devkit/blob/main/docs/standards/testing.md)).
- A pull request's CI runs one runtime version and only the jobs its diff can affect; other
  versions and platforms run after merge, on a schedule or on request
  ([CI speed standard](https://github.com/neoromantic/devkit/blob/main/docs/standards/ci-speed.md)).

### Commits and releases

- Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `ci:`.
  A breaking change adds `!` (`feat!:`) and a `BREAKING CHANGE:` footer. In a monorepo the
  scope names the workspace (`feat(web):`). With squash merges the pull request title is the
  commit title and follows the same format.
- One logical change per commit. Never rewrite published history or force-push `main`.
- Follow the project's documented release procedure, including any owner-only steps. It defines
  versioning, tags, changelog and delivery (release, skill revision or production deployment).

### Files

- Don't add planning or progress files (`progress.md`, `docs/plans/`). Plans live in issues.
  `ROADMAP.md`, if present, is a short "Known gaps" list that links issues.
- Don't add agent hooks that rewrite tracked files.
- `AGENTS.md` is the canonical instruction file. `CLAUDE.md` contains only `@AGENTS.md`.
- Files marked "managed by devkit" (this block, `SECURITY.md`, `CONTRIBUTING.md`, the PR
  template, `.gitleaks.toml`, `.github/zizmor.yml`, `renovate.json`, `lefthook.yml`, the
  CI stub, the `devkit:lint` block in `bunfig.toml` and the usage telemetry
  clients) are synced from devkit. Change them there, not here.

<!-- /devkit:agents -->

## Project

Hands is a BB plugin that gives agents computer use through Cua Driver, a separate program from
Cua AI, Inc. It continues Juan Bermudez's bb-plugin-cua-driver: keep his line in `LICENSE` and the
credits in `README.md`, `NOTICE.md` and `PLUGIN_OVERVIEW.md`.

### Layout

- `package.json` `"bb"` declares the entry files: `server.ts` (settings, routing, agent tools, RPC
  and the `bb hands` command), `app.tsx` (the settings page) and `host.ts` (runs on the machine
  being driven and is the only part that talks to Cua Driver).
- `src/` holds the logic without BB: the tool catalogue, the routing policy, the MCP client and the
  server-to-host contract.
- `skills/hands/SKILL.md` is the skill agents get. Change it with the tools it describes.
- `components/ui/` and `lib/utils.ts` are copies from BB's component registry (`components.json`).
- `docs/ARCHITECTURE.md` holds the reasons behind the driver connection, sessions, grants and
  schemas; `docs/SETTINGS-UI.md` describes the settings page. Change them with the behaviour.
- `dist/` is git-ignored: BB builds the plugin when it installs it from Git or a folder.

### Commands

```sh
bun install --frozen-lockfile
bun run check          # format check, bun lint with landmines, tsc --noEmit, Knip
bun run test           # vitest, offline; skips live.test.ts
bun run build          # bb plugin build, with the bb CLI from the bb-app devDependency
bun fmt                # format in place
bun run test:live      # opt-in: drives real apps through the installed Cua Driver
bun run sync:schemas   # regenerate src/upstream-schemas.generated.ts from the installed Cua Driver
```

CI (`.github/workflows/ci.yml`, devkit `ci-bun`) runs `check`, `build` and `test`. There is no
`test:e2e` script, so its e2e step is skipped.

`test:live` opens Calculator and a separate Chrome with a throwaway profile in the background. It
runs the server code in the SDK's fake BB host, wired to the real host entry. Run
`cua-driver sessions` first and wait while another agent has an active session.

### Gotchas

- Tests use Vitest, not `bun test`: `*.test.tsx` runs in jsdom, everything else in Node
  (`vitest.config.ts`). Test the server and host with `@get-bb/plugin-sdk/testing`, and don't
  replace the fake host's storage. Pass fake processes and commands in through `HostDependencies`.
- jsdom has no `ResizeObserver`, which Radix tooltips need, so `app.test.tsx` defines an inert one.
- `cua_*` tool names and parameters stay identical to
  [Cua Driver's](https://cua.ai/docs/reference/cua-driver/mcp-tools), so `cua_call` and the typed
  tools agree. `src/catalog.ts` picks which tools get their own entry.
- After a Cua Driver update, install it, run `bun run sync:schemas` and review the diff: it is the
  exact change in what agents can send. The script keeps only the first sentence of each property
  description, because every schema is in every agent session's prompt. `CUA_DRIVER_BIN` points it
  at another binary, and `CUA_DRIVER_MCP_ARGS=--direct` reads that binary without the running
  service.
- Every BB API in use must exist in the pinned `@get-bb/plugin-sdk`; raise `engines.bbPluginSdk`
  with the pin. The build prints a note when the pin and the `bb` CLI differ.
- `bb plugin build` downloads its own esbuild and Tailwind on the first run, so that run needs the
  network. The build scans the repo's files with Tailwind, docs and comments included, so new words
  can add utility rules to `dist/app.css`.
- Never bundle Cua Driver, and never run its installer or request permissions without the user's
  explicit confirmation.

### Release

1. In a pull request, bump `version` in `package.json` (the host reads it from there), add the
   `CHANGELOG.md` entry, and update `README.md` and `PLUGIN_OVERVIEW.md` when their text changes.
2. Run `bun run test:live` and `bb plugin publish --check`, which checks BB's catalogue rules and
   publishes nothing.
3. Merge once `ci` passes.
4. Owner only: tag the merge commit `v<version>`, push the tag and publish the GitHub Release. BB
   installs from Git tags, and its Community catalogue reads this repo's `bb-plugin` topic,
   `bbMarketplace` in `package.json` and `PLUGIN_OVERVIEW.md`. There is no npm release.
