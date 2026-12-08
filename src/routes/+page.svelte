<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { applySeasonalEvents } from '#lib/client/seasonal';
	import { monitorSessionValidity } from '#lib/client/session';
	import Background from '#lib/components/Background.svelte';
	import Clock from '#lib/components/Clock.svelte';
	import DataWidget from '#lib/components/DataWidget.svelte';
	import LinkWidget from '#lib/components/LinkWidget.svelte';
	import Widget from '#lib/components/Widget.svelte';
	import WidgetSection from '#lib/components/WidgetSection.svelte';

	let { data } = $props();
	const settings = $derived(data.settings);

	onMount(() => {
		const cleanups: (() => void)[] = [];
		if (!settings.disableSessionExpirationCheck) cleanups.push(monitorSessionValidity());
		if (!settings.disableSeasonalEvents) applySeasonalEvents().then((c) => cleanups.push(c));
		return () => cleanups.forEach((cleanup) => cleanup());
	});
</script>

<svelte:head>
	<title>Homelab</title>
</svelte:head>

<Background
	url={settings.background?.url}
	blur={settings.background?.blur}
	brightness={settings.background?.brightness}
/>

<main
	class="mx-auto flex w-full max-w-336 flex-col gap-10 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-8 sm:px-8"
>
	{#if settings.showClock}
		<Clock />
	{/if}

	{#each data.sections as section, i (i)}
		<WidgetSection title={section.title}>
			{#each section.widgets as widget, j (j)}
				{#if widget.type === 'datawidget'}
					<DataWidget {widget} />
				{:else if widget.type === 'link' || widget.type === 'text'}
					<LinkWidget {widget} />
				{:else}
					<Widget width={widget.width} height={widget.height} class="ring-error/40">
						<p class="text-xs text-fit text-error">Unknown widget type "{widget.type}"</p>
					</Widget>
				{/if}
			{/each}
		</WidgetSection>
	{:else}
		<div class="mx-auto mt-16 max-w-sm text-center">
			<h1 class="text-lg font-semibold">No widgets yet</h1>
			<p class="mt-1 text-sm text-muted-foreground">
				Add widgets to the <code class="rounded bg-track px-1 py-0.5">widgets</code> list in dashboard.yaml
				and they'll show up here.
			</p>
		</div>
	{/each}

	<footer
		class="mt-auto flex items-center justify-center gap-2 pt-4 text-[0.6875rem] text-subtle-foreground/80"
	>
		<a
			href={resolve('/settings')}
			class="transition-colors hover:text-muted-foreground focus-visible:text-muted-foreground"
		>
			Settings
		</a>
		<span aria-hidden="true">·</span>
		<a
			href="https://github.com/Kellojo/Modular-Homelab-Dashboard"
			target="_blank"
			rel="noopener noreferrer"
			class="transition-colors hover:text-muted-foreground"
		>
			Modular Homelab Dashboard v{__VERSION__}
		</a>
	</footer>
</main>
