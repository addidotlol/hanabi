<script lang="ts">
	/**
	 * BlurBackground — Construction-tape privacy screen.
	 *
	 * Full-viewport opaque barrier styled like hazard / police tape.
	 * Repeating diagonal yellow-black chevron stripes, a stencil-style
	 * "PRIVACY SCREEN" watermark, and a small status pill. Heavy and
	 * unmistakable — nothing bleeds through.
	 *
	 * No blur tricks needed: the tape IS the privacy.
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
			}, 450);
			return () => clearTimeout(timer);
		}
	});
</script>

{#if mounted}
	<div class="tape-screen" class:show>
		<!-- Layer 1: solid yellow base -->
		<div class="tape-base"></div>

		<!-- Layer 2: text on top of yellow -->
		<div class="tape-watermarks" aria-hidden="true">
			{#each Array(5) as _, row}
				<div class="tape-wm-row" style="--row: {row}">
					{#each Array(4) as _, col}
						<span class="tape-wm" style="--col: {col}">FIXING LEAKS</span>
					{/each}
				</div>
			{/each}
		</div>

		<!-- Layer 3: black bars only (transparent where yellow shows through) -->
		<div class="tape-black-bars" aria-hidden="true"></div>

		<!-- Layer 4: subtle overlay stripes for depth -->
		<div class="tape-stripes-overlay" aria-hidden="true"></div>

		<!-- Subtle scanline / noise grain for texture -->
		<div class="tape-grain" aria-hidden="true"></div>

		<!-- Edge vignette for depth -->
		<div class="tape-vignette" aria-hidden="true"></div>

		<!-- Status pill -->
		<div class="tape-pill">
			<span class="tape-dot"></span>
			<span class="tape-label">FIXING LEAKS</span>
		</div>
	</div>
{/if}

<style>
	.tape-screen {
		position: fixed;
		top: 0;
		left: 0;
		width: 1920px;
		height: 1080px;
		/* z-index 4 — below decorative corners (5), avatar (30), right-col (40),
		   title (50), alerts (300) so all overlay UI remains visible on top */
		z-index: 4;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.35s ease;
		overflow: hidden;
	}

	.tape-screen.show {
		opacity: 1;
	}

	/* ── Solid yellow base ── */
	.tape-base {
		position: absolute;
		inset: 0;
		background: oklch(0.85 0.17 90);
	}

	:global(.dark) .tape-base {
		background: oklch(0.78 0.16 85);
	}

	/* ── Black bars only — transparent yellow gaps ── */
	.tape-black-bars {
		position: absolute;
		inset: -50%;
		width: 200%;
		height: 200%;
		background: repeating-linear-gradient(
			-45deg,
			transparent 0px,
			transparent 40px,
			oklch(0.12 0.02 60) 40px,
			oklch(0.12 0.02 60) 80px
		);
		animation: tape-scroll 8s linear infinite;
	}

	:global(.dark) .tape-black-bars {
		background: repeating-linear-gradient(
			-45deg,
			transparent 0px,
			transparent 40px,
			oklch(0.08 0.01 55) 40px,
			oklch(0.08 0.01 55) 80px
		);
	}

	/* Subtle second stripe layer for depth */
	.tape-stripes-overlay {
		position: absolute;
		inset: -50%;
		width: 200%;
		height: 200%;
		background: repeating-linear-gradient(
			-45deg,
			transparent 0px,
			transparent 40px,
			oklch(0.1 0.015 55 / 0.12) 40px,
			oklch(0.1 0.015 55 / 0.12) 80px
		);
		mix-blend-mode: overlay;
		animation: tape-scroll-reverse 12s linear infinite;
	}

	@keyframes tape-scroll {
		from {
			transform: translate(0, 0);
		}
		to {
			transform: translate(113px, 0);
		}
	}

	@keyframes tape-scroll-reverse {
		from {
			transform: translate(0, 0);
		}
		to {
			transform: translate(-113px, 0);
		}
	}

	/* ── Stenciled watermark text ── */
	.tape-watermarks {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: space-around;
		padding: 60px 0;
		transform: rotate(-12deg) scale(1.15);
	}

	.tape-wm-row {
		display: flex;
		justify-content: space-around;
		gap: 80px;
		padding: 0 40px;
		/* Alternate rows offset for brickwork pattern */
		transform: translateX(calc(var(--row) * 60px - 120px));
	}

	.tape-wm {
		font-family: var(--font-sans, 'Quicksand', system-ui, sans-serif);
		font-size: 28px;
		font-weight: 700;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: oklch(0.18 0.02 60 / 0.55);
		text-shadow: 0 1px 0 oklch(0.9 0.1 85 / 0.08);
		white-space: nowrap;
		user-select: none;
		-webkit-text-stroke: 0.5px oklch(0.18 0.02 60 / 0.15);
	}

	:global(.dark) .tape-wm {
		color: oklch(0.95 0.02 85 / 0.12);
		text-shadow: 0 1px 0 oklch(0 0 0 / 0.3);
		-webkit-text-stroke: 0.5px oklch(0.95 0.02 85 / 0.05);
	}

	/* ── Grain / noise texture ── */
	.tape-grain {
		position: absolute;
		inset: -25%;
		width: 150%;
		height: 150%;
		background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E");
		background-size: 256px 256px;
		background-repeat: repeat;
		opacity: 0.5;
		mix-blend-mode: overlay;
	}

	/* ── Edge vignette ── */
	.tape-vignette {
		position: absolute;
		inset: 0;
		background: radial-gradient(
			ellipse 80% 70% at 50% 50%,
			transparent 40%,
			oklch(0 0 0 / 0.35) 100%
		);
	}

	/* ── Status pill ── */
	.tape-pill {
		position: absolute;
		bottom: 20px;
		left: 20px;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px 14px 6px 10px;
		background: oklch(0.12 0.015 55 / 0.85);
		border: 1px solid oklch(0.8 0.14 85 / 0.5);
		border-radius: 18px;
		box-shadow: 0 2px 10px oklch(0 0 0 / 0.3);
		opacity: 0;
		transform: translateY(8px);
		transition:
			opacity 0.3s ease 0.2s,
			transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) 0.2s;
	}

	.show .tape-pill {
		opacity: 0.85;
		transform: translateY(0);
	}

	.tape-dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: oklch(0.72 0.17 60);
		box-shadow: 0 0 6px oklch(0.72 0.17 60 / 0.6);
		animation: tape-dot-blink 1.5s ease-in-out infinite;
		flex-shrink: 0;
	}

	@keyframes tape-dot-blink {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.3;
		}
	}

	.tape-label {
		font-family: var(--font-sans, 'Quicksand', system-ui, sans-serif);
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.12em;
		color: oklch(0.82 0.14 85);
	}
</style>
