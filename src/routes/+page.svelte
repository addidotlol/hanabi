<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		HOTKEY_ACTIONS,
		eventToCombo,
		formatCombo,
		type HotkeyAction,
		type HotkeyBinding,
		type HotkeyConfig
	} from '$lib/hotkeys.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import {
		Sparkles,
		Tv,
		Keyboard,
		Radio,
		LogIn,
		LogOut,
		ExternalLink,
		Sun,
		Moon,
		Plus,
		Trash2,
		X,
		Type,
		Tag,
		Save,
		Loader2,
		Circle,
		Pencil,
		Download,
		Terminal,
		Music
	} from '@lucide/svelte';

	let {
		data
	}: {
		data: {
			twitchConnected: boolean;
			titleData: { title: string; category: string };
			hotkeys: HotkeyConfig;
			kanadeData: { port: number };
		};
	} = $props();

	// ── Title form state ──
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

	// ── Kanade (Now Playing) form state ──
	let kanadePort = $state(24124);
	let hydratedKanade = $state(false);
	let kanadeSaving = $state(false);
	let kanadeSaveMessage = $state('');

	$effect(() => {
		if (hydratedKanade) return;
		kanadePort = data.kanadeData.port;
		hydratedKanade = true;
	});

	async function saveKanade(event: SubmitEvent) {
		event.preventDefault();
		kanadeSaving = true;
		kanadeSaveMessage = '';

		try {
			const response = await fetch('/api/overlay/kanade', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ port: kanadePort })
			});

			if (!response.ok) {
				throw new Error(`request failed (${response.status})`);
			}

			const body = (await response.json()) as { port: number };
			kanadePort = body.port;
			kanadeSaveMessage = 'Saved.';
		} catch {
			kanadeSaveMessage = 'Failed to save.';
		} finally {
			kanadeSaving = false;
		}
	}

	// ── Hotkey configuration state ──
	let bindings: HotkeyBinding[] = $state([]);
	let serverBindings: HotkeyConfig = $state([]);
	let hydratedHotkeys = $state(false);
	let hotkeysSaving = $state(false);
	let hotkeysSaveMessage = $state('');
	let recordingIndex: number | null = $state(null);
	let recordedCombo = $state('');

	$effect(() => {
		if (hydratedHotkeys) return;
		bindings = data.hotkeys.map((b) => ({ ...b }));
		serverBindings = data.hotkeys.map((b) => ({ ...b }));
		hydratedHotkeys = true;
	});

	const hasUnsavedChanges = $derived(JSON.stringify(bindings) !== JSON.stringify(serverBindings));

	function addBinding() {
		const actions = Object.keys(HOTKEY_ACTIONS) as HotkeyAction[];
		const usedActions = new Set(bindings.map((b) => b.action));
		const nextAction = actions.find((a) => !usedActions.has(a)) ?? actions[0];

		bindings = [
			...bindings,
			{
				id: crypto.randomUUID(),
				action: nextAction,
				combo: ''
			}
		];
		hotkeysSaveMessage = '';
	}

	function removeBinding(index: number) {
		bindings = bindings.filter((_, i) => i !== index);
		if (recordingIndex === index) {
			recordingIndex = null;
			recordedCombo = '';
		} else if (recordingIndex !== null && recordingIndex > index) {
			recordingIndex--;
		}
		hotkeysSaveMessage = '';
	}

	function startRecording(index: number) {
		recordingIndex = index;
		recordedCombo = '';
	}

	function stopRecording() {
		recordingIndex = null;
		recordedCombo = '';
	}

	function handleRecordKeydown(event: KeyboardEvent) {
		if (recordingIndex === null) return;

		event.preventDefault();
		event.stopPropagation();

		const modifiers = new Set(['Control', 'Alt', 'Shift', 'Meta']);
		if (modifiers.has(event.key)) {
			recordedCombo = eventToCombo(event);
			return;
		}

		const combo = eventToCombo(event);

		if (event.key === 'Escape') {
			stopRecording();
			return;
		}

		bindings = bindings.map((b, i) => (i === recordingIndex ? { ...b, combo } : b));
		recordingIndex = null;
		recordedCombo = '';
		hotkeysSaveMessage = '';
	}

	function handleRecordKeyup() {
		if (recordingIndex !== null) {
			recordedCombo = '';
		}
	}

	function updateAction(index: number, action: string) {
		bindings = bindings.map((b, i) => (i === index ? { ...b, action: action as HotkeyAction } : b));
		hotkeysSaveMessage = '';
	}

	function clearCombo(index: number) {
		bindings = bindings.map((b, i) => (i === index ? { ...b, combo: '' } : b));
		hotkeysSaveMessage = '';
	}

	async function saveHotkeys() {
		hotkeysSaving = true;
		hotkeysSaveMessage = '';

		try {
			const response = await fetch('/api/hotkeys', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(bindings)
			});

			if (!response.ok) throw new Error(`request failed (${response.status})`);

			const saved = (await response.json()) as HotkeyConfig;
			bindings = saved.map((b) => ({ ...b }));
			serverBindings = saved.map((b) => ({ ...b }));
			hotkeysSaveMessage = 'Saved.';
		} catch {
			hotkeysSaveMessage = 'Failed to save.';
		} finally {
			hotkeysSaving = false;
		}
	}

	const actionEntries = Object.entries(HOTKEY_ACTIONS) as [HotkeyAction, string][];

	function isDuplicateCombo(index: number): boolean {
		const combo = bindings[index]?.combo;
		if (!combo) return false;
		return bindings.some((b, i) => i !== index && b.combo === combo);
	}

	const actionGroups = $derived.by(() => {
		const toggles = actionEntries.filter(([k]) => k.includes('toggle'));
		const triggers = actionEntries.filter(([k]) => k.includes('trigger'));
		return { toggles, triggers };
	});
