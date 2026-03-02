<script lang="ts">
	/**
	 * EventAlert — Animated alerts that descend from the top of the screen.
	 * Every event type enters from above with its own character:
	 *
	 *   follow  → Soft float-down like a feather, gentle sway
	 *   sub     → Spiraling descent with star trail
	 *   raid    → Fast slam-down with impact bounce
	 *   cheer   → Playful tumble-down with sparkle burst
	 *
	 * Emits 'effect' events to trigger the ScreenEffects layer.
	 */
	type AlertType = 'follow' | 'sub' | 'raid' | 'cheer';

	interface Alert {
		id: string;
		type: AlertType;
		username: string;
		detail?: string;
		phase: 'enter' | 'hold' | 'exit' | 'done';
	}

	interface Props {
		oneffect?: (type: AlertType) => void;
		mockMode?: boolean;
		liveAlert?: { id: string; type: AlertType; username: string; detail?: string } | null;
	}

	let { oneffect, mockMode = false, liveAlert = null }: Props = $props();

	const alertConfig: Record<
		AlertType,
		{ icon: string; label: string; accent: string; glow: string; accentSoft: string }
	> = {
		follow: {
			icon: '♡',
			label: 'new follower!',
			accent: 'oklch(0.72 0.2 350)',
			glow: 'oklch(0.72 0.2 350 / 0.35)',
			accentSoft: 'oklch(0.85 0.12 350 / 0.15)'
		},
		sub: {
			icon: '★',
			label: 'new subscriber!',
			accent: 'oklch(0.62 0.2 275)',
			glow: 'oklch(0.62 0.2 275 / 0.35)',
			accentSoft: 'oklch(0.75 0.14 275 / 0.15)'
		},
		raid: {
			icon: '⚡',
			label: 'incoming raid!',
			accent: 'oklch(0.78 0.16 80)',
			glow: 'oklch(0.78 0.16 80 / 0.35)',
			accentSoft: 'oklch(0.85 0.1 80 / 0.15)'
		},
		cheer: {
			icon: '✦',
			label: 'cheered!',
			accent: 'oklch(0.68 0.18 155)',
			glow: 'oklch(0.68 0.18 155 / 0.35)',
			accentSoft: 'oklch(0.8 0.12 155 / 0.15)'
		}
	};

	const mockNames = [
		'mistymorning',
		'skybreaker',
		'foggy_lens',
		'nimbus_nine',
		'cloudpuff',
		'thunderpaws',
		'petrichor_',
		'drizzlebit',
		'rainonroof',
		'cumulostratus',
		'stormwatch',
		'rainydays_tv',
		'dewdrop_',
		'cirrus_sky',
		'monsoon_mel',
		'hazelrain'
	];

	let alertQueue: Alert[] = $state([]);
	let currentAlert: Alert | null = $state(null);
	let alertCounter = 0;
	let processing = false;
	let lastLiveAlertId: string | null = null;

	function createMockAlert(): Alert {
		const types: AlertType[] = ['follow', 'sub', 'raid', 'cheer'];
		const weights = [0.4, 0.25, 0.15, 0.2];
		let r = Math.random();
		let type: AlertType = 'follow';
		for (let i = 0; i < weights.length; i++) {
			r -= weights[i];
			if (r <= 0) {
				type = types[i];
				break;
			}
		}

		const username = mockNames[Math.floor(Math.random() * mockNames.length)];
		alertCounter++;

		let detail: string | undefined;
		if (type === 'sub') {
			const months = Math.random() > 0.4 ? Math.floor(Math.random() * 24 + 1) : 0;
			detail = months > 0 ? `${months} month resub` : 'new sub!';
		} else if (type === 'raid') {
			detail = `${Math.floor(Math.random() * 80 + 5)} viewers`;
		} else if (type === 'cheer') {
			const bits = [100, 250, 500, 1000, 5000][Math.floor(Math.random() * 5)];
			detail = `${bits} bits`;
		}

		return {
			id: `alert-${alertCounter}`,
			type,
			username,
			detail,
			phase: 'enter'
		};
	}

	async function showAlert(alert: Alert) {
		currentAlert = { ...alert, phase: 'enter' };

		// Fire screen effect at the moment the alert starts entering
		oneffect?.(alert.type);

		// Enter phase — dropping in from the top
		await new Promise((r) => setTimeout(r, 800));

		// Hold phase
		currentAlert = { ...currentAlert!, phase: 'hold' };
		await new Promise((r) => setTimeout(r, 2800));

		// Exit phase — ascend back up
		currentAlert = { ...currentAlert!, phase: 'exit' };
		await new Promise((r) => setTimeout(r, 650));

		currentAlert = null;
	}

	function queueAlert(alert: Alert) {
		alertQueue = [...alertQueue, alert];
		void processQueue();
	}

	async function processQueue() {
		if (processing) return;
		processing = true;

		while (alertQueue.length > 0) {
			const next = alertQueue[0];
			alertQueue = alertQueue.slice(1);
			await showAlert(next);
			await new Promise((r) => setTimeout(r, 500));
		}

		processing = false;
	}

	// Mock alert injection
	$effect(() => {
		if (!mockMode) return;

		function scheduleAlert() {
			const alert = createMockAlert();
			queueAlert(alert);
			const nextDelay = 6000 + Math.random() * 10000;
			timeout = setTimeout(scheduleAlert, nextDelay);
		}

		let timeout = setTimeout(scheduleAlert, 3000);
		return () => clearTimeout(timeout);
	});

	$effect(() => {
		if (mockMode || !liveAlert) return;
		if (liveAlert.id === lastLiveAlertId) return;
		lastLiveAlertId = liveAlert.id;

		queueAlert({
			id: liveAlert.id,
			type: liveAlert.type,
			username: liveAlert.username,
			detail: liveAlert.detail,
			phase: 'enter'
		});
	});
