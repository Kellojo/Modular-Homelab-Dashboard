<script lang="ts">
	import { ValueState } from '#lib/types';

	let {
		percent,
		state = ValueState.Unknown,
		label
	}: { percent: number; state?: ValueState | string; label?: string } = $props();
</script>

<div
	class="h-2 w-full overflow-hidden rounded-full bg-foreground/12"
	role="progressbar"
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={Math.round(percent)}
	aria-label={label}
	title={label}
>
	<div
		data-state={state}
		class="h-full rounded-full bg-(--state) transition-[width] duration-500 ease-out state-color"
		style:width="{percent}%"
	></div>
</div>
