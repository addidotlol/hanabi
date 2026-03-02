<script lang="ts">
	/**
	 * ScreenEffects — Full-screen particle/visual effects triggered by events.
	 * Each event type has a unique effect that covers the entire overlay:
	 *
	 *   follow  → Falling hearts + soft pink cloud wash
	 *   sub     → Cascading stars + purple aurora shimmer
	 *   raid    → Lightning bolts + electric ripple pulse
	 *   cheer   → Floating gem sparkles + golden confetti rain
	 *
	 * Themed to match the Cumulus cloud/rain vtuber aesthetic.
	 */

	type EffectType = 'follow' | 'sub' | 'raid' | 'cheer';

	interface ActiveEffect {
		id: string;
		type: EffectType;
		phase: 'active' | 'fading';
	}

	let effects: ActiveEffect[] = $state([]);
	let effectCounter = 0;

	/**
	 * Trigger a screen effect. Called externally via bind:this.
	 */
	export function trigger(type: EffectType) {
		effectCounter++;
		const id = `fx-${effectCounter}`;
		const effect: ActiveEffect = { id, type, phase: 'active' };
		effects = [...effects, effect];

		// Active phase — particles animate
		setTimeout(() => {
			effects = effects.map((e) => (e.id === id ? { ...e, phase: 'fading' } : e));
		}, 3200);

		// Cleanup after fade
		setTimeout(() => {
			effects = effects.filter((e) => e.id !== id);
		}, 4200);
	}

	// Particle generation helpers
	function sr(seed: number) {
		const x = Math.sin(seed * 9301 + 49297) * 49311;
		return x - Math.floor(x);
	}

	function makeParticles(effectId: string, count: number) {
		return Array.from({ length: count }, (_, i) => ({
			i,
			x: sr(i * 7 + effectId.length) * 100,
			delay: sr(i * 13 + 3) * 1.8,
			dur: 2.2 + sr(i * 17 + 5) * 1.6,
			size: 0.6 + sr(i * 23 + 7) * 0.8,
			drift: (sr(i * 29 + 11) - 0.5) * 120,
			rotation: sr(i * 31 + 13) * 360,
			opacity: 0.4 + sr(i * 37 + 17) * 0.6
		}));
	}
</script>

