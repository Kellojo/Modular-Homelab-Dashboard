<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title?: string; children: Snippet } = $props();
</script>

<section class="widget-section" aria-label={title}>
	{#if title}
		<h2
			class="mb-3 line-clamp-2 text-xl/tight font-semibold tracking-tight text-fit text-foreground/95 [text-shadow:0_1px_8px_oklch(0_0_0/0.5)]"
		>
			{title}
		</h2>
	{/if}
	<div class="widget-grid">
		{@render children()}
	</div>
</section>
