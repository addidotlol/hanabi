<script lang="ts">
	import { resolve } from '$app/paths';

	let {
		data
	}: {
		data: {
			twitchConnected: boolean;
			titleData: { title: string; category: string };
		};
	} = $props();

	let title = $state('');
	let category = $state('');
	let hydratedTitle = $state(false);
	let saving = $state(false);
	let saveMessage = $state('');
	const overlayBasePath = resolve('/overlay');

	$effect(() => {
		if (hydratedTitle) return;
		title = data.titleData.title;
		category = data.titleData.category;
		hydratedTitle = true;
	});

	async function saveTitle(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		saveMessage = '';

		try {
			const response = await fetch('/api/overlay/title', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ title, category })
			});

			if (!response.ok) {
				throw new Error(`request failed (${response.status})`);
			}

			const body = (await response.json()) as { title: string; category: string };
			title = body.title;
			category = body.category;
			saveMessage = 'Saved.';
		} catch {
			saveMessage = 'Failed to save.';
		} finally {
			saving = false;
		}
	}

	function openDarkOverlay() {
		window.open(`${overlayBasePath}?theme=dark`, '_blank', 'noopener,noreferrer');
	}
</script>

<svelte:head>
	<title>hanabi control panel</title>
</svelte:head>

<main class="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-5 py-8 sm:px-8">
	<header class="rounded-2xl border border-border bg-card/90 p-5 shadow-sm backdrop-blur">
		<p class="text-xs font-semibold tracking-wide text-muted-foreground">Hanabi</p>
		<h1 class="mt-1 text-2xl font-semibold text-foreground sm:text-3xl">Control Panel</h1>
		<p class="mt-2 text-sm text-muted-foreground">Manage Twitch connection and overlay settings.</p>
	</header>

	<section class="grid gap-4 md:grid-cols-2">
		<article class="rounded-2xl border border-border bg-card p-5 shadow-sm">
			<p class="text-xs font-semibold tracking-wide text-muted-foreground">Twitch Status</p>
			<div class="mt-3 flex items-center gap-2">
				<span
					class="h-2.5 w-2.5 rounded-full"
					class:bg-emerald-500={data.twitchConnected}
					class:bg-amber-500={!data.twitchConnected}
				></span>
				<p class="text-sm font-medium">
					{data.twitchConnected ? 'Connected' : 'Not connected'}
				</p>
			</div>
			<div class="mt-4 flex flex-wrap gap-2">
				<a
					href={resolve('/auth/twitch')}
					class="inline-flex items-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
				>
					{data.twitchConnected ? 'Reconnect Twitch' : 'Login to Twitch'}
				</a>
				<form method="POST" action={resolve('/auth/twitch/logout')}>
					<button
						type="submit"
						class="inline-flex items-center rounded-md border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-accent"
					>
						Log Out
					</button>
				</form>
				<a
					href={resolve('/overlay')}
					target="_blank"
					rel="noreferrer"
					class="inline-flex items-center rounded-md border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-accent"
				>
					Open Overlay
				</a>
			</div>
		</article>

		<article class="rounded-2xl border border-border bg-card p-5 shadow-sm">
			<p class="text-xs font-semibold tracking-wide text-muted-foreground">Overlay Scene</p>
			<div class="mt-3 flex flex-wrap gap-2">
				<a
					href={overlayBasePath}
					target="_blank"
					rel="noreferrer"
					class="inline-flex items-center rounded-md border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-accent"
				>
					Light Theme
				</a>
				<button
					type="button"
					onclick={openDarkOverlay}
					class="inline-flex items-center rounded-md border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-accent"
				>
					Dark Theme
				</button>
			</div>
			<p class="mt-3 text-sm text-muted-foreground">
				Use the same URL in OBS browser source, then set width 1920 and height 1080.
			</p>
		</article>
	</section>

	<section class="rounded-2xl border border-border bg-card p-5 shadow-sm">
		<p class="text-xs font-semibold tracking-wide text-muted-foreground">Overlay Title</p>
		<form class="mt-4 grid gap-3" onsubmit={saveTitle}>
			<label class="grid gap-1">
				<span class="text-sm font-medium">Title</span>
				<input
					type="text"
					bind:value={title}
					class="rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
					placeholder="cozy rain day stream"
					maxlength="120"
				/>
			</label>
			<label class="grid gap-1">
				<span class="text-sm font-medium">Category</span>
				<input
					type="text"
					bind:value={category}
					class="rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
					placeholder="Just Chatting"
					maxlength="80"
				/>
			</label>
			<div class="flex items-center gap-3">
				<button
					type="submit"
					disabled={saving}
					class="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
				>
					{saving ? 'Saving...' : 'Save'}
				</button>
				{#if saveMessage}
					<p class="text-sm text-muted-foreground">{saveMessage}</p>
				{/if}
			</div>
		</form>
	</section>
</main>
