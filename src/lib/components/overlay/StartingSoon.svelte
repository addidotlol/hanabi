<script lang="ts">
	/**
	 * StartingSoon — Rich atmospheric "starting soon" background.
	 *
	 * Covers the full 1920×1080 canvas with an opaque, lush background scene.
	 * The overlay's chat, events ticker, title bar, and rain still render on top.
	 * The avatar is hidden by the parent page when this is active.
	 *
	 * Design direction: a dreamy dusk-to-twilight sky with layered clouds,
	 * twinkling stars, floating lantern-like particles, and a bold typographic
	 * lockup offset left to clear the right-side chat column.
	 */

	interface Props {
		visible?: boolean;
	}

	let { visible = false }: Props = $props();

	let mounted = $state(false);
	let show = $state(false);

	$effect(() => {
		if (visible) {
			mounted = true;
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					show = true;
				});
			});
		} else {
			show = false;
			const timer = setTimeout(() => {
				mounted = false;
			}, 700);
			return () => clearTimeout(timer);
		}
	});

	// Deterministic "random" for SSR-safe particle placement
	function seeded(i: number, offset: number = 0): number {
		const x = Math.sin((i + offset) * 127.1 + offset * 311.7) * 43758.5453;
		return x - Math.floor(x);
	}
</script>

