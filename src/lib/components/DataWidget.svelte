<script lang="ts">
	import { WidgetData } from '#lib/client/widget-data.svelte';
	import { formatDate, formatTime, formatTimeAgo } from '#lib/format';
	import {
		getWidgetDataUrl,
		ValueState,
		type DataWidgetResponseHistoryPoint,
		type FillDataWidgetValue,
		type ListDataWidgetValue,
		type WidgetConfig
	} from '#lib/types';
	import { cn } from '#lib/utils';
	import BarChart from './charts/BarChart.svelte';
	import FillLevel from './charts/FillLevel.svelte';
	import Heatmap from './charts/Heatmap.svelte';
	import LineChart from './charts/LineChart.svelte';
	import ProgressBar from './charts/ProgressBar.svelte';
	import StatusDot from './charts/StatusDot.svelte';
	import StatusList from './charts/StatusList.svelte';
	import Widget from './Widget.svelte';
	import WidgetIcon from './WidgetIcon.svelte';

	type Point = DataWidgetResponseHistoryPoint<FillDataWidgetValue>;

	let { widget }: { widget: WidgetConfig } = $props();

	const SUBTYPES = [
		'text',
		'fill',
		'progressbar',
		'line',
		'bar',
		'statushistory',
		'heatmap',
		'list'
	];
	const subtype = $derived(widget.subtype ?? 'text');

	// The endpoint is fixed for the widget's lifetime (the config only changes on reload).
	// svelte-ignore state_referenced_locally
	const source = new WidgetData<FillDataWidgetValue | ListDataWidgetValue>(
		getWidgetDataUrl(widget.datasource ?? '', widget.datapoint ?? '', widget.datafilters),
		widget.refreshInterval
	);
	$effect(() => (isMissingConfig ? undefined : source.start()));

	let hovered = $state<Point | null>(null);
	const sethovered = (point: Point | null) => (hovered = point);

	const current = $derived(source.data?.current as FillDataWidgetValue | undefined);
	const list = $derived(source.data?.current as ListDataWidgetValue | undefined);
	const history = $derived((source.data?.history ?? []) as Point[]);
	const status = $derived(
		source.error ? ValueState.Error : (current?.classification ?? ValueState.Unknown)
	);
	const value = $derived(
		hovered?.value.displayValue ?? (widget.subtitle || current?.displayValue || '–')
	);
	const percent = $derived.by(() => {
		if (!current) return 0;
		const { value, min = 0, max = 100 } = current;
		return Math.min(Math.max(((Number(value) - min) / (max - min || 1)) * 100, 0), 100);
	});
	const hoveredLabel = $derived(
		hovered &&
			(subtype === 'heatmap' ? formatDate(hovered.timestamp) : formatTime(hovered.timestamp))
	);

	const isMissingConfig = $derived(!widget.datasource || !widget.datapoint);
	/** Value anchored to the bottom of the tile (with the progress bar right under it). */
	/** A list that loaded fine but has nothing in it gets an empty state instead of a value. */
	const isEmptyList = $derived(subtype === 'list' && !!list && !list.items?.length);
	const isTall = $derived((widget.height ?? 1) > 1);
	const checkedTitle = $derived(
		source.updatedAt ? new Date(source.updatedAt).toLocaleString() : undefined
	);
	const checkedLabel = $derived.by(() => {
		if (!source.updatedAt) return null;
		return Date.now() - source.updatedAt < 60_000
			? 'Checked just now'
			: `Checked ${formatTimeAgo(source.updatedAt)}`;
	});

	const isStandalone = $derived(
		['text', 'fill', 'progressbar'].includes(subtype) ||
			// An empty one-row list has no rows to make room for: anchor it like a value.
			(isEmptyList && !isTall)
	);
	/** "81 °C" -> ["81", "°C"]: the unit is set lighter than the number. */
	const unitSplit = $derived(value.match(/^([-+]?\d[\d.,]*)\s?([^\d\s][^\d]{0,11})$/)?.slice(1));
	const UNIT = 'ml-[0.15em] font-medium text-muted-foreground';

	/** Short, readable reasons for common failures; the full message stays in the tooltip. */
	const REASONS: [RegExp, string][] = [
		[/ECONNREFUSED/, 'Connection refused'],
		[/ETIMEDOUT|timed? ?out|aborted/i, 'Timed out'],
		[/ENOTFOUND|EAI_AGAIN/, 'Host not found'],
		[/\b40[13]\b|unauthori[sz]ed|forbidden/i, 'Check the API key'],
		[/certificate|self[- ]signed|TLS/i, 'Certificate error']
	];
	const problem = $derived.by(() => {
		if (isMissingConfig) return { label: 'Not set up', reason: 'Missing datasource' };
		if (!SUBTYPES.includes(subtype))
			return { label: 'Not set up', reason: `Unknown subtype "${subtype}"` };
		if (!source.error || source.data) return null;
		const short = REASONS.find(([pattern]) => pattern.test(source.error!))?.[1];
		return { label: 'Unavailable', reason: short ?? source.error, detail: source.error };
	});

	const hasIcon = $derived(!!(widget.icon || widget.iconify));
	const showDot = $derived(!source.loading && subtype !== 'list');
	const STATUS_TEXT: Record<string, string> = {
		[ValueState.Success]: 'OK',
		[ValueState.Warning]: 'Warning',
		[ValueState.Error]: 'Error',
		[ValueState.Unknown]: 'Unknown'
	};
