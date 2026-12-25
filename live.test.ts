/**
 * Live end-to-end checks against the Cua Driver installed on this machine.
 * They run the plugin's own server code in the SDK's fake bb host, wired to its
 * real host entry, so every call takes the same path a bb thread's would:
 * agent tool → server → host RPC → `cua-driver mcp --legacy-mcp` → the daemon.
 *
 * Skipped unless CUA_LIVE=1. They drive real apps in the background:
 *   CUA_LIVE=1 bunx vitest run live.test.ts
 * The browser check opens its own Chrome with a throwaway profile.
 */
import { mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createFakePluginHost, makeThreadResponse } from "@get-bb/plugin-sdk/testing";
import type { PluginAgentToolResult } from "@get-bb/plugin-sdk";
import { afterAll, describe, expect, it } from "vitest";
import hostEntry from "./host.js";
import plugin from "./server.js";

const LIVE = process.env.CUA_LIVE === "1";

type Json = Record<string, unknown>;

function textOf(result: PluginAgentToolResult): string {
  if (typeof result === "string") return result;
  return result.content.map((part) => (part.type === "text" ? part.text : "")).join("\n");
}

/** The host appends Cua Driver's structuredContent as a trailing JSON text block. */
function structuredOf(result: PluginAgentToolResult): Json {
  const text = textOf(result);
  const marker = text.lastIndexOf("structuredContent:\n");
  if (marker < 0) return {};
  try {
    return JSON.parse(text.slice(marker + "structuredContent:\n".length)) as Json;
  } catch {
    return {};
  }
}

const disposers: Array<() => Promise<void> | void> = [];
afterAll(async () => {
  for (const dispose of disposers.reverse()) await dispose();
}, 30_000);

async function livePlugin(settings: Record<string, string | boolean> = {}) {
  const controller = new AbortController();
  const context = {
    lifecycle: { signal: controller.signal },
    signal: controller.signal,
    experimental_retainWorker: () => ({ dispose: async () => undefined }),
    experimental_emitSignal: async () => undefined,
    experimental_paths: { tempDir: mkdtempSync(join(tmpdir(), "cua-live-")) },
  };
  const handlers = hostEntry.handlers as unknown as Record<
    string,
    (input: unknown, context: unknown) => unknown
  >;
  const { bb, harness } = createFakePluginHost({
    pluginId: "hands",
    settings,
    agentSkillIds: ["hands"],
    sdk: {
      threads: {
        get: async () => ({ ...makeThreadResponse({ id: "thr_live" }), environmentId: "env_live" }),
      },
      environments: { get: async () => ({ id: "env_live", hostId: "this-mac" }) },
      hosts: { list: async () => [{ id: "this-mac", name: "this Mac", status: "connected" }] },
      providers: {
        list: async () => [{ id: "claude-code", displayName: "Claude Code", available: true }],
      },
      plugins: { updateSettings: async () => ({}) },
    },
    experimental_callHostRpc: async ({ method, input }) => {
      const handler = handlers[method];
      if (handler === undefined) throw new Error(`no host handler ${method}`);
      return handler(input, context);
    },
  });
  await plugin(bb);
  disposers.push(() => {
    handlers.disconnect?.(null, context);
    controller.abort();
  });
  const call = (tool: string, args: Json) => harness.behavior.callAgentTool(tool, args);
  return { call };
}

