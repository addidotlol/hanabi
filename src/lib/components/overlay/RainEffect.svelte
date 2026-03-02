<script lang="ts">
	/**
	 * RainEffect - Subtle wind-swept rain falling at an angle.
	 * Sparse and delicate so it doesn't interfere with stream content.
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
</style>
