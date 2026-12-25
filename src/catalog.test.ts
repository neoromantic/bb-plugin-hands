import { describe, expect, it } from "vitest";
import {
  CATALOG,
  CATALOG_BY_NAME,
  advertisedSchema,
  overridableSchema,
  toolNamesForGroups,
} from "./catalog.js";
import { UPSTREAM_SCHEMAS } from "./upstream-schemas.generated.js";

function propertyNames(schema: Record<string, unknown>) {
  const properties = schema.properties;
  return typeof properties === "object" && properties !== null
    ? Object.keys(properties).sort()
    : [];
}

describe("catalog", () => {
  it.each(CATALOG.flatMap((entry) => (entry.upstream === null ? [] : [[entry.upstream, entry]])))(
    "advertises Cua Driver's own %s schema without the plugin-owned session",
    (upstream, entry) => {
      expect(propertyNames(entry.inputSchema)).toEqual(
        propertyNames(UPSTREAM_SCHEMAS[upstream]!).filter((name) => name !== "session"),
      );
      expect((entry.inputSchema.required as string[] | undefined) ?? []).not.toContain("session");
      expect(entry.inputSchema.type).toBe("object");
      expect(entry.parameters).toBeNull();
    },
  );

  it("keeps the rest of a required list when the upstream tool also requires session", () => {
    const upstream = {
      type: "object",
      properties: { pid: { type: "integer" }, session: { type: "string" } },
      required: ["pid", "session"],
    };
    expect(advertisedSchema(upstream)).toEqual({
      type: "object",
      properties: { pid: { type: "integer" } },
      required: ["pid"],
    });
  });

  it.each(["cua_call", "cua_describe", "cua_status"])("validates the plugin's own %s", (name) => {
    const entry = CATALOG_BY_NAME.get(name);
    expect(entry?.parameters).not.toBeNull();
    expect(entry?.inputSchema.type).toBe("object");
  });

  it("uses unique cua_-prefixed names and upstream names without the prefix", () => {
    const names = CATALOG.map((entry) => entry.name);
    expect(new Set(names).size).toBe(names.length);
    const forwarding = CATALOG.filter((entry) => entry.upstream !== null);
    expect(forwarding.map((entry) => entry.name)).toEqual(
      forwarding.map((entry) => `cua_${entry.upstream}`),
    );
    for (const entry of CATALOG) {
      expect(entry.name.startsWith("cua_")).toBe(true);
      expect(entry.labels.pending.length).toBeLessThanOrEqual(80);
      expect(entry.labels.completed.length).toBeLessThanOrEqual(80);
    }
  });

  it("keeps desktop tools in every group selection", () => {
    expect(toolNamesForGroups(new Set(["desktop"]))).toContain("cua_click");
    expect(toolNamesForGroups(new Set(["desktop"]))).toContain("cua_run_steps");
    expect(toolNamesForGroups(new Set(["desktop"]))).not.toContain("cua_browser_cdp");
    expect(toolNamesForGroups(new Set(["browser"]))).toEqual([
      "cua_get_browser_state",
      "cua_browser_prepare",
      "cua_browser_cdp",
    ]);
    expect(toolNamesForGroups(new Set(["desktop", "meta"]))).toContain("cua_call");
  });

  it("falls back to the bundled schema for a live one bb would refuse as an override", () => {
    const plain = {
      type: "object",
      properties: { pid: { type: "integer" }, session: { type: "string" } },
      required: ["pid", "session"],
    };
    expect(overridableSchema(plain)).toEqual({
      type: "object",
      properties: { pid: { type: "integer" } },
      required: ["pid"],
    });

    const recursive = { type: "object", properties: { node: { $ref: "#" } } };
    expect(overridableSchema(recursive)).toBeNull();

    const huge = {
      type: "object",
      properties: { pid: { type: "integer", description: "x".repeat(130 * 1024) } },
    };
    expect(overridableSchema(huge)).toBeNull();
  });
});
