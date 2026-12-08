<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils';

	let {
		width = 1,
		height = 1,
		url,
		label,
		class: className,
		children
	}: {
		width?: number;
		height?: number;
		/** Makes the whole tile a link (opens in a new tab). */
		url?: string;
		/** Accessible name of the link. */
		label?: string;
		class?: string;
		children: Snippet;
	} = $props();

	const clamp = (value: number, max: number) => Math.min(Math.max(Math.round(value) || 1, 1), max);
</script>

<svelte:element
	this={url ? 'a' : 'div'}
	href={url || undefined}
	target={url ? '_blank' : undefined}
	rel={url ? 'noopener noreferrer' : undefined}
	aria-label={url ? label : undefined}
	data-w={clamp(width, 4)}
	data-h={clamp(height, 3)}
	class={cn(
		'group/widget relative isolate flex min-w-0 flex-col overflow-hidden rounded-widget bg-card p-3',
		'shadow-[inset_0_1px_0_0_oklch(1_0_0/0.06),0_1px_2px_oklch(0_0_0/0.3),0_8px_24px_-12px_oklch(0_0_0/0.5)]',
		'ring-1 ring-border backdrop-blur-2xl backdrop-saturate-150 transition-[background-color,box-shadow,translate] duration-200',
		url &&
			'hover:-translate-y-px hover:bg-card-hover hover:ring-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/70 active:translate-y-0',
		className
	)}
>
	{@render children()}

	{#if url}
		<svg
			aria-hidden="true"
			viewBox="0 0 16 16"
			class="pointer-events-none absolute top-3 right-3 z-20 size-3.5 text-foreground/85 opacity-0 transition-opacity duration-200 group-hover/widget:opacity-100 group-focus-visible/widget:opacity-100"
		>
			<path
				d="M5.5 4.5h6v6M11.5 4.5l-7 7"
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
	{/if}
</svelte:element>
