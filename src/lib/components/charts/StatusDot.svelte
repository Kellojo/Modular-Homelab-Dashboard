<script lang="ts">
	import { ValueState } from '#lib/types';
	import { cn } from '#lib/utils';

	let {
		state = ValueState.Unknown,
		pulse = false,
		class: className
	}: { state?: ValueState | string; pulse?: boolean; class?: string } = $props();
</script>

<span
	data-state={state}
	class={cn(
		'relative inline-flex size-2 shrink-0 rounded-full bg-(--state) state-color',
		className
	)}
>
	{#if pulse && state !== ValueState.Unknown}
		<span
			class="absolute inset-0 animate-ping rounded-full bg-(--state) opacity-40 [animation-duration:2.5s] motion-reduce:hidden"
		></span>
	{/if}
</span>
