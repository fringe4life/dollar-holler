<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { center } from "#styled-system/patterns/index.js";
  import Orrery from "./Orrery.svelte";
  import type { OrrerySize } from "./Orrery.svelte";

  interface Props {
    label?: string;
    size?: OrrerySize;
  }

  let { label = "Loading", size = "md" }: Props = $props();

  // Enumerate pattern calls (literal args). Indexing `minBlock[size]` inside
  // `center({…})` is fold-hostile — Rust transform keeps full pattern runtime.
  // Axis/enum maps fold to class strings; not Cartesian. See #112 / panda docs
  // “Enumerate, don't compute”.
  const wrapBySize = {
    lg: center({ inlineSize: "full", minBlockSize: "[10rem]" }),
    md: center({ inlineSize: "full", minBlockSize: "24" }),
    sm: center({ inlineSize: "full", minBlockSize: "10" }),
  } as const;

  const labelClass = css({
    clip: "rect(0, 0, 0, 0)",
    border: 0,
    height: "[1px]",
    margin: "[-1px]",
    overflow: "hidden",
    padding: "0",
    position: "absolute",
    whiteSpace: "nowrap",
    width: "[1px]",
  });
</script>

<div aria-live="polite" class={wrapBySize[size]} role="status">
  <Orrery {size} />
  <span class={labelClass}>{label}</span>
</div>