</script>

<Widget
	width={widget.width}
	height={widget.height}
	url={widget.url || current?.url || list?.url}
	label={widget.title}
>
	{#if subtype === 'fill' && current}
		<FillLevel {percent} state={status} />
	{/if}

	<header
		class={cn('flex h-5 min-w-0 items-center gap-1.5', (widget.url || current?.url) && 'pr-4')}
	>
		<!-- The status dot sits on the icon's corner, so the title keeps the header's width. -->
		{#if hasIcon}
			<span class="relative flex shrink-0">
				<WidgetIcon
					icon={widget.icon}
					iconify={widget.iconify}
					rounded={widget.iconRounded ?? true}
					class="size-4.5 text-[1.125rem] text-foreground/85"
				/>
				{#if hasIcon && showDot}
					<span
						class="absolute -right-0.5 -bottom-0.5 flex rounded-full ring-2 ring-[oklch(0.2_0.003_60)]"
					>
						<StatusDot state={status} pulse={status === ValueState.Error} class="size-1.75" />
					</span>
				{/if}
			</span>
		{/if}
		{#if !hasIcon && showDot}
			<StatusDot state={status} pulse={status === ValueState.Error} />
		{/if}
		<h3
			class="min-w-0 truncate text-[0.8125rem] font-medium text-muted-foreground"
			title={widget.title}
		>
			{widget.title}
		</h3>
		{#if showDot}
			<span class="sr-only">({STATUS_TEXT[status] ?? status})</span>
		{/if}
	</header>

	{#if problem}
		<div role="status" class="mt-auto min-w-0" title={problem.detail}>
			<p class="flex items-center gap-1.5 text-[0.9375rem] font-medium text-muted-foreground">
				<svg
					viewBox="0 0 16 16"
					aria-hidden="true"
					class={cn(
						'size-3.5 shrink-0',
						problem.label === 'Not set up' ? 'text-warning' : 'text-error'
					)}
				>
					<path
						d="M8 1.75 15 14.25H1L8 1.75ZM8 6.5v3.25M8 11.9v.1"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
				{problem.label}
			</p>
			<p class="mt-0.5 truncate text-xs text-foreground/75">
				{problem.reason}
			</p>
		</div>
	{:else}
		<div
			class={cn(
				'flex min-h-0 flex-col',
				isStandalone ? 'mt-auto' : 'mt-1',
				subtype === 'progressbar' && 'flex-row items-baseline justify-between gap-2'
			)}
		>
			{#if source.loading}
				<div
					class={cn('skeleton rounded-md', isStandalone ? 'my-0.5 h-5 w-3/4' : 'my-1 h-4 w-3/5')}
				></div>
			{:else if isEmptyList && isTall}
				<!-- Tall tiles show a centred empty state where the rows would be (below). -->
			{:else if isEmptyList}
				<p
					class="line-clamp-2 min-w-0 text-[1.0625rem]/[1.25] font-semibold tracking-tight text-fit text-foreground/80"
				>
					{list?.displayValue || 'Nothing here'}
				</p>
				{#if checkedLabel}
					<p class="mt-0.5 truncate text-xs text-muted-foreground" title={checkedTitle}>
						{checkedLabel}
					</p>
				{/if}
			{:else}
				<p
					class={cn(
						'line-clamp-2 font-semibold tracking-tight text-fit tabular-nums',
						subtype === 'fill' && '[text-shadow:0_1px_8px_oklch(0_0_0/0.45)]',
						isStandalone
							? value.length > 14
								? 'text-base/tight'
								: 'text-xl/tight'
							: 'text-[1.0625rem]/[1.25]'
					)}
					title={hovered?.value.tooltip || current?.tooltip || value}
				>
					{#if unitSplit}
						{unitSplit[0]}<span class={UNIT}>{unitSplit[1]}</span>
					{:else}
						{value}
					{/if}
					{#if hoveredLabel}
						<span class="ml-1 text-xs font-normal text-subtle-foreground">{hoveredLabel}</span>
					{/if}
				</p>
				{#if subtype === 'progressbar' && current && !hovered}
					<span class="shrink-0 text-sm font-medium text-muted-foreground tabular-nums">
						{Math.round(percent)}%
					</span>
				{/if}
			{/if}
		</div>

		{#if source.loading && !isStandalone}
			<div
				class={cn(
					'skeleton rounded-md',
					subtype === 'statushistory' ? 'mt-auto h-7' : 'mt-2 min-h-4 flex-1'
				)}
			></div>
		{:else if source.data}
			{#if subtype === 'progressbar'}
				<div class="pt-2">
					<ProgressBar {percent} state={status} label={current?.tooltip} />
				</div>
			{:else if subtype === 'line'}
				<LineChart
					class="-mx-3 mt-2 -mb-3 w-auto! flex-1"
					points={history}
					gradient={current?.gradient}
					onhover={sethovered}
				/>
			{:else if subtype === 'bar'}
				<BarChart
					class="mt-2 flex-1"
					points={history}
					min={widget.minValue}
					max={widget.maxValue}
					timeline
					onhover={sethovered}
				/>
			{:else if subtype === 'statushistory'}
				<div class="mt-auto">
					<BarChart class="h-7" points={history} uniform timeline onhover={sethovered} />
				</div>
			{:else if subtype === 'heatmap'}
				<Heatmap class="mt-2 flex-1" points={history} onhover={sethovered} />
			{:else if isEmptyList && isTall}
				<div
					class="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-3 text-center"
				>
					<span
						aria-hidden="true"
						class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-foreground/6 ring-1 ring-border"
					>
						{#if hasIcon}
							<WidgetIcon
								icon={widget.icon}
								iconify={widget.iconify}
								rounded={widget.iconRounded ?? true}
								class="size-6 text-[1.5rem] text-muted-foreground opacity-75 grayscale-[30%]"
							/>
						{:else}
							<svg viewBox="0 0 16 16" class="size-6 text-muted-foreground">
								<path
									d="M2.5 4.75 8 2l5.5 2.75v6.5L8 14l-5.5-2.75v-6.5ZM2.5 4.75 8 7.5l5.5-2.75M8 7.5V14"
									fill="none"
									stroke="currentColor"
									stroke-width="1.1"
									stroke-linejoin="round"
								/>
							</svg>
						{/if}
					</span>
					<div class="min-w-0">
						<p class="text-[0.9375rem] font-semibold tracking-tight text-fit text-foreground/90">
							{list?.displayValue || 'Nothing here'}
						</p>
						<p
							class="mx-auto mt-1 max-w-[30ch] text-[0.8125rem] text-balance text-muted-foreground"
						>
							{list?.emptyHint ?? 'Items will show up here.'}
						</p>
					</div>
				</div>
				{#if checkedLabel}
					<p class="text-center text-[0.6875rem] text-subtle-foreground" title={checkedTitle}>
						{checkedLabel}
					</p>
				{/if}
			{:else if subtype === 'list' && list?.items}
				<div class="mt-2 min-h-0 flex-1">
					<StatusList items={list.items} />
				</div>
			{/if}
		{/if}
	{/if}
</Widget>
