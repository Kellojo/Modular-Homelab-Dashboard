<script lang="ts">
	let {
		url,
		blur = '2rem',
		brightness = 1
	}: { url?: string; blur?: string; brightness?: string | number } = $props();
</script>

<div
	aria-hidden="true"
	class="pointer-events-none fixed inset-0 -z-50 overflow-hidden bg-background"
>
	{#if url}
		<!-- Scaled up so the blur doesn't reveal soft, see-through edges. -->
		<div
			class="absolute -inset-[5%] bg-cover bg-center bg-no-repeat"
			style:background-image="url('{url}')"
			style:filter="blur({blur}) brightness({brightness})"
		></div>
	{:else}
		<div
			class="absolute inset-0 bg-[radial-gradient(60rem_40rem_at_15%_-10%,oklch(0.32_0.08_280/0.55),transparent_70%),radial-gradient(50rem_36rem_at_100%_10%,oklch(0.3_0.07_200/0.4),transparent_70%),radial-gradient(60rem_40rem_at_50%_120%,oklch(0.28_0.06_330/0.35),transparent_70%)]"
		></div>
	{/if}
	<!-- Darkens the edges a little so text keeps its contrast on bright images. -->
	<div
		class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,oklch(0_0_0/0.45))]"
	></div>
</div>
