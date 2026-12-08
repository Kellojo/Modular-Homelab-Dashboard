<script lang="ts">
	import {
		ValueState,
		type DataWidgetResponseHistoryPoint,
		type FillDataWidgetValue
	} from '#lib/types';
	import { cn } from '#lib/utils';

	type Point = DataWidgetResponseHistoryPoint<FillDataWidgetValue>;

	let {
		points,
		onhover,
		class: className
	}: {
		/** One point per day. */
		points: Point[];
		onhover?: (point: Point | null) => void;
		class?: string;
	} = $props();

	const GAP = 2;
	const MAX_WEEKS = 53;
	const MIN_CELL = 4;
	const MAX_CELL = 22;
	const DAY_W = 18;
	const MONTH_H = 16;
	const WEEKDAYS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];
	const LEVELS = [0.3, 0.5, 0.75, 1];

	let width = $state(0);
	let height = $state(0);
	let hovered = $state<string | null>(null);

	const dayKey = (date: Date | string) => new Date(date).toDateString();
	const startOfDay = (date: Date | string) => {
		const d = new Date(date);
		return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
	};
	const DAY_MS = 86_400_000;

	// Only as many weeks as the data covers (and the tile can fit), with cells sized to fill
	// the tile: rows are days, so both the height and the width bound the cell size.
	const weeksWithData = $derived.by(() => {
		const first = Math.min(...points.map((p) => new Date(p.timestamp).getTime()));
		if (!Number.isFinite(first)) return 1;
		const today = new Date();
		const days = Math.ceil((today.getTime() - first) / DAY_MS) + 1;
		return Math.ceil((days + (6 - today.getDay())) / 7);
	});
	const fit = (size: number, count: number) => Math.floor((size - (count - 1) * GAP) / count);
	// Weekday and month labels only when the cells are big enough to read them against.
	const labelled = $derived(
		Math.min(fit(height - MONTH_H, 7), fit(width - DAY_W, weeksWithData)) >= 10
	);
	const gridWidth = $derived(width - (labelled ? DAY_W : 0));
	const gridHeight = $derived(height - (labelled ? MONTH_H : 0));
	/** The cell size the height allows; the width then shows as many recent weeks as fit. */
	const targetCell = $derived(Math.max(MIN_CELL, Math.min(MAX_CELL, fit(gridHeight, 7))));
	const weekCount = $derived(
		Math.max(
			1,
			Math.min(MAX_WEEKS, weeksWithData, Math.floor((gridWidth + GAP) / (targetCell + GAP)))
		)
	);
	const cell = $derived(
		Math.max(MIN_CELL, Math.min(MAX_CELL, fit(gridHeight, 7), fit(gridWidth, weekCount)))
	);
	/** Rows may stretch a little taller than the columns are wide, so the grid fills the tile. */
	const rowHeight = $derived(Math.max(cell, Math.min(fit(gridHeight, 7), Math.round(cell * 1.6))));
	const firstDay = $derived(Math.min(...points.map((p) => startOfDay(p.timestamp))));

	const monthFormat = new Intl.DateTimeFormat('en', { month: 'short' });
	/** A month label above the first week that contains the 1st (and the first column). */
	const monthLabels = $derived.by(() => {
		const labels: { week: number; label: string }[] = [];
		weeks.forEach((week, w) => {
			const first = week.find((day) => day.date.getDate() === 1 && !day.outside);
			if (!first && w > 0) return;
			const previous = labels.at(-1);
			// Too close to the previous label: a partial leading month gives way.
			if (previous && (w - previous.week) * (cell + GAP) < 26) {
				if (previous.week !== 0) return;
				labels.pop();
			}
			labels.push({ week: w, label: monthFormat.format(first?.date ?? week[0].date) });
		});
		return labels;
	});

	const byDay = $derived(new Map(points.map((p) => [dayKey(p.timestamp), p])));
	const peak = $derived(Math.max(1, ...points.map((p) => Number(p.value.value) || 0)));

	/* eslint-disable svelte/prefer-svelte-reactivity -- plain dates, local to this computation */
	/** Columns of 7 days (Sunday first), ending with the current, partial week. */
	const weeks = $derived.by(() => {
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const start = new Date(today);
		start.setDate(today.getDate() - today.getDay() - (weekCount - 1) * 7);

		return Array.from({ length: weekCount }, (_, w) =>
			Array.from({ length: 7 }, (_, d) => {
				const date = new Date(start);
				date.setDate(start.getDate() + w * 7 + d);
				return { key: dayKey(date), date, outside: date > today || date.getTime() < firstDay };
			})
		);
	});
	/* eslint-enable svelte/prefer-svelte-reactivity */

	function level(point: Point | undefined): number | null {
		const value = Number(point?.value.value) || 0;
		if (!point || value <= 0) return null;
		return LEVELS[Math.min(LEVELS.length - 1, Math.floor((value / peak) * LEVELS.length))];
	}

	function hover(key: string | null, date?: Date) {
		hovered = key;
		if (!key || !date) return onhover?.(null);
		onhover?.(
			byDay.get(key) ?? {
				timestamp: date,
				value: {
					displayValue: 'No data',
					value: 0,
					classification: ValueState.Unknown,
					tooltip: '',
					unit: ''
				}
			}
		);
	}
</script>

<div
	class={cn('flex h-full min-h-0 w-full items-end', className)}
	bind:clientWidth={width}
	bind:clientHeight={height}
	role="presentation"
	onpointerleave={() => hover(null)}
>
	{#if width && height}
		<div class="flex text-[0.6875rem]/none text-muted-foreground select-none">
			{#if labelled}
				<div
					class="flex flex-col"
					style:gap="{GAP}px"
					style:width="{DAY_W}px"
					style:padding-top="{MONTH_H}px"
				>
					{#each WEEKDAYS as day, d (d)}
						<span class="flex items-center" style:height="{rowHeight}px">{day.slice(0, 1)}</span>
					{/each}
				</div>
			{/if}
			<div class="relative" style:padding-top={labelled ? `${MONTH_H}px` : undefined}>
				{#if labelled}
					{#each monthLabels as { week, label } (week)}
						<span class="absolute top-0" style:left="{week * (cell + GAP)}px">{label}</span>
					{/each}
				{/if}
				<div class="flex" style:gap="{GAP}px">
					{#each weeks as week (week[0].key)}
						<div class="flex flex-col" style:gap="{GAP}px">
							{#each week as day (day.key)}
								{@const point = byDay.get(day.key)}
								{@const intensity = level(point)}
								<div
									data-state={point?.value.classification}
									class={cn(
										'rounded-[2px] transition-opacity duration-200 state-color',
										intensity === null ? 'bg-track' : 'bg-(--state)',
										day.outside && 'invisible',
										hovered === day.key && 'outline-1 outline-offset-1 outline-foreground/90'
									)}
									style:width="{cell}px"
									style:height="{rowHeight}px"
									style:opacity={intensity ?? 1}
									role="presentation"
									onpointerenter={() => hover(day.key, day.date)}
								></div>
							{/each}
						</div>
					{/each}
				</div>
			</div>
		</div>
	{/if}
</div>