</script>

<svelte:head>
	<title>hanabi control panel</title>
</svelte:head>

<svelte:window onkeydown={handleRecordKeydown} onkeyup={handleRecordKeyup} />

<!-- Ambient background -->
<div class="dash-bg" aria-hidden="true">
	<div class="dash-bg-grain"></div>
	<div class="dash-bg-glow dash-bg-glow-1"></div>
	<div class="dash-bg-glow dash-bg-glow-2"></div>
</div>

<main class="dash-main">
	<!-- ═══ Header ═══ -->
	<header class="dash-header">
		<div class="dash-header-icon">
			<Sparkles class="size-5" strokeWidth={1.8} />
		</div>
		<div>
			<h1 class="dash-title">
				<span class="dash-title-word">hanabi</span>
				<span class="dash-title-divider"></span>
				<span class="dash-title-sub">control panel</span>
			</h1>
			<p class="mt-1.5 text-sm text-muted-foreground">
				Manage your Twitch connection, overlay settings, and keyboard shortcuts.
			</p>
		</div>
	</header>

	<!-- ═══ Status & Scene Row ═══ -->
	<section class="dash-row">
		<!-- Twitch Status -->
		<Card.Card class="dash-card group">
			<Card.CardHeader class="pb-0">
				<div class="flex items-center gap-2">
					<div class="dash-card-icon dash-card-icon-twitch">
						<Radio class="size-3.5" strokeWidth={2.2} />
					</div>
					<Card.CardTitle class="text-sm font-semibold tracking-wide">Twitch Status</Card.CardTitle>
				</div>
				<Card.CardDescription>Manage your Twitch account connection.</Card.CardDescription>
			</Card.CardHeader>
			<Card.CardContent class="pt-0">
				<div
					class="flex items-center gap-2.5 rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5"
				>
					<span
						class="dash-status-dot"
						class:dash-status-live={data.twitchConnected}
						class:dash-status-off={!data.twitchConnected}
					></span>
					<span class="text-sm font-medium">
						{data.twitchConnected ? 'Connected' : 'Not connected'}
					</span>
				</div>
			</Card.CardContent>
			<Card.CardFooter class="flex-wrap gap-2 border-t border-border/40 pt-4">
				<Button href={resolve('/auth/twitch')} size="sm">
					<LogIn class="size-3.5" />
					{data.twitchConnected ? 'Reconnect' : 'Login to Twitch'}
				</Button>
				<form method="POST" action={resolve('/auth/twitch/logout')}>
					<Button type="submit" variant="outline" size="sm">
						<LogOut class="size-3.5" />
						Log Out
					</Button>
				</form>
			</Card.CardFooter>
		</Card.Card>

		<!-- Overlay Scene -->
		<Card.Card class="dash-card group">
			<Card.CardHeader class="pb-0">
				<div class="flex items-center gap-2">
					<div class="dash-card-icon dash-card-icon-overlay">
						<Tv class="size-3.5" strokeWidth={2.2} />
					</div>
					<Card.CardTitle class="text-sm font-semibold tracking-wide">Overlay Scene</Card.CardTitle>
				</div>
				<Card.CardDescription>Launch and preview your stream overlay.</Card.CardDescription>
			</Card.CardHeader>
			<Card.CardContent class="pt-0">
				<div class="grid grid-cols-2 gap-2">
					<Button
						href={overlayBasePath}
						variant="outline"
						size="sm"
						target="_blank"
						rel="noreferrer"
						class="dash-theme-btn group/btn"
					>
						<Sun class="size-3.5" />
						<span>Light</span>
						<ExternalLink
							class="ml-auto size-3 opacity-0 transition-opacity group-hover/btn:opacity-50"
						/>
					</Button>
					<Button
						variant="outline"
						size="sm"
						onclick={openDarkOverlay}
						class="dash-theme-btn group/btn"
					>
						<Moon class="size-3.5" />
						<span>Dark</span>
						<ExternalLink
							class="ml-auto size-3 opacity-0 transition-opacity group-hover/btn:opacity-50"
						/>
					</Button>
				</div>
			</Card.CardContent>
			<Card.CardFooter class="border-t border-border/40 pt-4">
				<p class="text-xs leading-relaxed text-muted-foreground/70">
					Use the overlay URL in OBS as a browser source at <span
						class="font-mono text-[0.6875rem] text-muted-foreground">1920 &times; 1080</span
					>.
				</p>
			</Card.CardFooter>
		</Card.Card>
	</section>

	<!-- ═══ Overlay Title ═══ -->
	<Card.Card class="dash-card">
		<Card.CardHeader>
			<div class="flex items-center gap-2">
				<div class="dash-card-icon dash-card-icon-title">
					<Pencil class="size-3.5" strokeWidth={2.2} />
				</div>
				<Card.CardTitle class="text-sm font-semibold tracking-wide">Overlay Title</Card.CardTitle>
			</div>
			<Card.CardDescription>
				Set the title and category displayed on your stream overlay.
			</Card.CardDescription>
		</Card.CardHeader>
		<Card.CardContent>
			<form class="grid gap-4" onsubmit={saveTitle}>
				<label class="dash-field">
					<span class="dash-field-label">
						<Type class="size-3 text-muted-foreground/60" />
						Title
					</span>
					<input
						type="text"
						bind:value={title}
						class="dash-input"
						placeholder="cozy rain day stream"
						maxlength="120"
					/>
				</label>
				<label class="dash-field">
					<span class="dash-field-label">
						<Tag class="size-3 text-muted-foreground/60" />
						Category
					</span>
					<input
						type="text"
						bind:value={category}
						class="dash-input"
						placeholder="Just Chatting"
						maxlength="80"
					/>
				</label>
				<div class="flex items-center gap-3 pt-1">
					<Button type="submit" size="sm" disabled={saving}>
						{#if saving}
							<Loader2 class="size-3.5 animate-spin" />
							Saving...
						{:else}
							<Save class="size-3.5" />
							Save
						{/if}
					</Button>
					{#if saveMessage}
						<p
							class="text-sm font-medium"
							class:text-emerald-600={saveMessage === 'Saved.'}
							class:text-destructive={saveMessage !== 'Saved.'}
						>
							{saveMessage}
						</p>
					{/if}
				</div>
			</form>
		</Card.CardContent>
	</Card.Card>

	<!-- ═══ Now Playing ═══ -->
	<Card.Card class="dash-card">
		<Card.CardHeader>
			<div class="flex items-center gap-2">
				<div class="dash-card-icon dash-card-icon-music">
					<Music class="size-3.5" strokeWidth={2.2} />
				</div>
				<Card.CardTitle class="text-sm font-semibold tracking-wide">Now Playing</Card.CardTitle>
			</div>
			<Card.CardDescription>
				Configure the music widget displayed on the overlay. Requires kanade running locally.
			</Card.CardDescription>
		</Card.CardHeader>
		<Card.CardContent>
			<form class="grid gap-4" onsubmit={saveKanade}>
				<label class="dash-field">
					<span class="dash-field-label">
						<Radio class="size-3 text-muted-foreground/60" />
						Port
					</span>
					<input
						type="number"
						bind:value={kanadePort}
						class="dash-input"
						placeholder="24124"
						min="1"
						max="65535"
					/>
				</label>
				<div class="flex items-center gap-3 pt-1">
					<Button type="submit" size="sm" disabled={kanadeSaving}>
						{#if kanadeSaving}
							<Loader2 class="size-3.5 animate-spin" />
							Saving...
						{:else}
							<Save class="size-3.5" />
							Save
						{/if}
					</Button>
					{#if kanadeSaveMessage}
						<p
							class="text-sm font-medium"
							class:text-emerald-600={kanadeSaveMessage === 'Saved.'}
							class:text-destructive={kanadeSaveMessage !== 'Saved.'}
						>
							{kanadeSaveMessage}
						</p>
					{/if}
				</div>
			</form>
		</Card.CardContent>
	</Card.Card>

	<!-- ═══ Hotkeys Configuration ═══ -->
	<Card.Card class="dash-card dash-card-hotkeys">
		<Card.CardHeader>
			<div class="flex items-center gap-2">
				<div class="dash-card-icon dash-card-icon-hotkeys">
					<Keyboard class="size-3.5" strokeWidth={2.2} />
				</div>
				<Card.CardTitle class="text-sm font-semibold tracking-wide">Global Hotkeys</Card.CardTitle>
			</div>
			<Card.CardAction>
				<Button variant="outline" size="sm" onclick={addBinding}>
					<Plus class="size-3.5" />
					Add
				</Button>
			</Card.CardAction>
			<Card.CardDescription
				>System-wide keyboard shortcuts for controlling the overlay.</Card.CardDescription
			>
		</Card.CardHeader>
		<Card.CardContent>
			{#if bindings.length === 0 && serverBindings.length === 0}
				<!-- Empty state -->
				<div class="dash-hk-empty">
					<div class="dash-hk-empty-icon">
						<Keyboard class="size-9" strokeWidth={1} />
					</div>
					<p class="text-sm font-medium text-muted-foreground">No hotkeys configured</p>
					<p class="text-xs text-muted-foreground/60">
						Click <strong class="font-semibold text-muted-foreground/80">Add</strong> to create your first
						shortcut.
					</p>
				</div>
			{:else}
				<!-- Column headers -->
				{#if bindings.length > 0}
					<div class="dash-hk-headers">
						<span>Action</span>
						<span>Shortcut</span>
						<span></span>
					</div>
				{/if}

				<div class="dash-hk-list">
					{#each bindings as binding, index (binding.id)}
						{@const duplicate = isDuplicateCombo(index)}
						{@const isRecording = recordingIndex === index}
						<div
							class="dash-hk-row"
							class:dash-hk-row-rec={isRecording}
							class:dash-hk-row-dup={duplicate && !isRecording}
						>
							<!-- Action -->
							<div class="min-w-0">
								<select
									class="dash-hk-select"
									value={binding.action}
									onchange={(e) => updateAction(index, (e.target as HTMLSelectElement).value)}
								>
									<optgroup label="Toggles">
										{#each actionGroups.toggles as [key, label]}
											<option value={key}>{label}</option>
										{/each}
									</optgroup>
									<optgroup label="Effects">
										{#each actionGroups.triggers as [key, label]}
											<option value={key}>{label}</option>
										{/each}
									</optgroup>
								</select>
							</div>

							<!-- Shortcut -->
							<div class="dash-hk-combo-cell">
								{#if isRecording}
									<button
										type="button"
										class="dash-hk-combo dash-hk-combo-rec"
										onclick={stopRecording}
									>
										{#if recordedCombo}
											<span class="dash-hk-combo-live">
												{formatCombo(recordedCombo)}<span class="opacity-40">...</span>
											</span>
										{:else}
											<span class="dash-hk-combo-waiting">Press a key combo</span>
										{/if}
									</button>
								{:else if binding.combo}
									<button
										type="button"
										class="dash-hk-combo dash-hk-combo-set"
										class:dash-hk-combo-warn={duplicate}
										onclick={() => startRecording(index)}
										title="Click to re-record"
									>
										<kbd class="dash-hk-kbd">{formatCombo(binding.combo)}</kbd>
										{#if duplicate}
											<span class="dash-hk-dup-badge">dup</span>
										{/if}
									</button>
									<button
										type="button"
										class="dash-hk-clear"
										onclick={() => clearCombo(index)}
										title="Clear shortcut"
										aria-label="Clear shortcut"
									>
										<X class="size-3" strokeWidth={2.5} />
									</button>
								{:else}
									<button
										type="button"
										class="dash-hk-combo dash-hk-combo-empty"
										onclick={() => startRecording(index)}
									>
										<Circle class="size-2.5 text-muted-foreground/30" />
										<span class="dash-hk-combo-ph">Record</span>
									</button>
								{/if}
							</div>

							<!-- Delete -->
							<button
								type="button"
								class="dash-hk-delete"
								onclick={() => removeBinding(index)}
								title="Remove"
								aria-label="Remove binding"
							>
								<Trash2 class="size-3.5" strokeWidth={1.8} />
							</button>
						</div>
					{/each}
				</div>

				{#if bindings.length === 0 && serverBindings.length > 0}
					<div class="dash-hk-empty" style="padding: 20px">
						<p class="text-sm text-muted-foreground">All hotkeys removed.</p>
					</div>
				{/if}
			{/if}
		</Card.CardContent>

		<!-- Footer -->
		{#if hasUnsavedChanges || hotkeysSaveMessage}
			<Card.CardFooter class="dash-hk-footer">
				{#if hasUnsavedChanges}
					<Button size="sm" disabled={hotkeysSaving} onclick={saveHotkeys}>
						{#if hotkeysSaving}
							<Loader2 class="size-3.5 animate-spin" />
							Saving
						{:else}
							<Save class="size-3.5" />
							Save Changes
						{/if}
					</Button>
				{/if}
				{#if hotkeysSaveMessage}
					<p
						class="text-sm font-medium"
						class:text-emerald-600={hotkeysSaveMessage === 'Saved.'}
						class:text-muted-foreground={hotkeysSaveMessage !== 'Saved.'}
					>
						{hotkeysSaveMessage}
					</p>
				{/if}
			</Card.CardFooter>
		{/if}
	</Card.Card>

	<!-- ═══ Companion Script ═══ -->
	{#if serverBindings.length > 0}
		<Card.Card class="dash-card dash-card-script">
			<Card.CardHeader>
				<div class="flex items-center gap-2">
					<div class="dash-card-icon dash-card-icon-script">
						<Terminal class="size-3.5" strokeWidth={2.2} />
					</div>
					<Card.CardTitle class="text-sm font-semibold tracking-wide"
						>Companion Script</Card.CardTitle
					>
				</div>
				<Card.CardDescription>
					Run this PowerShell script on your Windows host to capture system-wide hotkeys.
				</Card.CardDescription>
			</Card.CardHeader>
			<Card.CardContent>
				<div class="dash-script-body">
					<div class="dash-script-info">
						<p class="dash-script-detail">
							The script registers your configured shortcuts via <code class="dash-code"
								>RegisterHotKey</code
							>
							and sends actions to hanabi over HTTP. It auto-syncs new bindings while running.
						</p>
						<ol class="dash-script-steps">
							<li>Download the <code class="dash-code">.ps1</code> file below</li>
							<li>
								Right-click &rarr; <strong class="font-medium text-foreground/90"
									>Run with PowerShell</strong
								>
							</li>
							<li>Leave the terminal open while streaming</li>
						</ol>
					</div>
					<div class="dash-script-actions">
						<Button
							href="/api/hotkeys/script"
							size="sm"
							target="_blank"
							rel="noreferrer"
							class="dash-download-btn"
						>
							<Download class="size-3.5" />
							Download Script
						</Button>
						{#if hasUnsavedChanges}
							<p class="dash-script-warn">Save your hotkey changes first</p>
						{/if}
					</div>
				</div>
			</Card.CardContent>
		</Card.Card>
	{/if}
</main>

<style>
	/* ════════════════════════════════════════════════════════
	   Ambient background
	   ════════════════════════════════════════════════════════ */
	.dash-bg {
		position: fixed;
		inset: 0;
		z-index: -1;
		overflow: hidden;
		pointer-events: none;
	}

	.dash-bg-grain {
		position: absolute;
		inset: -50%;
		width: 200%;
		height: 200%;
		background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E");
		background-repeat: repeat;
		background-size: 256px 256px;
	}

	.dash-bg-glow {
		position: absolute;
		border-radius: 50%;
		filter: blur(100px);
		opacity: 0.35;
	}

	.dash-bg-glow-1 {
		width: 600px;
		height: 600px;
		top: -200px;
		right: -100px;
		background: oklch(from var(--primary) l c h / 0.15);
		animation: dash-float 20s ease-in-out infinite;
	}

	.dash-bg-glow-2 {
		width: 500px;
		height: 500px;
		bottom: -150px;
		left: -100px;
		background: oklch(from var(--primary) l c h / 0.08);
		animation: dash-float 25s ease-in-out infinite reverse;
	}

	@keyframes dash-float {
		0%,
		100% {
			transform: translate(0, 0) scale(1);
		}
		33% {
			transform: translate(30px, -20px) scale(1.05);
		}
		66% {
			transform: translate(-20px, 15px) scale(0.95);
		}
	}

	/* ════════════════════════════════════════════════════════
	   Main container
	   ════════════════════════════════════════════════════════ */
	.dash-main {
		margin: 0 auto;
		max-width: 56rem;
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
		padding: 2rem 1.5rem 3rem;
	}

	@media (min-width: 640px) {
		.dash-main {
			padding: 2.5rem 2rem 4rem;
		}
	}

	/* ════════════════════════════════════════════════════════
	   Header
	   ════════════════════════════════════════════════════════ */
	.dash-header {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		padding: 1.5rem 1.75rem;
		border-radius: 1rem;
		border: 1px solid oklch(from var(--border) l c h / 0.6);
		background: oklch(from var(--card) l c h / 0.85);
		backdrop-filter: blur(16px) saturate(1.4);
		box-shadow:
			0 1px 2px oklch(from var(--foreground) l c h / 0.03),
			0 4px 16px oklch(from var(--foreground) l c h / 0.04);
	}

	.dash-header-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.5rem;
		height: 2.5rem;
		flex-shrink: 0;
		border-radius: 0.625rem;
		background: oklch(from var(--primary) l c h / 0.1);
		color: var(--primary);
		margin-top: 0.125rem;
	}

	.dash-title {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.dash-title-word {
		font-size: 1.5rem;
		font-weight: 700;
		letter-spacing: -0.01em;
		color: var(--foreground);
	}

	@media (min-width: 640px) {
		.dash-title-word {
			font-size: 1.75rem;
		}
	}

	.dash-title-divider {
		width: 1px;
		height: 1.125rem;
		background: var(--border);
		flex-shrink: 0;
	}

	.dash-title-sub {
		font-size: 0.9375rem;
		font-weight: 500;
		color: var(--muted-foreground);
		letter-spacing: 0.01em;
	}

	/* ════════════════════════════════════════════════════════
	   Card grid
	   ════════════════════════════════════════════════════════ */
	.dash-row {
		display: grid;
		gap: 1.25rem;
	}

	@media (min-width: 768px) {
		.dash-row {
			grid-template-columns: 1fr 1fr;
		}
	}

	/* ════════════════════════════════════════════════════════
	   Cards
	   ════════════════════════════════════════════════════════ */
	:global(.dash-card) {
		background: oklch(from var(--card) l c h / 0.85) !important;
		backdrop-filter: blur(12px) saturate(1.3);
		border-color: oklch(from var(--border) l c h / 0.6) !important;
		box-shadow:
			0 1px 2px oklch(from var(--foreground) l c h / 0.02),
			0 2px 8px oklch(from var(--foreground) l c h / 0.03) !important;
		transition:
			box-shadow 0.25s ease,
			border-color 0.25s ease;
	}

	:global(.dash-card:hover) {
		border-color: oklch(from var(--border) l c h / 0.85) !important;
		box-shadow:
			0 1px 2px oklch(from var(--foreground) l c h / 0.03),
			0 4px 16px oklch(from var(--foreground) l c h / 0.06) !important;
	}

	/* Card icon badges */
	.dash-card-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 1.625rem;
		height: 1.625rem;
		border-radius: 0.4375rem;
		flex-shrink: 0;
	}

	.dash-card-icon-twitch {
		background: oklch(0.55 0.14 290 / 0.12);
		color: oklch(0.55 0.14 290);
	}

	.dash-card-icon-overlay {
		background: oklch(from var(--primary) l c h / 0.12);
		color: var(--primary);
	}

	.dash-card-icon-title {
		background: oklch(0.65 0.12 155 / 0.12);
		color: oklch(0.55 0.12 155);
	}

	.dash-card-icon-hotkeys {
		background: oklch(0.7 0.1 50 / 0.12);
		color: oklch(0.6 0.12 50);
	}

	.dash-card-icon-music {
		background: oklch(0.65 0.14 330 / 0.12);
		color: oklch(0.55 0.14 330);
	}

	/* Status dot */
	.dash-status-dot {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 9999px;
		flex-shrink: 0;
	}

	.dash-status-live {
		background: oklch(0.65 0.2 155);
		box-shadow: 0 0 6px oklch(0.65 0.2 155 / 0.5);
		animation: dash-pulse-dot 2s ease-in-out infinite;
	}

	.dash-status-off {
		background: oklch(0.7 0.12 60);
		box-shadow: 0 0 4px oklch(0.7 0.12 60 / 0.3);
	}

	@keyframes dash-pulse-dot {
		0%,
		100% {
			box-shadow: 0 0 6px oklch(0.65 0.2 155 / 0.5);
		}
		50% {
			box-shadow: 0 0 12px oklch(0.65 0.2 155 / 0.7);
		}
	}

	/* Theme buttons */
	:global(.dash-theme-btn) {
		justify-content: flex-start !important;
	}

	/* ════════════════════════════════════════════════════════
	   Form fields
	   ════════════════════════════════════════════════════════ */
	.dash-field {
		display: grid;
		gap: 0.375rem;
	}

	.dash-field-label {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--foreground);
	}

	.dash-input {
		padding: 0.5rem 0.75rem;
		font-size: 0.875rem;
		font-family: var(--font-sans);
		border: 1.5px solid var(--input);
		border-radius: 0.5rem;
		background: var(--background);
		color: var(--foreground);
		outline: none;
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease;
	}

	.dash-input::placeholder {
		color: var(--muted-foreground);
		opacity: 0.5;
	}

	.dash-input:focus {
		border-color: var(--ring);
		box-shadow: 0 0 0 3px oklch(from var(--ring) l c h / 0.1);
	}

	/* ════════════════════════════════════════════════════════
	   Hotkeys — Empty state
	   ════════════════════════════════════════════════════════ */
	.dash-hk-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		padding: 2.5rem 1rem;
		border: 1.5px dashed oklch(from var(--border) l c h / 0.6);
		border-radius: 0.75rem;
	}

	.dash-hk-empty-icon {
		color: var(--muted-foreground);
		opacity: 0.2;
		margin-bottom: 0.25rem;
	}

	/* ════════════════════════════════════════════════════════
	   Hotkeys — Column headers
	   ════════════════════════════════════════════════════════ */
	.dash-hk-headers {
		display: grid;
		grid-template-columns: 1fr 170px 34px;
		gap: 0.5rem;
		padding: 0 0.25rem 0.625rem;
		font-size: 0.6875rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--muted-foreground);
		opacity: 0.5;
	}

	/* ════════════════════════════════════════════════════════
	   Hotkeys — List & Rows
	   ════════════════════════════════════════════════════════ */
	.dash-hk-list {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.dash-hk-row {
		display: grid;
		grid-template-columns: 1fr 170px 34px;
		gap: 0.5rem;
		align-items: center;
		padding: 0.375rem 0.25rem;
		border-radius: 0.5rem;
		transition: background 0.12s ease;
	}

	.dash-hk-row:hover {
		background: oklch(from var(--muted) l c h / 0.4);
	}

	.dash-hk-row-rec {
		background: oklch(from var(--ring) l c h / 0.07) !important;
	}

	.dash-hk-row-dup {
		background: oklch(0.65 0.2 25 / 0.04);
	}

	/* ── Action select ── */
	.dash-hk-select {
		width: 100%;
		padding: 0.4375rem 1.75rem 0.4375rem 0.625rem;
		font-size: 0.8125rem;
		font-weight: 500;
		font-family: var(--font-sans);
		border: 1.5px solid var(--input);
		border-radius: 0.5rem;
		background: var(--background);
		color: var(--foreground);
		cursor: pointer;
		outline: none;
		appearance: none;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
		background-repeat: no-repeat;
		background-position: right 0.5rem center;
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease;
	}

	.dash-hk-select:focus {
		border-color: var(--ring);
		box-shadow: 0 0 0 2px oklch(from var(--ring) l c h / 0.1);
	}

	/* ── Combo cell ── */
	.dash-hk-combo-cell {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}

	.dash-hk-combo {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.375rem 0.625rem;
		min-height: 2.125rem;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		font-weight: 500;
		border: 1.5px solid var(--input);
		border-radius: 0.5rem;
		background: var(--background);
		color: var(--foreground);
		cursor: pointer;
		outline: none;
		transition: all 0.12s ease;
		white-space: nowrap;
		flex: 1;
		min-width: 0;
	}

	.dash-hk-combo:hover {
		border-color: oklch(from var(--ring) l c h / 0.5);
	}

	/* Recording */
	.dash-hk-combo-rec {
		border-color: var(--ring);
		box-shadow: 0 0 0 3px oklch(from var(--ring) l c h / 0.12);
		background: oklch(from var(--ring) l c h / 0.05);
	}

	.dash-hk-combo-waiting {
		animation: dash-pulse 1.4s ease-in-out infinite;
		color: var(--ring);
		font-family: var(--font-sans);
		font-size: 0.75rem;
		font-weight: 500;
	}

	.dash-hk-combo-live {
		color: var(--ring);
		font-weight: 600;
	}

	@keyframes dash-pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.3;
		}
	}

	/* Empty combo */
	.dash-hk-combo-empty {
		border-style: dashed;
		border-color: oklch(from var(--border) l c h / 0.6);
	}

	.dash-hk-combo-ph {
		opacity: 0.4;
		font-family: var(--font-sans);
		font-size: 0.75rem;
	}

	/* Set combo */
	.dash-hk-combo-set {
		flex: 0 1 auto;
	}

	.dash-hk-combo-warn {
		border-color: oklch(0.72 0.16 40);
	}

	.dash-hk-kbd {
		display: inline-flex;
		align-items: center;
		gap: 0.1875rem;
		padding: 0.125rem 0.375rem;
		background: var(--muted);
		border-radius: 0.25rem;
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		letter-spacing: 0.02em;
		line-height: 1.5;
	}

	.dash-hk-dup-badge {
		font-size: 0.5625rem;
		font-family: var(--font-sans);
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: oklch(0.72 0.16 40);
		padding: 0 0.25rem;
		border-radius: 0.1875rem;
		background: oklch(0.72 0.16 40 / 0.1);
		line-height: 1.6;
	}

	/* Clear button */
	.dash-hk-clear {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.375rem;
		height: 1.375rem;
		border-radius: 0.3125rem;
		border: none;
		background: transparent;
		color: var(--muted-foreground);
		opacity: 0;
		cursor: pointer;
		transition: all 0.12s ease;
		flex-shrink: 0;
	}

	.dash-hk-row:hover .dash-hk-clear {
		opacity: 0.5;
	}

	.dash-hk-clear:hover {
		opacity: 1 !important;
		background: oklch(0.65 0.2 25 / 0.1);
		color: oklch(0.65 0.2 25);
	}

	/* Delete button */
	.dash-hk-delete {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.125rem;
		height: 2.125rem;
		border-radius: 0.375rem;
		border: none;
		background: transparent;
		color: var(--muted-foreground);
		opacity: 0;
		cursor: pointer;
		transition: all 0.12s ease;
	}

	.dash-hk-row:hover .dash-hk-delete {
		opacity: 0.45;
	}

	.dash-hk-delete:hover {
		opacity: 1 !important;
		background: oklch(0.65 0.2 25 / 0.1);
		color: oklch(0.65 0.2 25);
	}

	/* Footer */
	:global(.dash-hk-footer) {
		gap: 0.75rem !important;
		padding-top: 1.25rem !important;
		border-top: 1px solid oklch(from var(--border) l c h / 0.5) !important;
		background: oklch(from var(--muted) l c h / 0.25) !important;
	}

	/* ════════════════════════════════════════════════════════
	   Companion Script card
	   ════════════════════════════════════════════════════════ */
	.dash-card-icon-script {
		background: oklch(0.6 0.14 240 / 0.12);
		color: oklch(0.55 0.14 240);
	}

	.dash-script-body {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.dash-script-info {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.dash-script-detail {
		font-size: 0.8125rem;
		line-height: 1.6;
		color: var(--muted-foreground);
	}

	.dash-code {
		display: inline;
		padding: 0.0625rem 0.3125rem;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		font-weight: 500;
		background: oklch(from var(--muted) l c h / 0.6);
		border: 1px solid oklch(from var(--border) l c h / 0.5);
		border-radius: 0.25rem;
		color: var(--foreground);
	}

	.dash-script-steps {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding-left: 1.25rem;
		list-style: decimal;
		font-size: 0.8125rem;
		line-height: 1.7;
		color: var(--muted-foreground);
	}

	.dash-script-steps li::marker {
		color: oklch(from var(--muted-foreground) l c h / 0.4);
		font-size: 0.75rem;
		font-weight: 600;
	}

	.dash-script-actions {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	:global(.dash-download-btn) {
		gap: 0.375rem !important;
	}

	.dash-script-warn {
		font-size: 0.75rem;
		font-weight: 500;
		color: oklch(0.72 0.16 40);
	}
</style>
