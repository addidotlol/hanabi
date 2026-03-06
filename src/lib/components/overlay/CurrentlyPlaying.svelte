<script lang="ts">
	import { createKanade, type NowPlayingState } from '@addidotlol/kanade-svelte';
	import { untrack } from 'svelte';
	import { browser } from '$app/environment';

	interface Props {
		url?: string;
		visible?: boolean;
	}

	let { url = 'http://localhost:24124', visible = true }: Props = $props();

	// Only create the kanade connection in the browser (EventSource is not available during SSR)
	const kanade = browser
		? createKanade({
				url: untrack(() => url),
				autoConnect: true,
				reconnectInterval: 5000
			})
		: {
				state: {
					playing: false,
					title: '',
					artist: '',
					artists: [],
					album: '',
					coverUrl: '',
					duration: 0,
					currentTime: 0,
					quality: '',
					trackId: null,
					url: ''
				} as NowPlayingState,
				connected: false,
				connect: () => {},
				disconnect: () => {},
				fetch: () => Promise.resolve({} as NowPlayingState)
			};

	// ── Visibility & mount lifecycle ──
	let mounted = $state(false);
	let show = $state(false);

	const shouldShow = $derived(visible && kanade.connected && kanade.state.playing);

	$effect(() => {
		if (shouldShow) {
			mounted = true;
			requestAnimationFrame(() => requestAnimationFrame(() => (show = true)));
		} else {
			show = false;
			const t = setTimeout(() => (mounted = false), 650);
			return () => clearTimeout(t);
		}
	});

	// ── Smooth progress interpolation via rAF ──
	let displayTime = $state(0);
	let lastKanadeTime = $state(0);
	let lastFrameTs = $state(0);
	let rafId = 0;

	function tick(ts: number) {
		if (!kanade.state.playing) {
			rafId = 0;
			return;
		}

		const kanadeTime = kanade.state.currentTime;
		const duration = kanade.state.duration;

		// If kanade pushed a new time, snap to it
		if (Math.abs(kanadeTime - lastKanadeTime) > 1.5) {
			displayTime = kanadeTime;
			lastKanadeTime = kanadeTime;
			lastFrameTs = ts;
		} else {
			// Interpolate forward from last frame
			const dt = (ts - lastFrameTs) / 1000;
			lastFrameTs = ts;
			displayTime = Math.min(displayTime + dt, duration || Infinity);
			lastKanadeTime = kanadeTime;
		}

		rafId = requestAnimationFrame(tick);
	}

	$effect(() => {
		if (mounted && kanade.state.playing) {
			displayTime = kanade.state.currentTime;
			lastKanadeTime = kanade.state.currentTime;
			lastFrameTs = performance.now();
			rafId = requestAnimationFrame(tick);
		}
		return () => {
			if (rafId) cancelAnimationFrame(rafId);
			rafId = 0;
		};
	});

	const progressPct = $derived(
		kanade.state.duration > 0 ? Math.min((displayTime / kanade.state.duration) * 100, 100) : 0
	);

	// ── Track change detection ──
	let prevTrackKey = $state('');
	let trackChanging = $state(false);

	const trackKey = $derived(
		kanade.state.trackId != null
			? String(kanade.state.trackId)
			: `${kanade.state.title}::${kanade.state.artist}`
	);

	$effect(() => {
		const key = trackKey;
		const prev = untrack(() => prevTrackKey);
		if (prev && key !== prev) {
			trackChanging = true;
			const t = setTimeout(() => (trackChanging = false), 450);
			return () => clearTimeout(t);
		}
		prevTrackKey = key;
	});

	// ── Album art preloading ──
	let loadedCover = $state('');

	$effect(() => {
		const url = kanade.state.coverUrl;
		if (!url) {
			loadedCover = '';
			return;
		}
		const img = new Image();
		img.onload = () => (loadedCover = url);
		img.src = url;
	});

	// ── Text marquee for overflow ──
	let titleEl: HTMLElement | undefined = $state();
	let artistEl: HTMLElement | undefined = $state();
	let titleOverflow = $state(0);
	let artistOverflow = $state(0);

	function measureOverflow(el: HTMLElement | undefined): number {
		if (!el?.parentElement) return 0;
		const diff = el.scrollWidth - el.parentElement.clientWidth;
		return diff > 2 ? diff : 0;
	}

	// Re-measure whenever text or mount state changes
	$effect(() => {
		void kanade.state.title;
		void kanade.state.artist;
		void show;
		// Wait a frame for layout
		requestAnimationFrame(() => {
			titleOverflow = measureOverflow(titleEl);
			artistOverflow = measureOverflow(artistEl);
		});
	});

	// ── Time formatting ──
	function fmt(s: number): string {
		const sec = Math.max(0, Math.floor(s));
		const m = Math.floor(sec / 60);
		const ss = sec % 60;
		return `${m}:${ss.toString().padStart(2, '0')}`;
	}