describe.skipIf(!LIVE)("live against the installed Cua Driver", () => {
  it("computes 6 × 7 in Calculator through the plugin's tools", async () => {
    const { call } = await livePlugin();
    const launched = structuredOf(
      await call("cua_launch_app", { bundle_id: "com.apple.calculator" }),
    );
    const pid = launched.pid as number;
    let windowId = (launched.windows as Array<{ window_id: number }> | undefined)?.[0]?.window_id;
    if (windowId === undefined) {
      const windows = structuredOf(await call("cua_list_windows", { pid }));
      windowId = (windows.windows as Array<{ window_id: number }>)[0]!.window_id;
    }
    try {
      // The clear key reads "All Clear" on a zero display and "Clear" otherwise.
      const keys: Array<[string, RegExp]> = [
        ["Clear", /^(all )?clear$/i],
        ["6", /^6$/],
        ["Multiply", /^multiply$/i],
        ["7", /^7$/],
        ["Equals", /^equals$/i],
      ];
      for (const [query, pattern] of keys) {
        // A freshly launched app can refuse AX presses for a moment (-25204,
        // "cannot complete"); re-snapshot and retry as Cua's agent loop advises.
        let clickedText = "";
        let pressed = false;
        for (let attempt = 0; attempt < 10 && !pressed; attempt += 1) {
          const state = structuredOf(
            await call("cua_get_window_state", {
              pid,
              window_id: windowId,
              query,
              tree_format: "elements",
            }),
          );
          const elements = (state.elements ?? []) as Array<{
            element_token: string;
            label?: string;
            title?: string;
            description?: string;
          }>;
          const target = elements.find((element) =>
            [element.label, element.title, element.description].some((value) =>
              pattern.test(value ?? ""),
            ),
          );
          if (target !== undefined) {
            const clicked = await call("cua_click", {
              pid,
              window_id: windowId,
              element_token: target.element_token,
            });
            clickedText = textOf(clicked);
            pressed = typeof clicked === "string" || !clicked.isError;
          }
          if (!pressed) await new Promise((resolve) => setTimeout(resolve, 300));
        }
        expect(pressed, `click ${query}: ${clickedText.slice(0, 300)}`).toBe(true);
      }
      const final = await call("cua_get_window_state", { pid, window_id: windowId });
      expect(textOf(final)).toMatch(/\b42\b/);
    } finally {
      await call("cua_call", { tool: "kill_app", arguments: { pid } });
    }
  }, 120_000);

  it("fills in and submits a page in a separate browser", async () => {
    const server: Server = createServer((_request, response) => {
      response.setHeader("content-type", "text/html");
      response.end(`<!doctype html><title>Live form</title>
<form onsubmit="event.preventDefault(); document.title = 'Saved ' + this.city.value">
<label>City <input name="city"></label><button>Save</button></form>`);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    disposers.push(
      () =>
        new Promise<void>((resolve) => {
          // Chrome keeps its connection alive; close it so the server can stop.
          server.closeAllConnections();
          server.close(() => resolve());
        }),
    );
    const address = server.address();
    const url = `http://127.0.0.1:${typeof address === "object" && address !== null ? address.port : 0}/`;

    const { call } = await livePlugin();
    const prepared = await call("cua_browser_prepare", {
      allow_launch: true,
      profile: { mode: "isolated_new" },
    });
    const pid = structuredOf(prepared).prepared_pid as number;
    expect(pid, textOf(prepared)).toBeGreaterThan(0);

    let bound: Json = {};
    for (let attempt = 0; attempt < 20 && bound.status !== "ok"; attempt += 1) {
      const windows = structuredOf(await call("cua_list_windows", { pid })).windows as Array<{
        window_id: number;
        layer: number;
      }>;
      const window = windows.find((entry) => entry.layer === 0);
      if (window !== undefined)
        bound = structuredOf(
          await call("cua_get_browser_state", { pid, window_id: window.window_id }),
        );
      if (bound.status !== "ok") await new Promise((resolve) => setTimeout(resolve, 300));
    }
    expect(bound.status, JSON.stringify(bound)).toBe("ok");
    const target_id = bound.target_id as string;
    const tab_id = (bound.tabs as Array<{ tab_id: string }>)[0]!.tab_id;
    await call("cua_browser_cdp", { target_id, tab_id, method: "Page.navigate", params: { url } });

    const expression = `(async () => {
      while (!document.forms[0]) await new Promise((resolve) => setTimeout(resolve, 50));
      document.forms[0].city.value = "Lima";
      document.forms[0].querySelector("button").click();
      return document.title;
    })()`;
    const saved = await call("cua_browser_cdp", {
      target_id,
      tab_id,
      method: "Runtime.evaluate",
      params: { expression, awaitPromise: true, returnByValue: true },
    });
    expect(textOf(saved)).toContain("Saved Lima");
  }, 120_000);
});
