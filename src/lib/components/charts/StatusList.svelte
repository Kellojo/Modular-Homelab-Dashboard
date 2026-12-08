<script lang="ts">
	import type { FillDataWidgetValue } from '#lib/types';
	import StatusDot from './StatusDot.svelte';

	let { items }: { items: FillDataWidgetValue[] } = $props();

	const UNITS: Record<string, string> = {
		second: 's',
		minute: 'm',
		hour: 'h',
		day: 'd',
		week: 'w',
		month: 'mo',
		year: 'y'
	};

	/** "Exited (137) 2 hours ago" -> "Exited 2h": the tooltip's first line, compacted. */
	function shortStatus(tooltip: string): string {
		return tooltip
			.split('\n')[0]
			.replace(/\s*\([^)]*\)/g, '')
			.replace(
				/(\d+|an?) (second|minute|hour|day|week|month|year)s?( ago)?/g,
				(_, n: string, unit: string) => `${/\d/.test(n) ? n : 1}${UNITS[unit]}`
			)
			.trim();
	}
</script>

<ul
	class="@container -mx-1 scroll-fade flex h-full min-h-0 flex-col gap-0.5 overflow-y-auto px-1 py-0.5"
>
	{#each items as item, i (i)}
		<li
			class="flex min-h-6 shrink-0 items-center gap-2 rounded-md px-2 py-0.5 text-[0.8125rem] hover:bg-foreground/8"
			title={item.tooltip ? `${item.displayValue} · ${item.tooltip}` : item.displayValue}
		>
			<StatusDot state={item.classification} />
			<span class="min-w-0 flex-1 truncate text-foreground/85">{item.displayValue}</span>
			{#if item.tooltip}
				<span
					class="hidden max-w-[45%] shrink-0 truncate text-right text-xs text-muted-foreground @min-[15rem]:block"
				>
					{shortStatus(item.tooltip)}
				</span>
			{/if}
		</li>
	{/each}
</ul>
