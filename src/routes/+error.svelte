<script lang="ts">
  import RouteError from "#lib/components/patterns/RouteError.svelte";
  import { page } from "$app/state";
</script>

<!-- No `detail`: a framework 404 would echo "Not Found" and an unknown error
     "Internal Error", both worse than the derived copy. Specific server
     messages belong to the boundaries nested in a resource route. -->
<RouteError status={page.status} />
