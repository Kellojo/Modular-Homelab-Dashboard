<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>Error · Homelab</title>
</svelte:head>

<main class="grid min-h-dvh place-items-center px-6">
	<div
		class="w-full max-w-md rounded-widget bg-card p-6 ring-1 ring-border backdrop-blur-2xl"
		role="alert"
	>
		<p class="text-sm font-medium text-error">Error {page.status}</p>
		<h1 class="mt-1 text-xl font-semibold tracking-tight">The dashboard couldn't load</h1>
		<p class="mt-3 text-sm text-fit text-muted-foreground">{page.error?.message}</p>
	</div>
</main>
