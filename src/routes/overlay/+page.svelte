<script lang="ts">
	/**
	 * Stream Overlay - "Cumulus" v7
	 *
	 * Layout:
	 *   Top-left: tilted title cloud-pill
	 *   Top-center: event alerts (follow/sub/raid/cheer) — all drop from top
	 *   Full-screen: particle effects layer triggered by events
	 *   Right side (top): events ticker (scattered cards)
	 *   Right side (below): chat bubbles
	 *   Bottom-left: VTuber avatar via Fuse (WebRTC + WebGL alpha compositing)
	 *   Background: subtle angled rain
	 *
	 * Theme: /overlay?theme=light (default) or /overlay?theme=dark
	 */
	import {
		RainEffect,
		TitleBar,
		StreamChat,
		EventsTicker,
		EventAlert,
		ScreenEffects,
		FuseAvatar,
		StartingSoon,
		BeRightBack,
		BlurBackground,
		CurrentlyPlaying
	} from '$lib/components/overlay';
	import type { HotkeyAction } from '$lib/hotkeys.js';

	type OverlayAlertType = 'follow' | 'sub' | 'raid' | 'cheer';
	type OverlayTickerEvent =
		| { id: string; type: 'follow'; displayName: string }
		| { id: string; type: 'subscription'; displayName: string; months?: number; isGift?: boolean }
		| { id: string; type: 'raid'; displayName: string; viewers: number }
		| { id: string; type: 'chat.message'; displayName: string };

	interface IncomingChatEvent {
		type: 'chat.message';
		data: {
			id: string;
			displayName: string;
			color?: string;
			message: string;
			bttvEmotes?: Array<{ id: string; name: string; start: number; end: number; url: string }>;
			seventvEmotes?: Array<{ id: string; name: string; start: number; end: number; url: string }>;
			badges: Array<{ id: string; version: string }>;
		};
	}

	interface IncomingFollowEvent {
		type: 'follow';
		data: {
			userId: string;
			userDisplayName: string;
		};
	}

	interface IncomingSubEvent {
		type: 'subscription';
		data: {
			userId: string;
			userDisplayName: string;
			cumulativeMonths?: number;
			durationMonths?: number;
			isGift: boolean;
		};
	}

	interface IncomingRaidEvent {
		type: 'raid';
		data: {
			raiderUserId: string;
			raiderDisplayName: string;
			viewers: number;
		};
	}

	interface IncomingCheerEvent {
		type: 'cheer';
		data: {
			userId: string;
			userDisplayName: string;
			bits: number;
		};
	}

	let {
		data
	}: {
		data: {
			theme: 'dark' | 'light';
			titleData?: { title: string; category: string };
			kanadeData?: { port: number };
		};
	} = $props();
	const theme = $derived(data.theme);

	let titleText = $state('cozy rain day stream');
	let categoryText = $state('Just Chatting');
	let didHydrateTitle = $state(false);
	let mockMode = $state(false);

	let screenEffects: ReturnType<typeof ScreenEffects> | undefined = $state();
	let latestAlert: {
		id: string;
		type: OverlayAlertType;
		username: string;
		detail?: string;
	} | null = $state(null);
	let latestTickerEvent: OverlayTickerEvent | null = $state(null);
	let latestChatMessage: {
		id: string;
		displayName: string;
		color?: string;
		message: string;
		bttvEmotes?: Array<{ id: string; name: string; start: number; end: number; url: string }>;
		seventvEmotes?: Array<{ id: string; name: string; start: number; end: number; url: string }>;
		badges: Array<{ id: string; version?: string }>;
	} | null = $state(null);
	let tickerHasFollow = $state(false);
	let tickerHasSub = $state(false);
	let tickerHasRaid = $state(false);
	let tickerHasChat = $state(false);
	let avatarVisible = $state(true);

	// ── Hotkey-controlled visibility toggles ──
	let chatVisible = $state(true);
	let eventsVisible = $state(true);
	let rainVisible = $state(true);
	let titleVisible = $state(true);
	let startingSoonVisible = $state(false);
	let brbVisible = $state(false);
	let blurVisible = $state(false);
	let nowPlayingVisible = $state(true);
	const kanadeUrl = $derived(`http://localhost:${data.kanadeData?.port ?? 24124}`);

	const hasEventsSection = $derived(
		eventsVisible && (mockMode || tickerHasFollow || tickerHasSub || tickerHasRaid || tickerHasChat)
	);

	function handleEffect(type: 'follow' | 'sub' | 'raid' | 'cheer') {
		screenEffects?.trigger(type);
	}

	function handleMockToggle() {
		mockMode = !mockMode;
	}

	function hideAvatar() {
		avatarVisible = false;
	}

	function showAvatar() {
		avatarVisible = true;
	}

	function handleAvatarPlaceholderKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			showAvatar();
		}
	}

	$effect(() => {
		if (didHydrateTitle || !data.titleData) return;
		titleText = data.titleData.title;
		categoryText = data.titleData.category;
		didHydrateTitle = true;
	});

	function parseEvent<T>(event: MessageEvent<string>): T | null {
		try {
			return JSON.parse(event.data) as T;
		} catch {
			return null;
		}
	}

	// ── Hotkey action handler (triggered via SSE from server) ──
	function executeAction(action: HotkeyAction) {
		switch (action) {
			case 'overlay.toggle-chat':
				chatVisible = !chatVisible;
				break;
			case 'overlay.toggle-events':
				eventsVisible = !eventsVisible;
				break;
			case 'overlay.toggle-avatar':
				avatarVisible = !avatarVisible;
				break;
			case 'overlay.toggle-rain':
				rainVisible = !rainVisible;
				break;
			case 'overlay.toggle-title':
				titleVisible = !titleVisible;
				break;
			case 'overlay.trigger-follow-effect':
				screenEffects?.trigger('follow');
				break;
			case 'overlay.trigger-sub-effect':
				screenEffects?.trigger('sub');
				break;
			case 'overlay.trigger-raid-effect':
				screenEffects?.trigger('raid');
				break;
			case 'overlay.trigger-cheer-effect':
				screenEffects?.trigger('cheer');
				break;
			case 'overlay.toggle-mock-mode':
				mockMode = !mockMode;
				break;
			case 'overlay.toggle-starting-soon':
				startingSoonVisible = !startingSoonVisible;
				// Hide avatar (model stream) when starting soon is active
				if (startingSoonVisible) avatarVisible = false;
				else avatarVisible = true;
				break;
			case 'overlay.toggle-brb':
				brbVisible = !brbVisible;
				// Hide avatar when BRB is active
				if (brbVisible) avatarVisible = false;
				else avatarVisible = true;
				break;
			case 'overlay.toggle-blur':
				blurVisible = !blurVisible;
				break;
			case 'overlay.toggle-now-playing':
				nowPlayingVisible = !nowPlayingVisible;
				break;
		}
	}

	$effect(() => {
		const source = new EventSource('/api/events');

		const onFollow = (event: MessageEvent<string>) => {
			if (mockMode) return;
			const payload = parseEvent<IncomingFollowEvent>(event);
			if (!payload) return;

			const id = `follow-${payload.data.userId}-${Date.now()}`;
			tickerHasFollow = true;
			latestAlert = { id, type: 'follow', username: payload.data.userDisplayName };
			latestTickerEvent = { id, type: 'follow', displayName: payload.data.userDisplayName };
		};

		const onSub = (event: MessageEvent<string>) => {
			if (mockMode) return;
			const payload = parseEvent<IncomingSubEvent>(event);
			if (!payload) return;

			const months = payload.data.cumulativeMonths ?? payload.data.durationMonths;
			const detail = payload.data.isGift
				? 'gifted sub'
				: months && months > 1
					? `${months} month resub`
					: 'new sub!';

			const id = `sub-${payload.data.userId}-${Date.now()}`;
			tickerHasSub = true;
			latestAlert = { id, type: 'sub', username: payload.data.userDisplayName, detail };
			latestTickerEvent = {
				id,
				type: 'subscription',
				displayName: payload.data.userDisplayName,
				months,
				isGift: payload.data.isGift
			};
		};

		const onRaid = (event: MessageEvent<string>) => {
			if (mockMode) return;
			const payload = parseEvent<IncomingRaidEvent>(event);
			if (!payload) return;

			const id = `raid-${payload.data.raiderUserId}-${Date.now()}`;
			tickerHasRaid = true;
			latestAlert = {
				id,
				type: 'raid',
				username: payload.data.raiderDisplayName,
				detail: `${payload.data.viewers} viewers`
			};
			latestTickerEvent = {
				id,
				type: 'raid',
				displayName: payload.data.raiderDisplayName,
				viewers: payload.data.viewers
			};
		};

		const onCheer = (event: MessageEvent<string>) => {
			if (mockMode) return;
			const payload = parseEvent<IncomingCheerEvent>(event);
			if (!payload) return;

			const id = `cheer-${payload.data.userId}-${Date.now()}`;
			latestAlert = {
				id,
				type: 'cheer',
				username: payload.data.userDisplayName,
				detail: `${payload.data.bits} bits`
			};
		};

		const onChat = (event: MessageEvent<string>) => {
			if (mockMode) return;
			const payload = parseEvent<IncomingChatEvent>(event);
			if (!payload) return;

			latestChatMessage = {
				id: payload.data.id,
				displayName: payload.data.displayName,
				color: payload.data.color,
				message: payload.data.message,
				bttvEmotes: payload.data.bttvEmotes,
				seventvEmotes: payload.data.seventvEmotes,
				badges: payload.data.badges
			};
			tickerHasChat = true;

			latestTickerEvent = {
				id: `chat-${payload.data.id}`,
				type: 'chat.message',
				displayName: payload.data.displayName
			};
		};

		// Hotkey actions arrive via SSE from the server-side global listener
		const onHotkeyAction = (event: MessageEvent<string>) => {
			const payload = parseEvent<{ action: HotkeyAction }>(event);
			if (!payload?.action) return;
			executeAction(payload.action);
		};

		source.addEventListener('follow', onFollow as EventListener);
		source.addEventListener('subscription', onSub as EventListener);
		source.addEventListener('raid', onRaid as EventListener);
		source.addEventListener('cheer', onCheer as EventListener);
		source.addEventListener('chat.message', onChat as EventListener);
		source.addEventListener('hotkey.action', onHotkeyAction as EventListener);

		return () => {
			source.close();
		};
	});

	async function handleTitleUpdate(updated: { title: string; category: string }) {
		titleText = updated.title;
		categoryText = updated.category;

		await fetch('/api/overlay/title', {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(updated)
		});
	}
