<script lang="ts">
  import Orrery from "./Orrery.svelte";

  /**
   * The inline busy mark: one orrery at 20px, the size a control can carry.
   *
   * This used to be a 2px `currentColor` ring with a transparent quarter — the
   * only generic shape in the product. It now draws the same orrery the page
   * spinner uses, at the smaller cut, so a pending button and a loading page
   * tell the same story at two sizes.
   *
   * The mark is decorative by construction: `PendingSwap` keeps the label in
   * the accessibility tree, so the control keeps its name while it is busy.
   *
   * @see Orrery.svelte — the mark, its rates, and why `sm` is a different cut
   */
</script>

<Orrery size="sm" />