{#each effects as effect (effect.id)}
	<div
		class="screen-effect effect-{effect.type}"
		class:fading={effect.phase === 'fading'}
		aria-hidden="true"
	>
		<!-- Atmospheric wash layer -->
		<div class="wash"></div>

		<!-- ═══ Follow: Falling hearts ═══ -->
		{#if effect.type === 'follow'}
			{#each makeParticles(effect.id, 30) as p}
				<div
					class="particle heart"
					style:--px="{p.x}%"
					style:--delay="{p.delay}s"
					style:--dur="{p.dur}s"
					style:--size={p.size}
					style:--drift="{p.drift}px"
					style:--rot="{p.rotation}deg"
					style:--op={p.opacity}
				>
					<svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
						<path
							d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
						/>
					</svg>
				</div>
			{/each}
			<!-- Extra: tiny raindrop hearts (unique to cloud theme) -->
			{#each makeParticles(effect.id + 'b', 12) as p}
				<div
					class="particle droplet-heart"
					style:--px="{p.x}%"
					style:--delay="{p.delay + 0.4}s"
					style:--dur="{p.dur + 0.5}s"
					style:--size={p.size * 0.5}
					style:--drift="{p.drift * 0.4}px"
					style:--op={p.opacity * 0.6}
				>
					♡
				</div>
			{/each}
		{/if}

		<!-- ═══ Sub: Cascading stars + cloud bursts ═══ -->
		{#if effect.type === 'sub'}
			{#each makeParticles(effect.id, 25) as p}
				<div
					class="particle star"
					style:--px="{p.x}%"
					style:--delay="{p.delay}s"
					style:--dur="{p.dur}s"
					style:--size={p.size}
					style:--drift="{p.drift}px"
					style:--rot="{p.rotation}deg"
					style:--op={p.opacity}
				>
					<svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
						<path
							d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
						/>
					</svg>
				</div>
			{/each}
			<!-- Cloud puffs that drift and fade -->
			{#each makeParticles(effect.id + 'c', 8) as p}
				<div
					class="particle cloud-puff"
					style:--px="{p.x}%"
					style:--delay="{p.delay * 0.6}s"
					style:--dur="{p.dur + 1}s"
					style:--size={p.size * 2.5}
					style:--drift="{p.drift * 0.6}px"
					style:--op={p.opacity * 0.3}
				>
					<svg viewBox="0 0 64 40" fill="currentColor" width="100%" height="100%">
						<ellipse cx="32" cy="28" rx="28" ry="12" />
						<circle cx="18" cy="20" r="14" />
						<circle cx="34" cy="14" r="16" />
						<circle cx="48" cy="22" r="12" />
					</svg>
				</div>
			{/each}
		{/if}

		<!-- ═══ Raid: Lightning + electric particles ═══ -->
		{#if effect.type === 'raid'}
			<!-- Lightning bolts -->
			{#each makeParticles(effect.id, 6) as p}
				<div
					class="particle lightning-bolt"
					style:--px="{10 + p.x * 0.8}%"
					style:--delay="{p.delay * 0.3}s"
					style:--dur="0.15s"
					style:--size={p.size * 1.4}
					style:--op={p.opacity}
				>
					<svg viewBox="0 0 24 48" fill="currentColor" width="100%" height="100%">
						<path d="M14 0L6 20h6L8 48l14-28h-7L22 0z" />
					</svg>
				</div>
			{/each}
			<!-- Electric sparks -->
			{#each makeParticles(effect.id + 'e', 35) as p}
				<div
					class="particle spark"
					style:--px="{p.x}%"
					style:--delay="{p.delay * 0.5}s"
					style:--dur="{p.dur * 0.6}s"
					style:--size={p.size * 0.4}
					style:--drift="{p.drift * 1.5}px"
					style:--op={p.opacity}
				></div>
			{/each}
			<!-- Screen flash -->
			<div class="screen-flash"></div>
		{/if}

		<!-- ═══ Cheer: Gem sparkles + confetti ═══ -->
		{#if effect.type === 'cheer'}
			{#each makeParticles(effect.id, 35) as p}
				<div
					class="particle gem"
					style:--px="{p.x}%"
					style:--delay="{p.delay}s"
					style:--dur="{p.dur}s"
					style:--size={p.size * 0.7}
					style:--drift="{p.drift}px"
					style:--rot="{p.rotation}deg"
					style:--op={p.opacity}
					style:--hue={(p.i * 40 + 120) % 360}
				>
					<svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
						<path d="M12 2L9 9H2l6 5-2.5 8L12 17l6.5 5L16 14l6-5h-7z" />
					</svg>
				</div>
			{/each}
			<!-- Confetti ribbons -->
			{#each makeParticles(effect.id + 'r', 20) as p}
				<div
					class="particle confetti"
					style:--px="{p.x}%"
					style:--delay="{p.delay * 0.8}s"
					style:--dur="{p.dur + 0.5}s"
					style:--size={p.size}
					style:--drift="{p.drift * 1.2}px"
					style:--rot="{p.rotation}deg"
					style:--op={p.opacity * 0.8}
					style:--hue={(p.i * 65 + 80) % 360}
				></div>
			{/each}
		{/if}
	</div>
{/each}

<style>
	/* ── Base effect layer ── */
	.screen-effect {
		position: fixed;
		inset: 0;
		pointer-events: none;
		z-index: 200;
		overflow: hidden;
	}

	.screen-effect.fading {
		animation: effect-fadeout 1s ease-out forwards;
	}

	/* ── Atmospheric wash ── */
	.wash {
		position: absolute;
		inset: 0;
		opacity: 0;
		animation: wash-in 0.8s ease-out 0.1s forwards;
	}

	.fading .wash {
		animation: wash-out 0.8s ease-out forwards;
	}

	.effect-follow .wash {
		background: radial-gradient(
			ellipse at 50% 0%,
			oklch(0.75 0.18 350 / 0.12) 0%,
			oklch(0.8 0.12 350 / 0.06) 40%,
			transparent 70%
		);
	}

	.effect-sub .wash {
		background: radial-gradient(
			ellipse at 50% 0%,
			oklch(0.6 0.18 280 / 0.14) 0%,
			oklch(0.7 0.12 270 / 0.07) 40%,
			transparent 70%
		);
	}

	.effect-raid .wash {
		background: radial-gradient(
			ellipse at 50% 0%,
			oklch(0.85 0.15 80 / 0.15) 0%,
			oklch(0.7 0.1 70 / 0.06) 35%,
			transparent 65%
		);
	}

	.effect-cheer .wash {
		background: radial-gradient(
			ellipse at 50% 0%,
			oklch(0.8 0.14 150 / 0.12) 0%,
			oklch(0.75 0.1 160 / 0.06) 40%,
			transparent 70%
		);
	}

	/* ── Particle base ── */
	.particle {
		position: absolute;
		top: -40px;
		left: var(--px);
		pointer-events: none;
		will-change: transform, opacity;
	}

	/* ═══ FOLLOW — Hearts ═══ */
	.heart {
		width: calc(16px * var(--size));
		height: calc(16px * var(--size));
		color: oklch(0.72 0.2 350);
		filter: drop-shadow(0 0 4px oklch(0.72 0.2 350 / 0.5));
		animation: heart-fall var(--dur) var(--delay) cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
	}

	.droplet-heart {
		font-size: calc(14px * var(--size));
		color: oklch(0.78 0.14 350 / var(--op));
		filter: drop-shadow(0 0 3px oklch(0.78 0.14 350 / 0.3));
		animation: heart-fall var(--dur) var(--delay) ease-out forwards;
	}

	@keyframes heart-fall {
		0% {
			opacity: 0;
			transform: translateY(0) translateX(0) rotate(var(--rot)) scale(0.3);
		}
		8% {
			opacity: var(--op);
			transform: translateY(40px) translateX(calc(var(--drift) * 0.1)) rotate(var(--rot)) scale(1);
		}
		50% {
			opacity: var(--op);
			transform: translateY(540px) translateX(calc(var(--drift) * 0.6))
				rotate(calc(var(--rot) + 30deg)) scale(0.9);
		}
		100% {
			opacity: 0;
			transform: translateY(1120px) translateX(var(--drift)) rotate(calc(var(--rot) + 60deg))
				scale(0.5);
		}
	}

	/* ═══ SUB — Stars ═══ */
	.star {
		width: calc(20px * var(--size));
		height: calc(20px * var(--size));
		color: oklch(0.7 0.18 280);
		filter: drop-shadow(0 0 6px oklch(0.65 0.22 280 / 0.6));
		animation: star-cascade var(--dur) var(--delay) ease-out forwards;
	}

	.cloud-puff {
		width: calc(40px * var(--size));
		height: calc(25px * var(--size));
		color: oklch(0.88 0.06 270 / var(--op));
		filter: blur(3px);
		animation: cloud-drift var(--dur) var(--delay) ease-out forwards;
	}

	@keyframes star-cascade {
		0% {
			opacity: 0;
			transform: translateY(0) translateX(0) rotate(0deg) scale(0);
		}
		10% {
			opacity: var(--op);
			transform: translateY(50px) translateX(calc(var(--drift) * 0.08)) rotate(45deg) scale(1.2);
		}
		30% {
			opacity: var(--op);
			transform: translateY(250px) translateX(calc(var(--drift) * 0.3))
				rotate(calc(var(--rot) * 0.5)) scale(1);
		}
		70% {
			opacity: calc(var(--op) * 0.7);
		}
		100% {
			opacity: 0;
			transform: translateY(1120px) translateX(var(--drift)) rotate(var(--rot)) scale(0.3);
		}
	}

	@keyframes cloud-drift {
		0% {
			opacity: 0;
			transform: translateY(-20px) translateX(0) scale(0.4);
		}
		15% {
			opacity: var(--op);
			transform: translateY(80px) translateX(calc(var(--drift) * 0.2)) scale(1);
		}
		100% {
			opacity: 0;
			transform: translateY(600px) translateX(var(--drift)) scale(1.3);
		}
	}

	/* ═══ RAID — Lightning + sparks ═══ */
	.lightning-bolt {
		width: calc(32px * var(--size));
		height: calc(80px * var(--size));
		color: oklch(0.92 0.14 80);
		filter: drop-shadow(0 0 12px oklch(0.9 0.16 80 / 0.8))
			drop-shadow(0 0 30px oklch(0.85 0.12 80 / 0.4));
		animation: lightning-flash 0.6s var(--delay) steps(2) forwards;
		transform-origin: top center;
	}

	.spark {
		width: calc(5px * var(--size));
		height: calc(5px * var(--size));
		border-radius: 50%;
		background: oklch(0.95 0.12 80);
		box-shadow:
			0 0 6px oklch(0.9 0.14 80 / 0.8),
			0 0 12px oklch(0.85 0.1 60 / 0.4);
		animation: spark-scatter var(--dur) var(--delay) ease-out forwards;
	}

	.screen-flash {
		position: absolute;
		inset: 0;
		background: oklch(0.97 0.05 80 / 0.25);
		animation: flash-pulse 0.3s ease-out forwards;
	}

	@keyframes lightning-flash {
		0% {
			opacity: 0;
			transform: translateY(0) scaleY(0) scaleX(0.8);
		}
		15% {
			opacity: var(--op);
			transform: translateY(0) scaleY(1) scaleX(1);
		}
		30% {
			opacity: var(--op);
		}
		45% {
			opacity: 0.1;
		}
		55% {
			opacity: calc(var(--op) * 0.8);
		}
		70% {
			opacity: 0;
		}
		85% {
			opacity: calc(var(--op) * 0.4);
		}
		100% {
			opacity: 0;
			transform: translateY(0) scaleY(1) scaleX(1);
		}
	}

	@keyframes spark-scatter {
		0% {
			opacity: 0;
			transform: translateY(0) translateX(0) scale(0);
		}
		10% {
			opacity: var(--op);
			transform: translateY(30px) translateX(calc(var(--drift) * 0.1)) scale(1.5);
		}
		40% {
			opacity: var(--op);
		}
		100% {
			opacity: 0;
			transform: translateY(1000px) translateX(var(--drift)) scale(0.2);
		}
	}

	@keyframes flash-pulse {
		0% {
			opacity: 0;
		}
		15% {
			opacity: 1;
		}
		40% {
			opacity: 0.15;
		}
		55% {
			opacity: 0.5;
		}
		100% {
			opacity: 0;
		}
	}

	/* ═══ CHEER — Gems + confetti ═══ */
	.gem {
		width: calc(14px * var(--size));
		height: calc(14px * var(--size));
		color: oklch(0.75 0.18 var(--hue));
		filter: drop-shadow(0 0 5px oklch(0.7 0.16 var(--hue) / 0.6));
		animation: gem-shower var(--dur) var(--delay) ease-out forwards;
	}

	.confetti {
		width: calc(6px * var(--size));
		height: calc(14px * var(--size));
		background: oklch(0.75 0.2 var(--hue));
		border-radius: 1px;
		animation: confetti-fall var(--dur) var(--delay) ease-out forwards;
	}

	@keyframes gem-shower {
		0% {
			opacity: 0;
			transform: translateY(0) translateX(0) rotate(0deg) scale(0);
		}
		8% {
			opacity: var(--op);
			transform: translateY(40px) translateX(calc(var(--drift) * 0.05)) rotate(20deg) scale(1.1);
		}
		35% {
			opacity: var(--op);
			transform: translateY(350px) translateX(calc(var(--drift) * 0.4))
				rotate(calc(var(--rot) * 0.5)) scale(0.9);
		}
		100% {
			opacity: 0;
			transform: translateY(1120px) translateX(var(--drift)) rotate(var(--rot)) scale(0.3);
		}
	}

	@keyframes confetti-fall {
		0% {
			opacity: 0;
			transform: translateY(0) translateX(0) rotateX(0) rotateZ(0deg) scale(0.5);
		}
		10% {
			opacity: var(--op);
			transform: translateY(60px) translateX(calc(var(--drift) * 0.1)) rotateX(90deg) rotateZ(45deg)
				scale(1);
		}
		50% {
			opacity: var(--op);
			transform: translateY(540px) translateX(calc(var(--drift) * 0.5)) rotateX(540deg)
				rotateZ(calc(var(--rot) * 0.5)) scale(0.9);
		}
		100% {
			opacity: 0;
			transform: translateY(1120px) translateX(var(--drift)) rotateX(1080deg) rotateZ(var(--rot))
				scale(0.4);
		}
	}

	/* ── Fade animations ── */
	@keyframes wash-in {
		0% {
			opacity: 0;
		}
		100% {
			opacity: 1;
		}
	}

	@keyframes wash-out {
		0% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	@keyframes effect-fadeout {
		0% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
</style>
