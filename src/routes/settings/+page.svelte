<script lang="ts">
	import { tick } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Background from '#lib/components/Background.svelte';
	import StatusDot from '#lib/components/charts/StatusDot.svelte';
	import { formatTimeAgo, pluralize } from '#lib/format';
	import { ValueState } from '#lib/types';
	import { cn } from '#lib/utils';

	let { data, form } = $props();

	type Secret = (typeof data.used)[number];

	/** The secret whose form is being submitted, to show a pending state on its buttons. */
	let pending = $state<string | null>(null);
	/** The secret whose "Remove" asks for confirmation. */
	let confirming = $state<string | null>(null);
	/** Inputs showing their value in plain text (to check a paste). */
	const revealed = new SvelteSet<string>();

	const all = $derived([...data.used, ...data.other]);
	const setCount = $derived(all.filter((s) => s.source !== 'unset').length);
	const needed = $derived(data.used.filter((s) => s.source === 'unset'));

	const inputId = (secret: Secret) => `secret-${secret.name}`;

	function statusOf(secret: Secret) {
		if (secret.source === 'saved') return { label: 'Saved', state: ValueState.Success };
		if (secret.source === 'env') return { label: 'From environment', state: ValueState.Info };
		if (secret.used) return { label: 'Needed', state: ValueState.Warning };
		return { label: 'Not set', state: ValueState.Unknown };
	}

	/** Moves focus once the controls it was on have been swapped out. */
	async function focusById(id: string) {
		await tick();
		document.getElementById(id)?.focus();
	}

	/** Two-step remove: the confirmation replaces the button, so focus follows it. */
	function askToRemove(secret: Secret) {
		confirming = secret.name;
		focusById(`${inputId(secret)}-cancel`);
	}
	function cancelRemove(secret: Secret) {
		confirming = null;
		focusById(`${inputId(secret)}-remove`);
	}

	const submit: Parameters<typeof enhance>[1] = ({ formData }) => {
		const name = String(formData.get('name'));
		pending = name;
		return async ({ update }) => {
			await update();
			revealed.delete(name);
			confirming = null;
			pending = null;
			// The form's buttons may be gone now (e.g. after removing); continue at the input.
			focusById(`secret-${name}`);
		};
	};

	/** A stable, low-chroma tint per integration, so badges with the same letter differ. */
	// Golden-angle steps over the (fixed) alphabetical list keep neighbouring hues far apart.
	const hues = $derived(
		new Map(
			all
				.map((s) => s.plugin)
				.sort()
				.map((plugin, i) => [plugin, (25 + i * 137.508) % 360])
		)
	);

	/** Scrolls to a card's key input and focuses it (the plain anchor only scrolls). */
	function goTo(event: MouseEvent, secret: Secret) {
		const input = document.getElementById(inputId(secret));
		if (!input) return;
		event.preventDefault();
		input.scrollIntoView({ behavior: 'smooth', block: 'center' });
		input.focus({ preventScroll: true });
	}
</script>

<svelte:head>
	<title>Settings · Homelab</title>
</svelte:head>

<Background />