</script>

<svelte:head>
	<title>hanabi overlay</title>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Quicksand:wght@300;400;500;600;700&display=swap"
		rel="stylesheet"
	/>
	<style>
		html,
		body {
			background: transparent !important;
			overflow: hidden !important;
			margin: 0 !important;
			padding: 0 !important;
		}
	</style>
</svelte:head>

<div class="overlay" class:dark={theme === 'dark'}>
	<!-- ═══ Full-screen state overlays ═══ -->
	<StartingSoon visible={startingSoonVisible} />
	<BeRightBack visible={brbVisible} />
	<BlurBackground visible={blurVisible} />

	{#if rainVisible}
		<RainEffect count={25} />
	{/if}

	<!-- ═══ Decorative corner elements (avatar-themed) ═══ -->
	<div class="corner-decor bottom-right" aria-hidden="true">
		<svg width="60" height="60" viewBox="0 0 60 60" fill="none" opacity="0.05">
			<!-- Raindrops cluster -->
			<path d="M20 5 C20 5 28 18 20 28 C12 18 20 5 20 5Z" fill="var(--overlay-bow, currentColor)" />
			<path
				d="M40 15 C40 15 46 24 40 31 C34 24 40 15 40 15Z"
				fill="var(--overlay-mint, currentColor)"
			/>
			<path
				d="M15 30 C15 30 20 38 15 44 C10 38 15 30 15 30Z"
				fill="var(--overlay-bow, currentColor)"
			/>
		</svg>
	</div>
	<div class="corner-decor bottom-left-decor" aria-hidden="true">
		<svg width="50" height="50" viewBox="0 0 50 50" fill="none" opacity="0.05">
			<!-- Star cluster (hair clips) -->
			<path
				d="M15 5 L17 11 L23 11.5 L18.5 15 L20 21 L15 17.5 L10 21 L11.5 15 L7 11.5 L13 11Z"
				fill="var(--overlay-mint, currentColor)"
			/>
			<path
				d="M35 20 L36.5 24 L41 24.3 L37.5 27 L38.5 31 L35 28.5 L31.5 31 L32.5 27 L29 24.3 L33.5 24Z"
				fill="var(--overlay-blush, currentColor)"
			/>
		</svg>
	</div>

	<!-- ═══ Full-screen effects (behind alerts, above rain) ═══ -->
	<ScreenEffects bind:this={screenEffects} />

	<!-- ═══ VTuber Avatar (bottom-left, anchored to floor) ═══ -->
	{#if avatarVisible}
		<button
			class="pos-avatar avatar-hitbox"
			type="button"
			onclick={hideAvatar}
			title="Click to hide avatar layer"
			aria-label="Hide avatar layer"
		>
			<FuseAvatar url="http://localhost:9090" scale={0.65} showStatus={true} />
		</button>
	{:else}
		<div
			class="pos-avatar avatar-placeholder"
			role="button"
			tabindex="0"
			title="Click empty space to show avatar layer"
			onclick={showAvatar}
			onkeydown={handleAvatarPlaceholderKeydown}
		></div>
	{/if}

	<!-- ═══ Title (top-left) ═══ -->
	{#if titleVisible}
		<div class="pos-title">
			<TitleBar
				title={titleText}
				category={categoryText}
				onupdate={handleTitleUpdate}
				onmocktoggle={handleMockToggle}
			/>
		</div>
	{/if}

	<!-- ═══ Event Alerts (top-center, drops from top) ═══ -->
	<div class="pos-alerts">
		<EventAlert oneffect={handleEffect} {mockMode} liveAlert={latestAlert} />
	</div>

	<!-- ═══ Now Playing (bottom-center) ═══ -->
	<div class="pos-now-playing">
		<CurrentlyPlaying url={kanadeUrl} visible={nowPlayingVisible} />
	</div>

	<!-- ═══ Right column: events + chat ═══ -->
	<div class="right-col">
		{#if hasEventsSection}
			<div class="events-area">
				<EventsTicker {mockMode} liveEvent={latestTickerEvent} />
			</div>
		{/if}
		{#if chatVisible}
			<div class="chat-area">
				<StreamChat {mockMode} liveMessage={latestChatMessage} />
			</div>
		{/if}
	</div>
</div>

<style>
	.overlay {
		position: fixed;
		top: 0;
		left: 0;
		width: 1920px;
		height: 1080px;
		overflow: hidden;
		font-family: var(--font-sans, 'Quicksand', system-ui, sans-serif);
	}

	/* ── Decorative corner elements ── */
	.corner-decor {
		position: absolute;
		pointer-events: none;
		z-index: 5;
	}
	.corner-decor.bottom-right {
		bottom: 40px;
		right: 390px;
		animation: corner-bob 10s ease-in-out 2s infinite;
	}
	.corner-decor.bottom-left-decor {
		bottom: 15px;
		left: 530px;
		animation: corner-bob 7s ease-in-out 1s infinite;
	}

	@keyframes corner-bob {
		0%,
		100% {
			transform: translateY(0) rotate(0deg);
		}
		50% {
			transform: translateY(-4px) rotate(2deg);
		}
	}

	/* ── VTuber Avatar — bottom-left, pinned to the floor ── */
	.pos-avatar {
		position: absolute;
		bottom: 0;
		left: 0;
		z-index: 30;
		max-height: 85%;
		display: flex;
		align-items: flex-end;
		cursor: pointer;
	}

	.avatar-hitbox {
		appearance: none;
		background: transparent;
		border: 0;
		padding: 0;
	}

	.avatar-placeholder {
		width: 520px;
		height: 390px;
		background: transparent;
		opacity: 0;
		cursor: pointer;
	}

	/* ── Title ── */
	.pos-title {
		position: absolute;
		top: 22px;
		left: 28px;
		z-index: 50;
	}

	/* ── Event Alerts — top center, positioned near top edge ── */
	.pos-alerts {
		position: absolute;
		top: 18px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 300;
		width: 420px;
		display: flex;
		justify-content: center;
	}

	/* ── Now Playing — to the left of the chat column ── */
	.pos-now-playing {
		position: absolute;
		bottom: 24px;
		right: 384px;
		z-index: 35;
	}

	/* ── Right column ── */
	.right-col {
		position: absolute;
		top: 20px;
		right: 24px;
		bottom: 24px;
		width: 350px;
		display: flex;
		flex-direction: column;
		gap: 14px;
		z-index: 40;
	}

	.events-area {
		flex-shrink: 0;
		padding: 4px 6px 4px 8px;
	}

	.chat-area {
		flex: 1;
		min-height: 0;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
	}
</style>