{#if mounted}
	<div class="ss" class:show>
		<!-- ── Sky gradient ── -->
		<div class="ss-sky"></div>

		<!-- ── Distant horizon glow ── -->
		<div class="ss-horizon" aria-hidden="true"></div>

		<!-- ── Twinkling stars ── -->
		<div class="ss-stars" aria-hidden="true">
			{#each Array(35) as _, i}
				<div
					class="ss-star"
					style="
						left: {seeded(i, 1) * 100}%;
						top: {seeded(i, 2) * 55}%;
						--twinkle-dur: {2.5 + seeded(i, 3) * 4}s;
						--twinkle-delay: {seeded(i, 4) * 5}s;
						--star-size: {1.5 + seeded(i, 5) * 2.5}px;
						--star-bright: {0.3 + seeded(i, 6) * 0.7};
					"
				></div>
			{/each}
		</div>

		<!-- ── Drifting cloud layers ── -->
		<div class="ss-clouds" aria-hidden="true">
			<!-- Back cloud layer (slow, subtle) -->
			{#each Array(4) as _, i}
				<div
					class="ss-cloud ss-cloud-back"
					style="
						top: {35 + seeded(i, 10) * 30}%;
						--drift-dur: {60 + seeded(i, 11) * 40}s;
						--drift-delay: {seeded(i, 12) * 30}s;
						--cloud-w: {400 + seeded(i, 13) * 300}px;
						--cloud-h: {60 + seeded(i, 14) * 40}px;
						--cloud-opacity: {0.15 + seeded(i, 15) * 0.15};
					"
				></div>
			{/each}
			<!-- Front cloud layer (faster, more defined) -->
			{#each Array(3) as _, i}
				<div
					class="ss-cloud ss-cloud-front"
					style="
						top: {55 + seeded(i, 20) * 25}%;
						--drift-dur: {35 + seeded(i, 21) * 25}s;
						--drift-delay: {seeded(i, 22) * 20}s;
						--cloud-w: {500 + seeded(i, 23) * 400}px;
						--cloud-h: {50 + seeded(i, 24) * 50}px;
						--cloud-opacity: {0.3 + seeded(i, 25) * 0.2};
					"
				></div>
			{/each}
		</div>

		<!-- ── Floating lantern particles ── -->
		<div class="ss-lanterns" aria-hidden="true">
			{#each Array(12) as _, i}
				<div
					class="ss-lantern"
					style="
						left: {5 + seeded(i, 30) * 65}%;
						bottom: {10 + seeded(i, 31) * 50}%;
						--float-dur: {10 + seeded(i, 32) * 12}s;
						--float-delay: {seeded(i, 33) * 8}s;
						--float-x: {-20 + seeded(i, 34) * 40}px;
						--float-y: {-30 - seeded(i, 35) * 40}px;
						--lantern-size: {4 + seeded(i, 36) * 6}px;
						--lantern-bright: {0.3 + seeded(i, 37) * 0.5};
					"
				></div>
			{/each}
		</div>

		<!-- ── Grain texture ── -->
		<div class="ss-grain" aria-hidden="true"></div>

		<!-- ── Text lockup (left of center to avoid chat column) ── -->
		<div class="ss-lockup">
			<!-- Decorative thin lines -->
			<div class="ss-rule-group" aria-hidden="true">
				<div class="ss-rule"></div>
				<svg class="ss-rule-diamond" width="8" height="8" viewBox="0 0 8 8">
					<rect
						x="1"
						y="1"
						width="6"
						height="6"
						rx="1"
						transform="rotate(45 4 4)"
						fill="currentColor"
						opacity="0.4"
					/>
				</svg>
				<div class="ss-rule"></div>
			</div>

			<div class="ss-heading">
				<span class="ss-line1">starting</span>
				<span class="ss-line2">soon</span>
			</div>

			<p class="ss-sub">stream begins shortly</p>

			<!-- Animated loading bar -->
			<div class="ss-loader">
				<div class="ss-loader-track">
					<div class="ss-loader-fill"></div>
				</div>
			</div>
		</div>

		<!-- ── Scattered decorative elements ── -->
		<div class="ss-decos" aria-hidden="true">
			<!-- Small scattered stars near the text -->
			{#each Array(5) as _, i}
				<svg
					class="ss-deco-star"
					width="12"
					height="12"
					viewBox="0 0 12 12"
					style="
						left: {15 + seeded(i, 40) * 45}%;
						top: {30 + seeded(i, 41) * 40}%;
						--spin-dur: {6 + seeded(i, 42) * 8}s;
						--spin-delay: {seeded(i, 43) * 4}s;
					"
				>
					<path
						d="M6 0 L7.5 4 L12 4.5 L8.5 7.5 L9.5 12 L6 9.5 L2.5 12 L3.5 7.5 L0 4.5 L4.5 4Z"
						fill="currentColor"
						opacity="0.35"
					/>
				</svg>
			{/each}
		</div>
	</div>
{/if}

<style>
	.ss {
		position: fixed;
		top: 0;
		left: 0;
		width: 1920px;
		height: 1080px;
		/* z-index 4 — below rain, title, chat, alerts, effects */
		z-index: 4;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.7s cubic-bezier(0.4, 0, 0.2, 1);
		overflow: hidden;
	}

	.ss.show {
		opacity: 1;
	}

	/* ── Sky gradient — dusk-to-twilight ── */
	.ss-sky {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			180deg,
			oklch(0.3 0.08 270) 0%,
			oklch(0.4 0.1 265) 15%,
			oklch(0.55 0.12 250) 30%,
			oklch(0.65 0.1 235) 50%,
			oklch(0.75 0.09 225) 65%,
			oklch(0.82 0.08 215) 80%,
			oklch(0.85 0.1 30) 92%,
			oklch(0.82 0.14 40) 100%
		);
	}

	:global(.dark) .ss-sky {
		background: linear-gradient(
			180deg,
			oklch(0.1 0.05 275) 0%,
			oklch(0.13 0.06 270) 15%,
			oklch(0.16 0.07 260) 30%,
			oklch(0.18 0.06 250) 50%,
			oklch(0.2 0.05 245) 65%,
			oklch(0.22 0.04 240) 80%,
			oklch(0.23 0.06 30) 92%,
			oklch(0.2 0.08 35) 100%
		);
	}

	/* ── Horizon glow ── */
	.ss-horizon {
		position: absolute;
		bottom: 0;
		left: 0;
		right: 0;
		height: 35%;
		background: radial-gradient(
			ellipse 100% 100% at 50% 100%,
			oklch(0.85 0.14 40 / 0.5) 0%,
			oklch(0.8 0.1 30 / 0.25) 40%,
			transparent 80%
		);
	}

	:global(.dark) .ss-horizon {
		background: radial-gradient(
			ellipse 100% 100% at 50% 100%,
			oklch(0.25 0.08 35 / 0.4) 0%,
			oklch(0.2 0.06 30 / 0.2) 40%,
			transparent 80%
		);
	}

	/* ── Stars ── */
	.ss-star {
		position: absolute;
		width: var(--star-size);
		height: var(--star-size);
		border-radius: 50%;
		background: oklch(0.97 0.01 220);
		box-shadow: 0 0 calc(var(--star-size) * 2) oklch(0.95 0.02 220 / 0.4);
		opacity: var(--star-bright);
		animation: star-twinkle var(--twinkle-dur) ease-in-out var(--twinkle-delay) infinite;
	}

	:global(.dark) .ss-star {
		background: oklch(0.92 0.01 220);
		box-shadow: 0 0 calc(var(--star-size) * 2.5) oklch(0.9 0.02 220 / 0.5);
	}

	@keyframes star-twinkle {
		0%,
		100% {
			opacity: var(--star-bright);
			transform: scale(1);
		}
		50% {
			opacity: calc(var(--star-bright) * 0.3);
			transform: scale(0.6);
		}
	}

	/* ── Clouds ── */
	.ss-clouds {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}

	.ss-cloud {
		position: absolute;
		left: -600px;
		width: var(--cloud-w);
		height: var(--cloud-h);
		border-radius: 50%;
		filter: blur(30px);
		opacity: var(--cloud-opacity);
		animation: cloud-drift var(--drift-dur) linear var(--drift-delay) infinite;
	}

	.ss-cloud-back {
		background: oklch(0.85 0.03 230 / 0.6);
		filter: blur(40px);
	}
	.ss-cloud-front {
		background: oklch(0.9 0.02 225 / 0.7);
		filter: blur(25px);
	}

	:global(.dark) .ss-cloud-back {
		background: oklch(0.25 0.03 250 / 0.5);
	}
	:global(.dark) .ss-cloud-front {
		background: oklch(0.3 0.02 245 / 0.5);
	}

	@keyframes cloud-drift {
		from {
			left: -600px;
		}
		to {
			left: 2200px;
		}
	}

	/* ── Lantern particles ── */
	.ss-lantern {
		position: absolute;
		width: var(--lantern-size);
		height: var(--lantern-size);
		border-radius: 50%;
		background: radial-gradient(
			circle,
			oklch(0.9 0.12 60) 0%,
			oklch(0.85 0.15 45 / 0.6) 40%,
			oklch(0.8 0.1 40 / 0) 100%
		);
		box-shadow: 0 0 calc(var(--lantern-size) * 3) oklch(0.85 0.12 50 / 0.35);
		opacity: var(--lantern-bright);
		animation: lantern-float var(--float-dur) ease-in-out var(--float-delay) infinite;
	}

	:global(.dark) .ss-lantern {
		background: radial-gradient(
			circle,
			oklch(0.8 0.1 55) 0%,
			oklch(0.7 0.12 45 / 0.5) 40%,
			oklch(0.6 0.08 40 / 0) 100%
		);
		box-shadow: 0 0 calc(var(--lantern-size) * 4) oklch(0.7 0.1 50 / 0.3);
	}

	@keyframes lantern-float {
		0%,
		100% {
			transform: translate(0, 0) scale(1);
			opacity: var(--lantern-bright);
		}
		50% {
			transform: translate(var(--float-x), var(--float-y)) scale(1.2);
			opacity: calc(var(--lantern-bright) * 1.3);
		}
	}

	/* ── Grain ── */
	.ss-grain {
		position: absolute;
		inset: -25%;
		width: 150%;
		height: 150%;
		background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E");
		background-repeat: repeat;
		background-size: 512px 512px;
		mix-blend-mode: overlay;
	}

	/* ── Text lockup ── */
	.ss-lockup {
		position: absolute;
		left: 120px;
		bottom: 140px;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 14px;
		opacity: 0;
		transform: translateY(20px);
		transition:
			opacity 0.6s ease 0.25s,
			transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) 0.2s;
	}

	.show .ss-lockup {
		opacity: 1;
		transform: translateY(0);
	}

	/* Rule group */
	.ss-rule-group {
		display: flex;
		align-items: center;
		gap: 8px;
		color: oklch(0.95 0.02 220);
	}

	:global(.dark) .ss-rule-group {
		color: oklch(0.75 0.03 230);
	}

	.ss-rule {
		width: 30px;
		height: 1px;
		background: currentColor;
		opacity: 0.35;
	}

	/* Heading */
	.ss-heading {
		display: flex;
		flex-direction: column;
		gap: 0;
		line-height: 0.9;
	}

	.ss-line1 {
		font-family: var(--font-sans, 'Quicksand', system-ui, sans-serif);
		font-size: 72px;
		font-weight: 300;
		letter-spacing: 0.06em;
		color: oklch(0.97 0.01 220);
		text-shadow:
			0 2px 20px oklch(0.3 0.05 260 / 0.3),
			0 0 60px oklch(0.7 0.08 230 / 0.15);
	}

	.ss-line2 {
		font-family: var(--font-sans, 'Quicksand', system-ui, sans-serif);
		font-size: 96px;
		font-weight: 700;
		letter-spacing: -0.02em;
		color: oklch(0.97 0.02 50);
		text-shadow:
			0 2px 20px oklch(0.8 0.12 45 / 0.4),
			0 0 80px oklch(0.8 0.12 45 / 0.2);
	}

	:global(.dark) .ss-line1 {
		color: oklch(0.88 0.015 230);
		text-shadow:
			0 2px 20px oklch(0.15 0.04 260 / 0.5),
			0 0 60px oklch(0.5 0.06 240 / 0.2);
	}

	:global(.dark) .ss-line2 {
		color: oklch(0.82 0.08 50);
		text-shadow:
			0 2px 20px oklch(0.3 0.08 40 / 0.5),
			0 0 80px oklch(0.6 0.1 45 / 0.2);
	}

	/* Subtitle */
	.ss-sub {
		font-family: var(--font-sans, 'Quicksand', system-ui, sans-serif);
		font-size: 16px;
		font-weight: 500;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: oklch(0.92 0.02 225 / 0.6);
		margin-top: 4px;
	}

	:global(.dark) .ss-sub {
		color: oklch(0.65 0.03 240 / 0.6);
	}

	/* Loading bar */
	.ss-loader {
		margin-top: 4px;
	}

	.ss-loader-track {
		width: 120px;
		height: 2px;
		border-radius: 2px;
		background: oklch(0.95 0.01 220 / 0.15);
		overflow: hidden;
	}

	:global(.dark) .ss-loader-track {
		background: oklch(0.4 0.02 250 / 0.2);
	}

	.ss-loader-fill {
		width: 40%;
		height: 100%;
		border-radius: 2px;
		background: oklch(0.9 0.08 50 / 0.7);
		animation: loader-slide 2.5s ease-in-out infinite;
	}

	:global(.dark) .ss-loader-fill {
		background: oklch(0.7 0.08 50 / 0.6);
	}

	@keyframes loader-slide {
		0% {
			transform: translateX(-100%);
		}
		50% {
			transform: translateX(250%);
		}
		100% {
			transform: translateX(-100%);
		}
	}

	/* ── Decorative stars ── */
	.ss-decos {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.ss-deco-star {
		position: absolute;
		color: oklch(0.92 0.06 50);
		animation: deco-spin var(--spin-dur) linear var(--spin-delay) infinite;
	}

	:global(.dark) .ss-deco-star {
		color: oklch(0.7 0.06 50);
	}

	@keyframes deco-spin {
		0% {
			transform: rotate(0deg) scale(1);
			opacity: 0.25;
		}
		50% {
			transform: rotate(180deg) scale(1.3);
			opacity: 0.5;
		}
		100% {
			transform: rotate(360deg) scale(1);
			opacity: 0.25;
		}
	}
</style>
