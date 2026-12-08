<script lang="ts">
	import { onMount } from 'svelte';

	// Rendered on the client only: the server doesn't know the viewer's time zone.
	let now = $state<Date | null>(null);

	onMount(() => {
		now = new Date();
		// Tick on the minute boundary, then every minute.
		let interval: ReturnType<typeof setInterval>;
		const timeout = setTimeout(
			() => {
				now = new Date();
				interval = setInterval(() => (now = new Date()), 60_000);
			},
			60_000 - (Date.now() % 60_000)
		);
		return () => {
			clearTimeout(timeout);
			clearInterval(interval);
		};
	});

	const greeting = $derived.by(() => {
		const hour = now?.getHours() ?? 12;
		if (hour < 5) return 'Good night';
		if (hour < 12) return 'Good morning';
		if (hour < 18) return 'Good afternoon';
		return 'Good evening';
	});
</script>

<header class="flex h-24 flex-col justify-end gap-1 sm:h-28">
	{#if now}
		<p class="text-sm font-medium text-muted-foreground [text-shadow:0_1px_8px_oklch(0_0_0/0.5)]">
			{greeting} · {now.toLocaleDateString('en', {
				weekday: 'long',
				day: 'numeric',
				month: 'long'
			})}
		</p>
		<time
			datetime={now.toISOString()}
			class="text-5xl font-semibold tracking-tighter tabular-nums [text-shadow:0_2px_16px_oklch(0_0_0/0.45)] sm:text-6xl"
		>
			{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
		</time>
	{/if}
</header>
