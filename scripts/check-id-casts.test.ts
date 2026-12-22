import { describe, expect, it } from "bun:test";
import { collectIdCastProblems } from "./check-id-casts.ts";

describe("collectIdCastProblems", () => {
  it("flags a direct brand assertion", () => {
    expect(
      collectIdCastProblems([
        { path: "src/a.ts", text: 'const id = "a" as ClientId;\n' },
      ])
    ).toEqual(["src/a.ts:1 asserts ClientId — parse the id at the seam"]);
  });

  it("flags unknown and any hops, including a second hop into a brand", () => {
    expect(
      collectIdCastProblems([
        {
          path: "src/a.ts",
          text: 'const id = "a" as unknown as InvoiceId;\nconst x = 1 as any;\n',
        },
      ])
    ).toEqual([
      "src/a.ts:1 asserts InvoiceId — parse the id at the seam",
      "src/a.ts:1 asserts unknown — parse the id at the seam",
      "src/a.ts:2 asserts any — parse the id at the seam",
    ]);
  });

  it("flags as const as Brand and angle-bracket assertions", () => {
    expect(
      collectIdCastProblems([
        {
          path: "src/a.ts",
          text: 'const a = "a" as const as UserId;\nconst b = <Ulid>"a";\n',
        },
      ])
    ).toEqual([
      "src/a.ts:1 asserts UserId — parse the id at the seam",
      "src/a.ts:2 asserts Ulid — parse the id at the seam",
    ]);
  });

  it("allows as const, $type<ClientId>(), and non-brand assertions", () => {
    expect(
      collectIdCastProblems([
        {
          path: "src/a.ts",
          text: [
            'const path = "/clients/[id=clientId]" as const;',
            "id: ulidText().$type<ClientId>().primaryKey(),",
            "export const db = new Proxy({} as AppDatabase, {});",
            'import { ulid as valibotUlid } from "valibot";',
          ].join("\n"),
        },
      ])
    ).toEqual([]);
  });

  it("scans Svelte script and ignores each-as", () => {
    expect(
      collectIdCastProblems([
        {
          path: "src/a.svelte",
          text: [
            "<script>",
            '  const id = "a" as LineItemId;',
            "</script>",
            "{#each items as item (item.id)}{/each}",
          ].join("\n"),
        },
      ])
    ).toEqual(["src/a.svelte:2 asserts LineItemId — parse the id at the seam"]);
  });
});
