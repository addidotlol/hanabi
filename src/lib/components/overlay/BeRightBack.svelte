<script lang="ts">
	/**
	 * BeRightBack — Minecraft oak sign "away from keyboard".
	 *
	 * A proper wooden sign on a dark oak post. Three horizontal planks,
	 * iron nail heads at the corners, and the text carved/painted on.
	 * Slides UP from the bottom-left corner (the avatar region), since
	 * the avatar is hidden when BRB is active.
	 *
	 * No mascots, no clouds — just a clean, well-crafted sign.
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
			}, 650);
			return () => clearTimeout(timer);
		}
	});
</script>

{#if mounted}
	<div class="brb" class:show>
		<div class="brb-assembly">
			<!-- ── Sign board ── -->
			<div class="brb-board">
				<!-- Wood grain overlay -->
				<div class="brb-grain" aria-hidden="true"></div>

				<!-- Plank dividers -->
				<div class="brb-plank" style="top: 33.3%" aria-hidden="true"></div>
				<div class="brb-plank" style="top: 66.6%" aria-hidden="true"></div>

				<!-- Corner nails -->
				<div class="brb-nail brb-nail-tl" aria-hidden="true"></div>
				<div class="brb-nail brb-nail-tr" aria-hidden="true"></div>
				<div class="brb-nail brb-nail-bl" aria-hidden="true"></div>
				<div class="brb-nail brb-nail-br" aria-hidden="true"></div>

				<!-- Text -->
				<div class="brb-text">
					<span class="brb-line brb-line-top">away from</span>
					<span class="brb-line brb-line-bottom">keyboard</span>
				</div>

				<!-- Subtle inner shadow for depth -->
				<div class="brb-inner-shadow" aria-hidden="true"></div>
			</div>

			<!-- ── Post ── -->
			<div class="brb-post" aria-hidden="true">
				<div class="brb-post-grain"></div>
			</div>
		</div>
	</div>
{/if}

<style>
	/* ── Container: anchored to bottom-left (avatar region) ── */
	.brb {
		position: fixed;
		/* Sunk 35px below the viewport edge so the post disappears off-screen */
		bottom: -35px;
		left: 0;
		width: 460px;
		height: 400px;
		z-index: 8000;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		pointer-events: none;
		font-family: var(--font-sans, 'Quicksand', system-ui, sans-serif);
	}

	/* ── Assembly: slides UP from below viewport ── */
	.brb-assembly {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		/* Start off-screen below */
		transform: translateY(120%) rotate(1deg);
		transition: transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1);
		filter: drop-shadow(0 12px 40px oklch(0.2 0.02 50 / 0.35));
	}

	.show .brb-assembly {
		transform: translateY(0) rotate(-1deg);
	}

	/* ── Board ── */
	.brb-board {
		position: relative;
		width: 260px;
		height: 110px;
		border-radius: 4px;
		overflow: hidden;

		/* Oak wood base — warm golden-brown planks */
		background: linear-gradient(
			180deg,
			oklch(0.62 0.1 75) 0%,
			oklch(0.58 0.09 70) 33%,
			oklch(0.61 0.1 73) 33.5%,
			oklch(0.56 0.09 68) 66%,
			oklch(0.59 0.1 72) 66.5%,
			oklch(0.55 0.09 67) 100%
		);

		border: 3px solid oklch(0.42 0.07 60);
		box-shadow:
			inset 0 1px 0 oklch(0.7 0.08 75 / 0.4),
			inset 0 -1px 0 oklch(0.35 0.06 55 / 0.4),
			0 4px 16px oklch(0.25 0.03 50 / 0.3),
			0 1px 3px oklch(0.2 0.02 50 / 0.2);
		animation: sign-sway 5s ease-in-out infinite;
		z-index: 2;
	}

	:global(.dark) .brb-board {
		background: linear-gradient(
			180deg,
			oklch(0.42 0.07 70) 0%,
			oklch(0.38 0.06 65) 33%,
			oklch(0.41 0.07 68) 33.5%,
			oklch(0.36 0.06 63) 66%,
			oklch(0.39 0.07 67) 66.5%,
			oklch(0.35 0.06 62) 100%
		);
		border-color: oklch(0.28 0.05 55);
		box-shadow:
			inset 0 1px 0 oklch(0.5 0.06 70 / 0.3),
			inset 0 -1px 0 oklch(0.2 0.04 50 / 0.5),
			0 4px 20px oklch(0 0 0 / 0.5),
			0 1px 3px oklch(0 0 0 / 0.3);
	}

	@keyframes sign-sway {
		0%,
		100% {
			transform: rotate(0deg);
		}
		25% {
			transform: rotate(0.5deg);
		}
		75% {
			transform: rotate(-0.5deg);
		}
	}

	/* Wood grain texture */
	.brb-grain {
		position: absolute;
		inset: 0;
		background-image:
			/* Horizontal grain lines */
			repeating-linear-gradient(
				0deg,
				transparent 0px,
				transparent 5px,
				oklch(0.5 0.06 65 / 0.06) 5px,
				oklch(0.5 0.06 65 / 0.06) 6px
			),
			/* Knot/variation */
			radial-gradient(ellipse 30px 8px at 25% 20%, oklch(0.5 0.08 60 / 0.1), transparent),
			radial-gradient(ellipse 20px 6px at 70% 55%, oklch(0.48 0.07 58 / 0.08), transparent),
			radial-gradient(ellipse 25px 7px at 40% 80%, oklch(0.52 0.07 62 / 0.09), transparent);
		mix-blend-mode: multiply;
	}

	/* Plank divider grooves */
	.brb-plank {
		position: absolute;
		left: 0;
		right: 0;
		height: 3px;
		background: linear-gradient(
			180deg,
			oklch(0.4 0.06 60 / 0.35) 0%,
			oklch(0.65 0.06 72 / 0.2) 100%
		);
	}

	:global(.dark) .brb-plank {
		background: linear-gradient(
			180deg,
			oklch(0.22 0.04 55 / 0.5) 0%,
			oklch(0.45 0.05 65 / 0.15) 100%
		);
	}

	/* Iron nail heads */
	.brb-nail {
		position: absolute;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		z-index: 3;
		background: radial-gradient(
			circle at 35% 30%,
			oklch(0.7 0.01 250) 0%,
			oklch(0.52 0.01 250) 50%,
			oklch(0.4 0.015 250) 100%
		);
		box-shadow:
			0 1px 2px oklch(0.2 0 0 / 0.4),
			inset 0 0.5px 0 oklch(0.8 0 0 / 0.3);
	}

	.brb-nail-tl {
		top: 8px;
		left: 8px;
	}
	.brb-nail-tr {
		top: 8px;
		right: 8px;
	}
	.brb-nail-bl {
		bottom: 8px;
		left: 8px;
	}
	.brb-nail-br {
		bottom: 8px;
		right: 8px;
	}

	/* Text — painted/carved look */
	.brb-text {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		z-index: 2;
	}

	.brb-line {
		font-family: var(--font-sans, 'Quicksand', system-ui, sans-serif);
		color: oklch(0.95 0.01 70);
		text-shadow:
			0 1px 2px oklch(0.3 0.05 60 / 0.6),
			0 0 8px oklch(0.35 0.04 60 / 0.2);
	}

	.brb-line-top {
		font-size: 16px;
		font-weight: 600;
		letter-spacing: 0.08em;
	}

	.brb-line-bottom {
		font-size: 24px;
		font-weight: 700;
		letter-spacing: 0.04em;
	}

	:global(.dark) .brb-line {
		color: oklch(0.9 0.015 65);
		text-shadow:
			0 1px 3px oklch(0.15 0.04 55 / 0.7),
			0 0 10px oklch(0.2 0.03 55 / 0.25);
	}

	/* Inner shadow for carved depth */
	.brb-inner-shadow {
		position: absolute;
		inset: 0;
		border-radius: 2px;
		box-shadow:
			inset 0 2px 6px oklch(0.35 0.05 60 / 0.15),
			inset 0 -2px 6px oklch(0.7 0.04 75 / 0.1);
		pointer-events: none;
	}

	/* ── Post ── */
	.brb-post {
		position: relative;
		width: 14px;
		height: 120px;
		z-index: 1;
		border-radius: 0 0 3px 3px;
		overflow: hidden;

		background: linear-gradient(
			90deg,
			oklch(0.45 0.06 65) 0%,
			oklch(0.52 0.07 70) 35%,
			oklch(0.48 0.06 67) 65%,
			oklch(0.42 0.05 63) 100%
		);

		box-shadow:
			inset -2px 0 3px oklch(0.3 0.04 60 / 0.3),
			inset 2px 0 3px oklch(0.6 0.05 75 / 0.15),
			1px 0 3px oklch(0.2 0.03 50 / 0.15);
	}

	:global(.dark) .brb-post {
		background: linear-gradient(
			90deg,
			oklch(0.28 0.04 62) 0%,
			oklch(0.34 0.05 67) 35%,
			oklch(0.3 0.04 64) 65%,
			oklch(0.26 0.03 60) 100%
		);
		box-shadow:
			inset -2px 0 3px oklch(0.15 0.03 55 / 0.4),
			inset 2px 0 3px oklch(0.4 0.04 70 / 0.1),
			1px 0 3px oklch(0 0 0 / 0.25);
	}

	/* Vertical grain on post */
	.brb-post-grain {
		position: absolute;
		inset: 0;
		background-image: repeating-linear-gradient(
			180deg,
			transparent 0px,
			transparent 7px,
			oklch(0.4 0.04 60 / 0.1) 7px,
			oklch(0.4 0.04 60 / 0.1) 8px
		);
	}
</style>
