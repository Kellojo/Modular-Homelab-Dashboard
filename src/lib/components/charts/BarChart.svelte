<script lang="ts">
	import type { DataWidgetResponseHistoryPoint, FillDataWidgetValue } from '#lib/types';
	import { formatTimeAgo } from '#lib/format';
	import { cn } from '#lib/utils';

	type Point = DataWidgetResponseHistoryPoint<FillDataWidgetValue>;

	let {
		points,
		min = 0,
		max,
		uniform = false,
		timeline = false,
		onhover,
		class: className
	}: {
		points: Point[];
		min?: number;
		/** Top of the scale; defaults to the largest `max` (or value) in the data. */
		max?: number;
		/** Every bar full height, coloured by state only (status history). */
		uniform?: boolean;
		/** Caption under the bars with the age of the oldest bar shown. */
		timeline?: boolean;
		onhover?: (point: Point | null) => void;
		class?: string;
	} = $props();

	/** Narrowest slot (bar + gap) before older bars are dropped. */
	const MIN_SLOT = 6;
	/** Widest slot, so a short history doesn't turn into blocks. */
	const MAX_SLOT = 12;

	let width = $state(0);
	let hovered = $state<number | null>(null);

	// The tile is split into equal slots; the newest point sits on the right and slots without
	// data yet stay as faint placeholders, so the chart always spans the full width.
	const slotCount = $derived(
		width
			? Math.max(
					1,
					Math.floor(width / Math.max(MIN_SLOT, Math.min(MAX_SLOT, width / points.length)))
				)
			: 0
	);
	const visible = $derived(points.slice(-slotCount));
	const empty = $derived(Math.max(0, slotCount - visible.length));

	const numeric = (value: number | string | undefined) => Number(value) || 0;
	const top = $derived(
		max ?? Math.max(...visible.map((p) => numeric(p.value.max ?? p.value.value)), min + 1)
	);

	function height(point: Point): number {
		if (uniform) return 100;
		const ratio = (numeric(point.value.value) - min) / (top - min || 1);
		return Math.min(Math.max(ratio, 0), 1) * 100;
	}

	function hover(index: number | null) {
		hovered = index;
		onhover?.(index === null ? null : visible[index]);
	}
</script>

<div
	class={cn(
		'flex h-full min-h-0 w-full items-end',
		!uniform && 'border-b border-foreground/10',
		className
	)}
	bind:clientWidth={width}
	role="presentation"
	onpointerleave={() => hover(null)}
>
	{#each { length: empty }, i (i)}
		<div class="flex h-full min-w-0 flex-1 items-end px-px" aria-hidden="true">
			<div class={cn('w-full rounded-[2px] bg-track', uniform ? 'h-full' : 'h-0.5')}></div>
		</div>
	{/each}
	{#each visible as point, i (i)}
		<div
			class="flex h-full min-w-0 flex-1 items-end px-px"
			role="presentation"
			onpointerenter={() => hover(i)}
		>
			<div
				data-state={point.value.classification}
				class={cn(
					'w-full rounded-t-[2px] bg-(--state) transition-[height,opacity] duration-300 ease-out state-color',
					uniform ? 'rounded-b-[2px]' : 'min-h-0.5',
					hovered !== null && hovered !== i && (uniform ? 'opacity-50' : 'opacity-45'),
					hovered === i && uniform && 'outline-1 outline-offset-1 outline-foreground/80'
				)}
				style:height="{height(point)}%"
			></div>
		</div>
	{/each}
</div>

{#if timeline && visible.length > 1}
	<!-- The start label sits under the oldest bar; the spacer shrinks first, so the labels
	     never wrap and slide left when there's little history. -->
	<div
		class="mt-1 flex text-[0.6875rem]/none whitespace-nowrap text-subtle-foreground"
		aria-hidden="true"
	>
		<span class="min-w-0" style:flex="0 1 {(empty / slotCount) * 100}%"></span>
		<span class="shrink-0">{formatTimeAgo(visible[0].timestamp)}</span>
		<span class="ml-auto shrink-0 pl-2">now</span>
	</div>
{/if}
