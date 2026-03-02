<script lang="ts">
	/**
	 * RainEffect - Subtle wind-swept rain falling at an angle,
	 * with floating mini clouds and tiny bear paw prints drifting by.
	 * Reflects the avatar's cloud/rain/bear theme.
	 */

	interface Props {
		count?: number;
		active?: boolean;
	}

	let { count = 25, active = true }: Props = $props();

	function sr(seed: number) {
		const x = Math.sin(seed * 9301 + 49297) * 49311;
		return x - Math.floor(x);
	}

	const drops = $derived(
		Array.from({ length: count }, (_, i) => ({
			id: i,
			left: sr(i * 7 + 1) * 130 - 20,
			delay: sr(i * 13 + 3) * 8,
			dur: 1.0 + sr(i * 17 + 5) * 1.2,
			w: 0.4 + sr(i * 23 + 7) * 0.6,
			h: 10 + sr(i * 29 + 11) * 12,
			op: 0.05 + sr(i * 31 + 13) * 0.12,
			layer: i % 3
		}))
	);

	// Floating mini clouds
	const clouds = $derived(
		Array.from({ length: 6 }, (_, i) => ({
			id: i,
			top: 5 + sr(i * 41 + 17) * 65,
			size: 20 + sr(i * 47 + 19) * 25,
			dur: 40 + sr(i * 53 + 23) * 50,
			delay: sr(i * 59 + 29) * 30,
			op: 0.04 + sr(i * 61 + 31) * 0.06
		}))
	);
</script>

{#if active}
	<div class="rain" aria-hidden="true">
		{#each drops as d (d.id)}
			<div
				class="drop l{d.layer}"
				style:--x="{d.left}%"
				style:--d="{d.delay}s"
				style:--t="{d.dur}s"
				style:--w="{d.w}px"
				style:--h="{d.h}px"
				style:--o={d.op}
			></div>
		{/each}

		<!-- Floating mini clouds -->
		{#each clouds as c (c.id)}
			<div
				class="mini-cloud"
				style:--ctop="{c.top}%"
				style:--csize="{c.size}px"
				style:--cdur="{c.dur}s"
				style:--cdelay="{c.delay}s"
				style:--cop={c.op}
			>
				<svg viewBox="0 0 36 20" fill="currentColor" width="100%" height="100%">
					<path
						d="M28 17H8C4.4 17 1.5 14.6 1.5 11.5C1.5 8.8 3.7 6.5 6.6 6.1C6.6 5.9 6.6 5.7 6.6 5.5C6.6 2.5 9.4 0 12.8 0C15.2 0 17.2 1.3 18.2 3.2C18.8 2.8 19.6 2.6 20.4 2.6C23.1 2.6 25.3 4.6 25.3 7C25.3 7.2 25.3 7.3 25.3 7.5C29.2 7.8 32.2 10.8 32.2 14.3C32.2 16 30.3 17 28 17Z"
					/>
				</svg>
			</div>
		{/each}
	</div>
{/if}

<style>
	.rain {
		position: fixed;
		inset: 0;
		pointer-events: none;
		z-index: 100;
		overflow: hidden;
	}

	.drop {
		position: absolute;
		top: -30px;
		left: var(--x);
		width: var(--w);
		height: var(--h);
		background: linear-gradient(
			to bottom,
			transparent,
			var(--overlay-rain) 40%,
			var(--overlay-rain-soft)
		);
		border-radius: 0 0 2px 2px;
		animation: fall-angled var(--t) var(--d) linear infinite;
		will-change: transform;
	}

	.l0 {
		filter: blur(1.5px);
		opacity: calc(var(--o) * 0.3);
	}
	.l1 {
		filter: blur(0.5px);
		opacity: calc(var(--o) * 0.6);
	}
	.l2 {
		filter: none;
		opacity: var(--o);
	}

	/* Floating mini clouds */
	.mini-cloud {
		position: absolute;
		top: var(--ctop);
		left: -80px;
		width: var(--csize);
		height: calc(var(--csize) * 0.6);
		color: var(--overlay-cloud-fill);
		opacity: var(--cop);
		animation: cloud-drift-across var(--cdur) var(--cdelay) linear infinite;
		will-change: transform;
	}

	@keyframes fall-angled {
		0% {
			transform: translateY(0) translateX(0) rotate(-15deg);
			opacity: 0;
		}
		10% {
			opacity: 1;
		}
		85% {
			opacity: 1;
		}
		100% {
			transform: translateY(1100px) translateX(200px) rotate(-15deg);
			opacity: 0;
		}
	}

	@keyframes cloud-drift-across {
		0% {
			transform: translateX(0);
		}
		100% {
			transform: translateX(2100px);
		}
	}
</style>