{#snippet header(secret: Secret, compact = false)}
	{@const status = statusOf(secret)}
	{@const hue = hues.get(secret.plugin) ?? 0}
	<span
		aria-hidden="true"
		class="flex size-9 shrink-0 items-center justify-center rounded-[22%] text-[0.9375rem] font-semibold"
		style:background-color="oklch(0.34 0.06 {hue})"
		style:color="oklch(0.9 0.06 {hue})"
	>
		{secret.plugin.charAt(0).toUpperCase()}
	</span>
	<div class="min-w-0 flex-1">
		<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
			<h3 class="font-semibold tracking-tight">{secret.plugin}</h3>
			<p
				hidden={compact}
				title={secret.source === 'saved' && secret.updatedAt
					? `Saved ${formatTimeAgo(secret.updatedAt)}`
					: undefined}
				class={cn(
					'flex items-center gap-1.5 text-xs',
					status.state === ValueState.Warning && 'font-medium text-warning',
					status.state === ValueState.Success && 'font-medium text-foreground/90',
					status.state !== ValueState.Warning &&
						status.state !== ValueState.Success &&
						'text-muted-foreground'
				)}
			>
				<StatusDot state={status.state} />
				{status.label}
			</p>
		</div>
		<p class="text-[0.8125rem] text-muted-foreground">
			{secret.label} · <code class="text-xs text-foreground/65">{secret.name}</code>
			{#if secret.source === 'saved' && secret.updatedAt && !compact}
				<span class="block whitespace-nowrap sm:inline">
					<span class="hidden sm:inline" aria-hidden="true">·&nbsp;</span>Updated {formatTimeAgo(
						secret.updatedAt
					)}
				</span>
			{/if}
		</p>
	</div>
{/snippet}

{#snippet body(secret: Secret)}
	{@const result = form?.name === secret.name ? form : null}
	{@const busy = pending === secret.name}
	{@const id = inputId(secret)}
	{@const shown = revealed.has(secret.name)}

	<p class="mt-3 text-[0.8125rem] text-fit text-muted-foreground">{secret.hint}</p>

	{#if data.readOnly}
		{#if secret.source === 'unset'}
			<p class="mt-2 text-[0.8125rem] text-muted-foreground">
				Set <code class="text-xs text-foreground/80">{secret.name}</code> in the dashboard's environment
				to enable it.
			</p>
		{/if}
	{:else}
		<form method="POST" action="?/save" use:enhance={submit} class="mt-3 flex gap-2">
			<input type="hidden" name="name" value={secret.name} />
			<label for={id} class="sr-only">{secret.plugin} {secret.label}</label>
			<div class="relative min-w-0 flex-1">
				<input
					{id}
					name="value"
					type={shown ? 'text' : 'password'}
					required
					autocomplete="off"
					spellcheck="false"
					placeholder={secret.source === 'unset'
						? `Paste the ${secret.label === 'Password' ? 'password' : 'key'}`
						: 'Paste a new key'}
					aria-invalid={result?.message ? true : undefined}
					aria-describedby="{id}-result"
					class="h-11 w-full rounded-lg bg-background/60 pr-11 pl-3 font-mono text-sm ring-1 ring-border transition-[box-shadow,background-color] outline-none placeholder:font-sans placeholder:text-subtle-foreground hover:ring-border-strong focus-visible:bg-background/85 focus-visible:ring-2 focus-visible:ring-foreground/75 aria-invalid:ring-error/70 sm:h-10"
				/>
				<button
					type="button"
					onclick={() => (shown ? revealed.delete(secret.name) : revealed.add(secret.name))}
					aria-label={shown ? 'Hide value' : 'Show value'}
					aria-pressed={shown}
					aria-controls={id}
					class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-foreground/75"
				>
					<svg viewBox="0 0 16 16" aria-hidden="true" class="size-4">
						<path
							d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8s-2.4 4.5-6.5 4.5S1.5 8 1.5 8Z"
							fill="none"
							stroke="currentColor"
							stroke-width="1.3"
							stroke-linejoin="round"
						/>
						<circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" stroke-width="1.3" />
						{#if shown}
							<path d="M2.5 13.5 13.5 2.5" stroke="currentColor" stroke-width="1.3" />
						{/if}
					</svg>
				</button>
			</div>
			<button
				type="submit"
				disabled={busy}
				class="h-11 shrink-0 rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/80 disabled:opacity-60 sm:h-10"
			>
				{busy && confirming !== secret.name ? 'Saving…' : 'Save'}
			</button>
		</form>

		<!-- Feedback and the remove action; takes no space while there's nothing to show. -->
		<div
			class={cn(
				'flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs',
				(result || secret.source === 'saved') && 'mt-1.5'
			)}
		>
			<p
				id="{id}-result"
				role="status"
				class={cn(
					'flex items-center gap-1',
					result?.message
						? 'text-error'
						: result && 'removed' in result
							? 'text-muted-foreground'
							: 'text-success'
				)}
			>
				{#if confirming === secret.name}
					<!-- The confirmation below replaces any earlier feedback. -->
				{:else if result?.message}
					{result.message}
				{:else if result && 'saved' in result}
					<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5">
						<path
							d="m3.5 8.5 3 3 6-7"
							fill="none"
							stroke="currentColor"
							stroke-width="1.6"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					</svg>
					Saved. Widgets use it on their next refresh.
				{:else if result && 'removed' in result}
					Removed.{secret.inEnv ? ' Using the environment variable again.' : ''}
				{/if}
			</p>
			{#if secret.source === 'saved'}
				{#if confirming === secret.name}
					<form
						method="POST"
						action="?/remove"
						use:enhance={submit}
						class="flex basis-full flex-wrap items-center justify-end gap-2"
					>
						<input type="hidden" name="name" value={secret.name} />
						<span class="text-muted-foreground">
							{secret.inEnv ? 'Remove it and use the environment variable?' : 'Remove this key?'}
						</span>
						<button
							id="{id}-cancel"
							type="button"
							onclick={() => cancelRemove(secret)}
							class="h-8 rounded-md px-2.5 text-foreground/80 ring-1 ring-border transition-colors hover:bg-foreground/8 focus-visible:outline-2 focus-visible:outline-foreground/75"
						>
							Cancel
						</button>
						<button
							type="submit"
							disabled={busy}
							class="h-8 rounded-md bg-error px-2.5 font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error/80 disabled:opacity-60"
						>
							{busy ? 'Removing…' : 'Remove'}
						</button>
					</form>
				{:else}
					<button
						id="{id}-remove"
						type="button"
						onclick={() => askToRemove(secret)}
						class="ml-auto h-8 rounded-md px-2 text-muted-foreground transition-colors hover:bg-error/10 hover:text-error focus-visible:outline-2 focus-visible:outline-foreground/75"
					>
						Remove saved key
					</button>
				{/if}
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet secretCard(secret: Secret)}
	{@const needs = statusOf(secret).state === ValueState.Warning}
	{@const result = form?.name === secret.name ? form : null}
	<!-- Unused integrations without a key collapse to one row; the rest are full cards. -->
	{#if !secret.used && secret.source === 'unset'}
		<li class="rounded-widget bg-card ring-1 ring-border backdrop-blur-2xl">
			<details class="group" open={!!result}>
				<summary
					class="flex cursor-pointer list-none items-center gap-3 rounded-widget p-4 transition-colors select-none hover:bg-foreground/4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground/75 sm:px-5 [&::-webkit-details-marker]:hidden"
				>
					{@render header(secret, true)}
					<span
						class="shrink-0 text-xs text-muted-foreground group-open:hidden group-hover:text-foreground/85"
					>
						{data.readOnly ? 'Details' : 'Add key'}
					</span>
					<svg
						viewBox="0 0 16 16"
						aria-hidden="true"
						class="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 group-hover:text-foreground/85"
					>
						<path
							d="m4 6 4 4 4-4"
							fill="none"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					</svg>
				</summary>
				<div class="-mt-1 px-4 pb-4 sm:px-5 sm:pb-5">
					{@render body(secret)}
				</div>
			</details>
		</li>
	{:else}
		<li
			class={cn(
				'scroll-mt-6 rounded-widget bg-card p-4 ring-1 ring-border backdrop-blur-2xl sm:p-5',
				needs && !data.readOnly && 'ring-warning/35'
			)}
		>
			<div class="flex items-start gap-3">
				{@render header(secret)}
			</div>
			{@render body(secret)}
		</li>
	{/if}
{/snippet}

{#snippet group(id: string, title: string, secrets: Secret[])}
	{#if secrets.length}
		<section aria-labelledby={id} class="flex flex-col gap-3">
			<h2 {id} class="text-sm font-medium text-muted-foreground">{title}</h2>
			<ul class="flex flex-col gap-3">
				{#each secrets as secret (secret.name)}
					{@render secretCard(secret)}
				{/each}
			</ul>
		</section>
	{/if}
{/snippet}

<main
	class="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-12 sm:px-8"
>
	<header>
		<a
			href={resolve('/')}
			class="-ml-1 inline-flex items-center gap-1 rounded-md px-1 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground/75"
		>
			<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5">
				<path
					d="M10 3.5 5.5 8l4.5 4.5"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</svg>
			Dashboard
		</a>
		<h1 class="mt-3 text-2xl font-semibold tracking-tight">Settings</h1>
		<p class="mt-1.5 text-sm text-fit text-muted-foreground">
			Keys for your integrations. A saved key overrides the environment variable of the same name
			and is write-only: you can replace or remove it, but never view it again.
		</p>
		<p class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
			<span class="text-muted-foreground">
				<span class="font-semibold text-foreground tabular-nums">{setCount}</span> of {all.length}
				keys set
			</span>
			{#if needed.length}
				{@const text = `${pluralize(needed.length, 'integration')} on your dashboard ${needed.length === 1 ? 'needs' : 'need'} a key`}
				{#if data.readOnly}
					<span class="flex items-center gap-1.5 text-warning">
						<StatusDot state={ValueState.Warning} />
						{text}
					</span>
				{:else}
					<a
						href="#{inputId(needed[0])}"
						onclick={(event) => goTo(event, needed[0])}
						class="flex items-center gap-1.5 rounded-md text-warning underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-warning/80"
					>
						<StatusDot state={ValueState.Warning} />
						{text}
					</a>
				{/if}
			{/if}
		</p>
		{#if data.readOnly}
			<p
				class="mt-4 flex items-start gap-2 rounded-lg bg-foreground/5 px-3 py-2.5 text-sm text-foreground/85 ring-1 ring-border"
				role="status"
			>
				<svg viewBox="0 0 16 16" aria-hidden="true" class="mt-0.5 size-4 shrink-0">
					<rect
						x="3"
						y="7"
						width="10"
						height="7"
						rx="1.5"
						fill="none"
						stroke="currentColor"
						stroke-width="1.4"
					/>
					<path
						d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"
						fill="none"
						stroke="currentColor"
						stroke-width="1.4"
					/>
				</svg>
				<span>
					Settings are read-only because <code>DISABLE_SETTINGS</code> is set. Keys can only be changed
					through environment variables.
				</span>
			</p>
		{/if}
	</header>

	{@render group('used-heading', 'Used on your dashboard', data.used)}
	{@render group(
		'other-heading',
		data.used.length ? 'Other integrations' : 'Integrations',
		data.other
	)}
</main>
