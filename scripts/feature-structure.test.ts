import { describe, expect, it } from "bun:test";
import { collectFeatureStructure } from "./feature-structure.ts";

describe("collectFeatureStructure", () => {
  it("sorts features, slots, and files deterministically", () => {
    const report = collectFeatureStructure({
      features: {
        zebra: [{ path: "schemas.ts", text: "export const s = 1;" }],
        alpha: [
          { path: "utils/b.ts" },
          { path: "utils/a.ts" },
          { path: "components/Row.svelte" },
          { path: "types.ts" },
        ],
      },
    });

    expect(report.features.map((feature) => feature.name)).toEqual([
      "alpha",
      "zebra",
    ]);
    expect(report.features[0]?.rootFiles).toEqual(["types.ts"]);
    expect(report.features[0]?.slots.map((slot) => slot.name)).toEqual([
      "components",
      "utils",
    ]);
    expect(report.features[0]?.slots[1]?.files).toEqual(["a.ts", "b.ts"]);
    expect(report.findings).toEqual([]);
  });

  it("flags export type in schemas.ts and schemas.server.ts", () => {
    const report = collectFeatureStructure({
      features: {
        invoices: [
          {
            path: "schemas.ts",
            text: "export const invoiceFormSchema = object({});\nexport type InvoiceFormData = InferOutput<typeof invoiceFormSchema>;\n",
          },
          {
            path: "schemas.server.ts",
            text: "export const invoiceSelectSchema = object({});\n",
          },
          {
            path: "types.ts",
            text: "export type InvoiceSelect = InferOutput<typeof invoiceSelectSchema>;\n",
          },
        ],
        clients: [
          {
            path: "schemas.ts",
            text: "export const clientFormSchema = object({});\n",
          },
        ],
      },
    });

    expect(report.findings).toEqual([
      {
        code: "schemas-export-type",
        path: "src/lib/features/invoices/schemas.ts",
        detail:
          "export type in schema file — move InferOutput aliases to types.ts",
      },
    ]);
  });

  it("ignores non-exported type aliases inside schema files", () => {
    const report = collectFeatureStructure({
      features: {
        invoices: [
          {
            path: "schemas.ts",
            text: "type InvoiceFormLineItem = InferOutput<typeof invoiceFormLineItemSchema>;\nexport const invoiceFormSchema = object({});\n",
          },
        ],
      },
    });

    expect(report.findings).toEqual([]);
  });
});
