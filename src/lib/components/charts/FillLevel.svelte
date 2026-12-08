<script lang="ts">
	import { ValueState } from '#lib/types';

	let { percent, state = ValueState.Unknown }: { percent: number; state?: ValueState | string } =
		$props();
</script>

<!-- A tinted level rising from the bottom of the tile, like liquid in a glass. -->
<div
	aria-hidden="true"
	data-state={state}
	class="pointer-events-none absolute inset-x-0 bottom-0 -z-10 border-t border-(--state)/70 bg-linear-to-b from-(--state)/30 to-(--state)/5 transition-[height] duration-700 ease-out state-color"
	style:height="{percent}%"
></div>
