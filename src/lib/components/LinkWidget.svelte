<script lang="ts">
	import type { WidgetConfig } from '#lib/types';
	import { cn } from '#lib/utils';
	import Widget from './Widget.svelte';
	import WidgetIcon from './WidgetIcon.svelte';

	let { widget }: { widget: WidgetConfig } = $props();

	const hasIcon = $derived(!!(widget.icon || widget.iconify));
	const monogram = $derived(widget.title?.trim().charAt(0).toUpperCase());
</script>

<!--
	App-launcher layout: icon on top, text below with the full tile width to itself, so names
	wrap between words (or hyphenate) instead of being squeezed next to the icon.
-->
<!-- Plain text tiles (no url) are notes, not launchers: a quieter card and no monogram. -->
<Widget
	width={widget.width}
	height={widget.height}
	url={widget.url}
	label={widget.title}
	class={cn(!widget.url && 'bg-card/35 shadow-none backdrop-blur-md')}
>
	<div class="flex h-full min-h-0 flex-col gap-1.5">
		{#if hasIcon}
			<WidgetIcon
				icon={widget.icon}
				iconify={widget.iconify}
				rounded={widget.iconRounded ?? true}
				class="size-7 text-[1.75rem] text-foreground/90"
			/>
		{:else if widget.url && monogram}
			<span
				aria-hidden="true"
				class="flex size-7 items-center justify-center rounded-[22%] bg-foreground/10 text-sm font-semibold text-foreground/80"
			>
				{monogram}
			</span>
		{/if}

		<div class="mt-auto flex min-h-0 flex-col gap-0.5 overflow-hidden">
			{#if widget.title}
				<h3
					class={[
						'shrink-0 text-[0.9375rem]/[1.2] tracking-tight text-fit',
						widget.url ? 'font-semibold' : 'font-medium text-foreground/85',
						widget.subtitle ? 'line-clamp-2' : 'line-clamp-3'
					]}
					title={widget.title}
				>
					{widget.title}
				</h3>
			{/if}
			{#if widget.subtitle}
				<p
					class={['line-clamp-2 text-[0.8125rem]/[1.25] text-fit', 'text-muted-foreground']}
					title={widget.subtitle}
				>
					{widget.subtitle}
				</p>
			{/if}
		</div>
	</div>
</Widget>