</script>

{#if currentAlert}
	{@const cfg = alertConfig[currentAlert.type]}
	<div
		class="alert-container alert-{currentAlert.type}"
		class:phase-enter={currentAlert.phase === 'enter'}
		class:phase-hold={currentAlert.phase === 'hold'}
		class:phase-exit={currentAlert.phase === 'exit'}
		style:--accent={cfg.accent}
		style:--glow={cfg.glow}
		style:--accent-soft={cfg.accentSoft}
	>
		<!-- Glow bloom behind the card -->
		<div class="alert-glow"></div>

		<!-- Trailing particles from top -->
		<div class="trail">
			{#each Array(8) as _, i}
				<div class="trail-dot" style:--ti={i} style:--tx="{((i * 30 + 10) % 80) + 10}%"></div>
			{/each}
		</div>

		<div class="alert-card">
			<!-- Accent line at top of card -->
			<div class="card-accent-line"></div>

			<div class="alert-body">
				<div class="alert-icon-wrap">
					<span class="alert-icon">{cfg.icon}</span>
				</div>
				<div class="alert-content">
					<span class="alert-label">{cfg.label}</span>
					<span class="alert-username">{currentAlert.username}</span>
					{#if currentAlert.detail}
						<span class="alert-detail">{currentAlert.detail}</span>
					{/if}
				</div>
			</div>

			<!-- Inner sparkles -->
			{#each Array(6) as _, i}
				<div
					class="sparkle"
					style:--si={i}
					style:--sx="{((i * 55 + 15) % 90) + 5}%"
					style:--sy="{((i * 40 + 10) % 80) + 10}%"
				></div>
			{/each}
		</div>
	</div>
{/if}

<style>
	.alert-container {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 12px;
	}

	/* ── Glow bloom ── */
	.alert-glow {
		position: absolute;
		inset: -16px;
		border-radius: 28px;
		background: radial-gradient(ellipse at center, var(--glow), transparent 70%);
		opacity: 0;
		pointer-events: none;
		z-index: 0;
	}

	.phase-enter .alert-glow {
		animation: glow-bloom 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
	}
	.phase-hold .alert-glow {
		opacity: 1;
		animation: glow-pulse 2.5s ease-in-out infinite;
	}
	.phase-exit .alert-glow {
		animation: glow-fade 0.5s ease-out forwards;
	}

	/* ── Trail particles from top ── */
	.trail {
		position: absolute;
		top: -120px;
		left: 0;
		right: 0;
		height: 140px;
		pointer-events: none;
	}

	.trail-dot {
		position: absolute;
		width: 3px;
		height: 3px;
		border-radius: 50%;
		background: var(--accent);
		left: var(--tx);
		top: calc(var(--ti) * 14px);
		opacity: 0;
	}

	.phase-enter .trail-dot {
		animation: trail-fall 0.6s calc(var(--ti) * 0.06s) ease-out forwards;
	}
	.phase-hold .trail-dot {
		animation: trail-float 2s calc(var(--ti) * 0.2s) ease-in-out infinite;
	}
	.phase-exit .trail-dot {
		opacity: 0;
		transition: opacity 0.3s ease;
	}

	/* ── Card ── */
	.alert-card {
		position: relative;
		background: var(--overlay-card-bg);
		border: 1.5px solid var(--overlay-glass-border);
		border-top: 2.5px solid var(--accent);
		border-radius: 14px;
		padding: 0;
		overflow: hidden;
		z-index: 1;
		box-shadow:
			0 2px 8px var(--overlay-card-shadow),
			0 8px 28px var(--overlay-card-shadow-soft),
			0 0 24px var(--glow),
			inset 0 1px 0 oklch(1 0 0 / 0.15);
		/* Subtle diagonal stripe texture (avatar's outfit) */
		background-image: repeating-linear-gradient(
			-55deg,
			var(--overlay-stripe-b) 0px,
			var(--overlay-stripe-b) 1px,
			transparent 1px,
			transparent 8px
		);
		background-blend-mode: overlay;
	}

	.card-accent-line {
		height: 2px;
		background: linear-gradient(
			90deg,
			transparent 0%,
			var(--accent) 20%,
			var(--accent) 80%,
			transparent 100%
		);
		opacity: 0.5;
	}

	.alert-body {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 20px 12px 14px;
	}

	.alert-icon-wrap {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 38px;
		height: 38px;
		border-radius: 10px;
		background: linear-gradient(135deg, var(--accent), oklch(from var(--accent) l c h / 0.7));
		flex-shrink: 0;
		box-shadow:
			0 2px 8px var(--glow),
			inset 0 1px 0 oklch(1 0 0 / 0.2);
	}

	.alert-icon {
		font-size: 18px;
		filter: brightness(1.8) drop-shadow(0 1px 2px oklch(0 0 0 / 0.2));
	}

	.alert-content {
		display: flex;
		flex-direction: column;
		gap: 1px;
	}

	.alert-label {
		font-family: var(--font-sans);
		font-size: 10px;
		font-weight: 700;
		color: var(--accent);
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.alert-username {
		font-family: var(--font-sans);
		font-size: 16px;
		font-weight: 800;
		color: var(--overlay-glass-text);
		letter-spacing: -0.01em;
	}

	.alert-detail {
		font-family: var(--font-sans);
		font-size: 11px;
		font-weight: 600;
		color: var(--overlay-glass-text-muted);
	}

	/* ── Sparkles inside card ── */
	.sparkle {
		position: absolute;
		width: 3px;
		height: 3px;
		border-radius: 50%;
		background: var(--accent);
		left: var(--sx);
		top: var(--sy);
		opacity: 0;
		pointer-events: none;
		z-index: 2;
	}

	.phase-enter .sparkle,
	.phase-hold .sparkle {
		animation: sparkle-drift 1.8s calc(var(--si) * 0.15s) ease-out infinite;
	}

	/* ═══════════════════════════════════════
	   ALL ENTRIES: FROM THE TOP
	   ═══════════════════════════════════════ */

	/* ── Follow: Feather float from top ── */
	.alert-follow.phase-enter .alert-card {
		animation: follow-descend 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	.alert-follow.phase-hold .alert-card {
		animation: gentle-sway 3.5s ease-in-out infinite;
	}
	.alert-follow.phase-exit .alert-card {
		animation: ascend-out 0.65s cubic-bezier(0.55, 0, 1, 0.45) both;
	}

	/* ── Sub: Spiral descent from top ── */
	.alert-sub.phase-enter .alert-card {
		animation: sub-spiral-down 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	.alert-sub.phase-hold .alert-card {
		animation: shimmer-pulse 2.2s ease-in-out infinite;
	}
	.alert-sub.phase-exit .alert-card {
		animation: ascend-spin-out 0.65s cubic-bezier(0.55, 0, 1, 0.45) both;
	}

	/* ── Raid: Impact slam from top ── */
	.alert-raid.phase-enter .alert-card {
		animation: raid-slam-down 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
	}
	.alert-raid.phase-hold .alert-card {
		animation: electric-rumble 0.35s ease-in-out infinite;
	}
	.alert-raid.phase-exit .alert-card {
		animation: ascend-fast-out 0.5s cubic-bezier(0.55, 0, 1, 0.45) both;
	}

	/* ── Cheer: Bouncy tumble from top ── */
	.alert-cheer.phase-enter .alert-card {
		animation: cheer-tumble-down 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	.alert-cheer.phase-hold .alert-card {
		animation: wiggle-bounce 1.8s ease-in-out infinite;
	}
	.alert-cheer.phase-exit .alert-card {
		animation: ascend-pop-out 0.6s cubic-bezier(0.55, 0, 1, 0.45) both;
	}

	/* ═══════════════════════════════════════
	   KEYFRAMES — ENTER (all from top)
	   ═══════════════════════════════════════ */

	/* Follow — gentle feather-like descent with sway */
	@keyframes follow-descend {
		0% {
			opacity: 0;
			transform: translateY(-180px) rotate(-5deg) scale(0.85);
		}
		40% {
			opacity: 1;
			transform: translateY(12px) rotate(2deg) scale(1.04);
		}
		65% {
			transform: translateY(-6px) rotate(-1deg) scale(0.98);
		}
		80% {
			transform: translateY(3px) rotate(0.5deg) scale(1.01);
		}
		100% {
			opacity: 1;
			transform: translateY(0) rotate(0deg) scale(1);
		}
	}

	/* Sub — spiraling descent with rotation */
	@keyframes sub-spiral-down {
		0% {
			opacity: 0;
			transform: translateY(-200px) rotate(-15deg) scale(0.3);
		}
		30% {
			opacity: 1;
			transform: translateY(10px) rotate(6deg) scale(1.1);
		}
		50% {
			transform: translateY(-8px) rotate(-3deg) scale(0.96);
		}
		70% {
			transform: translateY(4px) rotate(1.5deg) scale(1.03);
		}
		85% {
			transform: translateY(-2px) rotate(-0.5deg) scale(0.99);
		}
		100% {
			opacity: 1;
			transform: translateY(0) rotate(0deg) scale(1);
		}
	}

	/* Raid — fast heavy slam from top with impact */
	@keyframes raid-slam-down {
		0% {
			opacity: 0;
			transform: translateY(-300px) scaleX(0.9) scaleY(1.1);
		}
		25% {
			opacity: 1;
			transform: translateY(6px) scaleX(1.08) scaleY(0.94);
		}
		40% {
			transform: translateY(-4px) scaleX(0.97) scaleY(1.03);
		}
		55% {
			transform: translateY(2px) scaleX(1.02) scaleY(0.99);
		}
		70% {
			transform: translateY(-1px) scaleX(0.99) scaleY(1.01);
		}
		100% {
			opacity: 1;
			transform: translateY(0) scaleX(1) scaleY(1);
		}
	}

	/* Cheer — playful tumble with rotation bounce */
	@keyframes cheer-tumble-down {
		0% {
			opacity: 0;
			transform: translateY(-160px) rotate(12deg) scale(0.6);
		}
		30% {
			opacity: 1;
			transform: translateY(15px) rotate(-6deg) scale(1.08);
		}
		50% {
			transform: translateY(-10px) rotate(4deg) scale(0.95);
		}
		65% {
			transform: translateY(5px) rotate(-2deg) scale(1.03);
		}
		80% {
			transform: translateY(-2px) rotate(1deg) scale(0.99);
		}
		100% {
			opacity: 1;
			transform: translateY(0) rotate(0deg) scale(1);
		}
	}

	/* ═══════════════════════════════════════
	   KEYFRAMES — HOLD
	   ═══════════════════════════════════════ */

	@keyframes gentle-sway {
		0%,
		100% {
			transform: translateY(0) rotate(0deg);
		}
		25% {
			transform: translateY(-3px) rotate(0.8deg);
		}
		50% {
			transform: translateY(-5px) rotate(-0.3deg);
		}
		75% {
			transform: translateY(-2px) rotate(0.4deg);
		}
	}

	@keyframes shimmer-pulse {
		0%,
		100% {
			transform: scale(1) rotate(0deg);
			filter: brightness(1);
		}
		50% {
			transform: scale(1.015) rotate(0.3deg);
			filter: brightness(1.03);
		}
	}

	@keyframes electric-rumble {
		0%,
		100% {
			transform: translateX(0) translateY(0);
		}
		20% {
			transform: translateX(-1.5px) translateY(-0.5px);
		}
		40% {
			transform: translateX(1px) translateY(0.5px);
		}
		60% {
			transform: translateX(-0.5px) translateY(-1px);
		}
		80% {
			transform: translateX(1.5px) translateY(0px);
		}
	}

	@keyframes wiggle-bounce {
		0%,
		100% {
			transform: rotate(0deg) translateY(0);
		}
		15% {
			transform: rotate(2.5deg) translateY(-2px);
		}
		30% {
			transform: rotate(-2deg) translateY(0);
		}
		45% {
			transform: rotate(1.5deg) translateY(-1px);
		}
		60% {
			transform: rotate(-1deg) translateY(0);
		}
		75% {
			transform: rotate(0.5deg) translateY(-1px);
		}
	}

	/* ═══════════════════════════════════════
	   KEYFRAMES — EXIT (all ascend back up)
	   ═══════════════════════════════════════ */

	@keyframes ascend-out {
		0% {
			opacity: 1;
			transform: translateY(0) scale(1) rotate(0deg);
		}
		100% {
			opacity: 0;
			transform: translateY(-120px) scale(0.8) rotate(3deg);
		}
	}

	@keyframes ascend-spin-out {
		0% {
			opacity: 1;
			transform: translateY(0) scale(1) rotate(0deg);
		}
		100% {
			opacity: 0;
			transform: translateY(-140px) scale(0.4) rotate(20deg);
		}
	}

	@keyframes ascend-fast-out {
		0% {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
		100% {
			opacity: 0;
			transform: translateY(-250px) scaleY(1.2) scaleX(0.85);
		}
	}

	@keyframes ascend-pop-out {
		0% {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
		25% {
			transform: translateY(8px) scale(1.1);
		}
		100% {
			opacity: 0;
			transform: translateY(-130px) scale(0.5) rotate(-8deg);
		}
	}

	/* ═══════════════════════════════════════
	   KEYFRAMES — DECORATIVE
	   ═══════════════════════════════════════ */

	@keyframes glow-bloom {
		0% {
			opacity: 0;
			transform: scale(0.6);
		}
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}

	@keyframes glow-pulse {
		0%,
		100% {
			opacity: 0.6;
			transform: scale(1);
		}
		50% {
			opacity: 0.9;
			transform: scale(1.04);
		}
	}

	@keyframes glow-fade {
		0% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: scale(0.8);
		}
	}

	@keyframes trail-fall {
		0% {
			opacity: 0;
			transform: translateY(-30px);
		}
		40% {
			opacity: 0.7;
		}
		100% {
			opacity: 0;
			transform: translateY(100px);
		}
	}

	@keyframes trail-float {
		0%,
		100% {
			opacity: 0.3;
			transform: translateY(0);
		}
		50% {
			opacity: 0.6;
			transform: translateY(-8px);
		}
	}

	@keyframes sparkle-drift {
		0% {
			opacity: 0;
			transform: translateY(0) scale(0);
		}
		25% {
			opacity: 0.8;
			transform: translateY(-6px) scale(1.2);
		}
		100% {
			opacity: 0;
			transform: translateY(-20px) scale(0.3);
		}
	}
</style>
