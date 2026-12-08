<script lang="ts">
	import Icon from '@iconify/svelte';
	import { cn } from '#lib/utils';

	let {
		icon,
		iconify,
		rounded = true,
		class: className
	}: { icon?: string; iconify?: string; rounded?: boolean; class?: string } = $props();

	let failed = $state(false);
</script>

{#if icon && !failed}
	<img
		src={icon}
		alt=""
		loading="lazy"
		decoding="async"
		onerror={() => (failed = true)}
		class={cn('shrink-0 object-contain', rounded && 'rounded-[22%]', className)}
	/>
{:else if iconify}
	<Icon icon={iconify} class={cn('shrink-0', className)} aria-hidden="true" />
{/if}
