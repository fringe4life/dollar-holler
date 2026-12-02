// fallow-ignore-file unused-file -- Vite resolveId aliases `xss` here in
// non-production so Alchemy's SSR module runner does not eval CJS as ESM.
import { createRequire } from "node:module";

const xss = createRequire(import.meta.url)("xss") as typeof import("xss");

export const FilterXSS = xss.FilterXSS;
export const friendlyAttrValue = xss.friendlyAttrValue;
export const safeAttrValue = xss.safeAttrValue;
export default xss;
