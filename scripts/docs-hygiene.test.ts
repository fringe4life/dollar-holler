import { describe, expect, it } from "bun:test";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import mcp from "../.cursor/mcp.json";
import kombaiMcp from "../.kombai/mcp.json";

const RESEARCH_NAME =
  /research|microlighter|textarea-syntax|arktype-v3|SVELTE_BEST|interactive-pseudo/i;

const listMarkdown = async (dir: string): Promise<string[]> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listMarkdown(path)));
    } else if (entry.name.endsWith(".md")) {
      files.push(path);
    }
  }
  return files;
};

const stdioCommands = (config: {
  mcpServers: Record<string, unknown>;
}): string[] =>
  Object.values(config.mcpServers).flatMap((server) => {
    if (
      server != null &&
      typeof server === "object" &&
      "command" in server &&
      typeof server.command === "string"
    ) {
      return [server.command];
    }
    return [];
  });

describe("docs hygiene", () => {
  it("has no research dumps under docs/", async () => {
    const files = await listMarkdown("docs");
    expect(files.filter((file) => RESEARCH_NAME.test(file))).toEqual([]);
  });
});

describe("MCP stdio", () => {
  it("uses node, not bun x / npx", () => {
    const commands = [...stdioCommands(mcp), ...stdioCommands(kombaiMcp)];
    expect(commands.length).toBeGreaterThan(0);
    expect(commands.every((command) => command === "node")).toBe(true);
  });
});
