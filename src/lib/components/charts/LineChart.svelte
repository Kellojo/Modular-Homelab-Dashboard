<script lang="ts">
	import type { DataWidgetResponseHistoryPoint, FillDataWidgetValue, Gradient } from '#lib/types';
	import { cn } from '#lib/utils';
	import { monotonePath } from './path';

	type Point = DataWidgetResponseHistoryPoint<FillDataWidgetValue>;

	let {
		points,
		gradient,
		color = 'var(--color-success)',
		maxPoints = 64,
		onhover,
		class: className
	}: {
		points: Point[];
		/** Colour scale for the line; falls back to `color`. */
		gradient?: Gradient;
		color?: string;
		/** Most points shown; older ones are dropped. Fewer points stretch to the full width. */
		maxPoints?: number;
		onhover?: (point: Point | null) => void;
		class?: string;
	} = $props();

	const id = $props.id();
	const PAD = 4;

	let width = $state(0);
	let height = $state(0);
	let hovered = $state<number | null>(null);

	const visible = $derived(points.slice(-maxPoints));
	const step = $derived(width / Math.max(visible.length - 1, 1));

	// Points without their own `max` (e.g. response times) share a scale fitted to the data.
	const dataMax = $derived(Math.max(...visible.map((p) => Number(p.value.value) || 0)) * 1.15 || 1);
	const coords = $derived(
		visible.map((point, i) => {
			const { value, min = 0, max = dataMax } = point.value;
			const ratio = Math.min(Math.max((Number(value) - min) / (max - min || 1), 0), 1);
			return {
				x: width - (visible.length - 1 - i) * step,
				y: PAD + (1 - ratio) * (height - 2 * PAD)
			};
		})
	);
	const line = $derived(monotonePath(coords));
	const area = $derived(
		coords.length > 1 ? `${line}L${coords.at(-1)!.x},${height}L${coords[0].x},${height}Z` : ''
	);
	const stops = $derived(
		gradient?.colors ?? [
			{ color, stop: 0 },
			{ color, stop: 100 }
		]
	);

	function onpointermove(event: PointerEvent) {
		if (!coords.length) return;
		const x = event.offsetX;
		const index = Math.round(visible.length - 1 - (width - x) / step);
		hovered = Math.min(Math.max(index, 0), visible.length - 1);
		onhover?.(visible[hovered]);
	}

	function onpointerleave() {
		hovered = null;
		onhover?.(null);
	}
</script>

<div
	class={cn('relative h-full min-h-0 w-full', className)}
	bind:clientWidth={width}
	bind:clientHeight={height}
	role="presentation"
	{onpointermove}
	{onpointerleave}
>
	{#if width && height && coords.length}
		<svg class="absolute inset-0 overflow-visible" {width} {height} aria-hidden="true">
			<defs>
				<linearGradient
					id="{id}-color"
					gradientUnits="userSpaceOnUse"
					x1="0"
					y1="0"
					x2={gradient?.horizontal === false ? 0 : width}
					y2={gradient?.horizontal === false ? height : 0}
				>
					{#each stops as stop (stop.stop)}
						<stop offset="{stop.stop}%" style:stop-color={stop.color} />
					{/each}
				</linearGradient>
				<!-- Older points fade out towards the left. -->
				<linearGradient id="{id}-fade-x" gradientUnits="userSpaceOnUse" x1={coords[0].x} x2={width}>
					<stop offset="0%" stop-color="white" stop-opacity="0.15" />
					<stop offset="100%" stop-color="white" stop-opacity="1" />
				</linearGradient>
				<linearGradient id="{id}-fade-y" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stop-color="white" stop-opacity="0.22" />
					<stop offset="100%" stop-color="white" stop-opacity="0" />
				</linearGradient>
				<mask id="{id}-line-mask">
					<rect {width} {height} fill="url(#{id}-fade-x)" />
				</mask>
				<mask id="{id}-area-mask">
					<rect {width} {height} fill="url(#{id}-fade-y)" />
				</mask>
			</defs>

			<path d={area} fill="url(#{id}-color)" mask="url(#{id}-area-mask)" />
			<path
				d={line}
				fill="none"
				stroke="url(#{id}-color)"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				mask="url(#{id}-line-mask)"
			/>

			{#if hovered !== null && coords[hovered]}
				{@const point = coords[hovered]}
				<line
					x1={point.x}
					x2={point.x}
					y1="0"
					y2={height}
					class="stroke-foreground/25"
					stroke-width="1"
					stroke-dasharray="2 3"
				/>
				<circle
					cx={point.x}
					cy={point.y}
					r="4"
					class="fill-foreground stroke-background"
					stroke-width="2"
				/>
			{/if}
		</svg>
	{/if}
</div>