</script>

{#if mounted}
	<div class="np" class:show class:track-changing={trackChanging}>
		<!-- Stripe texture overlay -->
		<div class="np-stripe" aria-hidden="true"></div>

		<!-- "now playing" label pill -->
		<div class="np-label" aria-hidden="true">
			<svg class="np-label-icon" width="10" height="8" viewBox="0 0 10 8" fill="none">
				<path
					d="M5 0.5C5 0.5 8 2 8.5 4.5C9 7 5 7.5 5 7.5C5 7.5 1 7 1.5 4.5C2 2 5 0.5 5 0.5Z"
					fill="currentColor"
				/>
				<circle cx="3.5" cy="4" r="0.6" fill="var(--overlay-blush, currentColor)" opacity="0.7" />
				<circle cx="6.5" cy="4" r="0.6" fill="var(--overlay-blush, currentColor)" opacity="0.7" />
				<circle cx="5" cy="3.2" r="0.4" fill="var(--overlay-glass-text, #333)" opacity="0.5" />
				<circle cx="4.2" cy="2.8" r="0.3" fill="var(--overlay-glass-text, #333)" opacity="0.4" />
				<circle cx="5.8" cy="2.8" r="0.3" fill="var(--overlay-glass-text, #333)" opacity="0.4" />
			</svg>
			<span class="np-label-text">now playing</span>
			<div class="np-label-stripe" aria-hidden="true"></div>
		</div>

		<!-- Album art -->
		<div class="np-cover-wrap">
			{#if loadedCover}
				<img
					class="np-cover"
					class:np-cover-swap={trackChanging}
					src={loadedCover}
					alt=""
					draggable="false"
				/>
			{:else}
				<div class="np-cover np-cover-ph">
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
						<path d="M9 18V5l12-2v13" />
						<circle cx="6" cy="18" r="3" />
						<circle cx="18" cy="16" r="3" />
					</svg>
				</div>
			{/if}
			<!-- Tiny inset highlight -->
			<div class="np-cover-shine" aria-hidden="true"></div>
		</div>

		<!-- Track info -->
		<div class="np-info">
			<div
				class="np-text-outer"
				class:np-mask={titleOverflow > 0}
				style:--scroll-dist="{titleOverflow}px"
			>
				<span
					class="np-title"
					class:np-text-swap={trackChanging}
					class:np-scroll={titleOverflow > 0}
					bind:this={titleEl}
				>
					{kanade.state.title || 'Untitled'}
				</span>
			</div>
			<div
				class="np-text-outer"
				class:np-mask={artistOverflow > 0}
				style:--scroll-dist="{artistOverflow}px"
			>
				<span
					class="np-artist"
					class:np-text-swap={trackChanging}
					class:np-scroll={artistOverflow > 0}
					bind:this={artistEl}
				>
					{kanade.state.artists?.length
						? kanade.state.artists.join(', ')
						: kanade.state.artist || 'Unknown'}
				</span>
			</div>

			<!-- Progress bar -->
			<div class="np-progress">
				<div class="np-progress-track">
					<div class="np-progress-fill" style:width="{progressPct}%"></div>
					<div
						class="np-progress-dot"
						style:left="{progressPct}%"
						class:np-dot-visible={progressPct > 0}
					></div>
				</div>
				<div class="np-times">
					<span>{fmt(displayTime)}</span>
					<span>{fmt(kanade.state.duration)}</span>
				</div>
			</div>
		</div>

		<!-- Decorative: tiny star (hair clip style) -->
		<svg
			class="np-deco-star"
			aria-hidden="true"
			width="10"
			height="10"
			viewBox="0 0 10 10"
			fill="none"
		>
			<path
				d="M5 0.5L5.9 3.5L9 3.8L6.7 5.8L7.4 9L5 7.3L2.6 9L3.3 5.8L1 3.8L4.1 3.5Z"
				fill="var(--overlay-mint, currentColor)"
			/>
		</svg>

		<!-- Decorative: raindrop -->
		<svg
			class="np-deco-drop"
			aria-hidden="true"
			width="6"
			height="9"
			viewBox="0 0 6 9"
			fill="none"
		>
			<path
				d="M3 0.5C3 0.5 6 4 6 6C6 7.7 4.7 9 3 9C1.3 9 0 7.7 0 6C0 4 3 0.5 3 0.5Z"
				fill="var(--overlay-bow, currentColor)"
				opacity="0.35"
			/>
		</svg>
	</div>
{/if}

<style>
	/* Registered custom properties for smooth mask-fade animation */
	@property --np-ml {
		syntax: '<length>';
		initial-value: 0px;
		inherits: false;
	}

	@property --np-mr {
		syntax: '<length>';
		initial-value: 0px;
		inherits: false;
	}

	/* ═══ Card container ═══ */
	.np {
		position: relative;
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 16px 10px 10px;
		width: 290px;
		background: var(--overlay-card-bg);
		border: 1.5px solid var(--overlay-card-border);
		border-radius: 16px;
		box-shadow:
			inset 0 1px 0 oklch(1 0 0 / 0.1),
			0 1px 3px var(--overlay-card-shadow-soft),
			0 4px 12px var(--overlay-card-shadow);
		font-family: 'Quicksand', system-ui, sans-serif;
		transform: rotate(1.2deg) translateY(40px) scale(0.85);
		opacity: 0;
		transition:
			opacity 0.55s cubic-bezier(0.34, 1.56, 0.64, 1),
			transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);
		will-change: transform, opacity;
		overflow: hidden;
	}

	.np.show {
		opacity: 1;
		transform: rotate(1.2deg) translateY(0) scale(1);
		animation: np-bob 6s ease-in-out 0.6s infinite;
	}

	@keyframes np-bob {
		0%,
		100% {
			transform: rotate(1.2deg) translateY(0);
		}
		50% {
			transform: rotate(0.9deg) translateY(-3px);
		}
	}

	/* ═══ Stripe texture ═══ */
	.np-stripe {
		position: absolute;
		inset: 0;
		background: repeating-linear-gradient(
			-50deg,
			var(--overlay-stripe-b) 0px,
			var(--overlay-stripe-b) 1px,
			transparent 1px,
			transparent 8px
		);
		pointer-events: none;
		border-radius: inherit;
	}

	/* ═══ Label pill ═══ */
	.np-label {
		position: absolute;
		top: -1px;
		left: 16px;
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 2.5px 8px 2px;
		background: var(--overlay-card-bg);
		border: 1px solid var(--overlay-card-border);
		border-top: none;
		border-radius: 0 0 6px 6px;
		transform: rotate(-0.8deg);
		z-index: 2;
	}

	.np-label-icon {
		color: var(--overlay-glass-text-muted);
		flex-shrink: 0;
	}

	.np-label-text {
		font-size: 8.5px;
		font-weight: 700;
		letter-spacing: 0.06em;
		color: var(--overlay-glass-text-muted);
		white-space: nowrap;
	}

	.np-label-stripe {
		position: absolute;
		bottom: 0;
		left: 4px;
		right: 4px;
		height: 1.5px;
		background: repeating-linear-gradient(
			90deg,
			var(--overlay-mint) 0px,
			var(--overlay-mint) 3px,
			transparent 3px,
			transparent 5px
		);
		border-radius: 1px;
		opacity: 0.6;
	}

	/* ═══ Album art ═══ */
	.np-cover-wrap {
		position: relative;
		width: 52px;
		height: 52px;
		flex-shrink: 0;
		border-radius: 10px;
		overflow: hidden;
		z-index: 1;
		transform: rotate(-2.5deg);
		box-shadow:
			0 2px 8px var(--overlay-card-shadow),
			inset 0 1px 0 oklch(1 0 0 / 0.08);
		transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	.track-changing .np-cover-wrap {
		transform: rotate(-6deg) scale(0.9);
	}

	.np-cover {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.np-cover-swap {
		animation: np-cover-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes np-cover-pop {
		0% {
			opacity: 0.4;
			transform: scale(0.85);
		}
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}

	.np-cover-ph {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--overlay-card-bg);
		color: var(--overlay-glass-text-muted);
		opacity: 0.5;
	}

	.np-cover-shine {
		position: absolute;
		inset: 0;
		background: linear-gradient(135deg, oklch(1 0 0 / 0.12) 0%, transparent 50%);
		pointer-events: none;
	}

	/* ═══ Track info ═══ */
	.np-info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 1px;
		padding-top: 6px;
		z-index: 1;
	}

	/* Outer wrapper: stays still, owns overflow clip + fade mask */
	.np-text-outer {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		line-height: 1.3;
	}

	/* When overflowing, mask fades use @property custom props so gradient stops animate smoothly */
	.np-mask {
		text-overflow: clip;
		--np-ml: 0px;
		--np-mr: 10px;
		-webkit-mask-image: linear-gradient(90deg, transparent, black var(--np-ml), black calc(100% - var(--np-mr)), transparent);
		mask-image: linear-gradient(90deg, transparent, black var(--np-ml), black calc(100% - var(--np-mr)), transparent);
		animation: np-mask 8s ease-in-out 1.5s infinite;
	}

	.np-title {
		display: block;
		font-size: 12.5px;
		font-weight: 700;
		color: var(--overlay-glass-text);
		white-space: nowrap;
		letter-spacing: 0.01em;
		line-height: inherit;
		width: fit-content;
	}

	.np-artist {
		display: block;
		font-size: 10px;
		font-weight: 600;
		color: var(--overlay-glass-text-muted);
		white-space: nowrap;
		letter-spacing: 0.02em;
		line-height: inherit;
		width: fit-content;
	}

	/* Inner text scrolls via translateX */
	.np-scroll {
		animation: np-scroll 8s ease-in-out 1.5s infinite;
	}

	@keyframes np-scroll {
		0%,
		12% {
			transform: translateX(0);
		}
		40%,
		60% {
			transform: translateX(calc(var(--scroll-dist, 0px) * -1));
		}
		88%,
		100% {
			transform: translateX(0);
		}
	}

	@keyframes np-mask {
		0%,
		10% {
			--np-ml: 0px;
			--np-mr: 10px;
		}
		20%,
		35% {
			--np-ml: 10px;
			--np-mr: 10px;
		}
		42%,
		58% {
			--np-ml: 10px;
			--np-mr: 0px;
		}
		65%,
		82% {
			--np-ml: 10px;
			--np-mr: 10px;
		}
		90%,
		100% {
			--np-ml: 0px;
			--np-mr: 10px;
		}
	}

	/* Track change text slide */
	.np-text-swap {
		animation: np-text-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes np-text-in {
		0% {
			opacity: 0;
			transform: translateX(12px);
		}
		100% {
			opacity: 1;
			transform: translateX(0);
		}
	}

	/* ═══ Progress bar ═══ */
	.np-progress {
		margin-top: 6px;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}

	.np-progress-track {
		position: relative;
		height: 3px;
		border-radius: 2px;
		background: var(--overlay-glass-border);
		overflow: visible;
	}

	.np-progress-fill {
		position: absolute;
		top: 0;
		left: 0;
		height: 100%;
		border-radius: 2px;
		background: linear-gradient(90deg, var(--overlay-bow), var(--overlay-mint));
		transition: width 0.3s linear;
	}

	.np-progress-dot {
		position: absolute;
		top: 50%;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--overlay-mint);
		box-shadow: 0 0 6px var(--overlay-mint);
		transform: translate(-50%, -50%) scale(0);
		transition:
			left 0.3s linear,
			transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	.np-dot-visible {
		transform: translate(-50%, -50%) scale(1);
	}

	.np-times {
		display: flex;
		justify-content: space-between;
		font-size: 9px;
		font-weight: 500;
		color: var(--overlay-glass-text-muted);
		letter-spacing: 0.02em;
		opacity: 0.7;
		font-variant-numeric: tabular-nums;
	}

	/* ═══ Decorative elements ═══ */
	.np-deco-star {
		position: absolute;
		top: -3px;
		right: 14px;
		opacity: 0.4;
		animation: np-twinkle 3.5s ease-in-out infinite;
		z-index: 2;
	}

	@keyframes np-twinkle {
		0%,
		100% {
			transform: rotate(0deg) scale(1);
			opacity: 0.4;
		}
		50% {
			transform: rotate(15deg) scale(1.15);
			opacity: 0.65;
		}
	}

	.np-deco-drop {
		position: absolute;
		bottom: -2px;
		left: 72px;
		opacity: 0.3;
		z-index: 2;
	}
</style>
