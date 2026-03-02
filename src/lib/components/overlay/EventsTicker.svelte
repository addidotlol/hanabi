<script lang="ts">
	/**
	 * EventsTicker - Cycling event categories as scattered cards.
	 *
	 * Cards size to fit content and scatter at random horizontal
	 * positions. Clamped to stay within bounds. Header elements
	 * are also slightly rotated. Mock events inject randomly.
	 */

	interface EventItem {
		name: string;
		detail?: string;
		icon?: string;
	}

	interface TickerCategory {
		label: string;
		icon: string;
		items: EventItem[];
	}

	type LiveTickerEvent =
		| { id: string; type: 'follow'; displayName: string }
		| { id: string; type: 'subscription'; displayName: string; months?: number; isGift?: boolean }
		| { id: string; type: 'raid'; displayName: string; viewers: number }
		| { id: string; type: 'chat.message'; displayName: string };

	interface Props {
		mockMode?: boolean;
		liveEvent?: LiveTickerEvent | null;
	}

	let { mockMode = false, liveEvent = null }: Props = $props();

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
		'hazelrain',
		'puddlejumper',
		'overcast_',
		'snowmelt',
		'breezy_day'
	];

	function createLiveCategories(): TickerCategory[] {
		return [
			{ label: 'latest follows', icon: '\u2661', items: [] },
			{ label: 'latest subs', icon: '\u2605', items: [] },
			{ label: 'top chatters', icon: '\u2601', items: [] },
			{ label: 'recent raids', icon: '\u26A1', items: [] }
		];
	}

	function createMockCategories(): TickerCategory[] {
		return [
			{
				label: 'latest follows',
				icon: '\u2661',
				items: [
					{ name: 'mistymorning', detail: 'just now', icon: '\u2661' },
					{ name: 'skybreaker', detail: '2m ago', icon: '\u2661' },
					{ name: 'foggy_lens', detail: '5m ago', icon: '\u2661' },
					{ name: 'nimbus_nine', detail: '8m ago', icon: '\u2661' }
				]
			},
			{
				label: 'latest subs',
				icon: '\u2605',
				items: [
					{ name: 'cloudpuff', detail: '6 months', icon: '\u2605' },
					{ name: 'thunderpaws', detail: '2 months', icon: '\u2605' },
					{ name: 'petrichor_', detail: 'new!', icon: '\u2726' }
				]
			},
			{
				label: 'top chatters',
				icon: '\u2601',
				items: [
					{ name: 'cumulostratus', detail: '142 msgs', icon: '\u2601' },
					{ name: 'cloudpuff', detail: '98 msgs', icon: '\u2601' },
					{ name: 'drizzlebit', detail: '67 msgs', icon: '\u2601' }
				]
			},
			{
				label: 'recent raids',
				icon: '\u26A1',
				items: [
					{ name: 'stormwatch', detail: '24 viewers', icon: '\u26A1' },
					{ name: 'rainydays_tv', detail: '12 viewers', icon: '\u26A1' }
				]
			}
		];
	}

	let categories: TickerCategory[] = $state(createLiveCategories());

	let activeIndex = $state(0);
	let phase: 'in' | 'out' = $state('in');
	let lastLiveEventId: string | null = null;
	let chatterCounts: Record<string, number> = $state({});
	let lastMode: boolean | null = null;
	const visibleCategories = $derived(categories.filter((category) => category.items.length > 0));

	const rotations = [-1.0, 0.7, -0.5, 1.2];
	function cardRotation(i: number): number {
		return rotations[i % rotations.length];
	}

	// Predictable zigzag — cards alternate left-aligned and right-aligned
	function cardAlign(itemIndex: number): 'left' | 'right' {
		return itemIndex % 2 === 0 ? 'left' : 'right';
	}

	const headerLabelRot = $derived([-1.2, 0.8, -0.6, 1.0][activeIndex % 4]);
	const headerPipsRot = $derived([0.9, -1.1, 1.3, -0.7][activeIndex % 4]);

	async function cycle() {
		if (visibleCategories.length <= 1) return;
		phase = 'out';
		await new Promise((r) => setTimeout(r, 400));
		activeIndex = (activeIndex + 1) % visibleCategories.length;
		phase = 'in';
	}

	$effect(() => {
		if (lastMode === mockMode) return;
		lastMode = mockMode;
		categories = mockMode ? createMockCategories() : createLiveCategories();
		chatterCounts = {};
		lastLiveEventId = null;
		activeIndex = 0;
	});

	$effect(() => {
		if (visibleCategories.length === 0) {
			activeIndex = 0;
			phase = 'in';
			return;
		}

		if (activeIndex >= visibleCategories.length) {
			activeIndex = 0;
		}
	});

	// Mock event injection
	$effect(() => {
		if (!mockMode) return;

		function injectEvent() {
			const isFollow = Math.random() > 0.4;
			const name = mockNames[Math.floor(Math.random() * mockNames.length)];

			if (isFollow) {
				const follows = categories[0];
				const newItem: EventItem = { name, detail: 'just now', icon: '\u2661' };
				const updated = [newItem, ...follows.items.filter((n) => n.name !== name)].slice(0, 4);
				updated.forEach((item, i) => {
					if (i === 0) item.detail = 'just now';
					else if (i === 1) item.detail = '1m ago';
					else if (i === 2) item.detail = `${2 + i}m ago`;
					else item.detail = `${5 + i}m ago`;
				});
				categories[0] = { ...follows, items: updated };
			} else {
				const subs = categories[1];
				const isNew = Math.random() > 0.5;
				const months = isNew ? undefined : Math.floor(Math.random() * 24 + 1);
				const newItem: EventItem = {
					name,
					detail: isNew ? 'new!' : `${months} months`,
					icon: isNew ? '\u2726' : '\u2605'
				};
				const updated = [newItem, ...subs.items.filter((n) => n.name !== name)].slice(0, 4);
				categories[1] = { ...subs, items: updated };
			}

			const nextDelay = 4000 + Math.random() * 4000;
			timeout = setTimeout(injectEvent, nextDelay);
		}

		let timeout = setTimeout(injectEvent, 3000 + Math.random() * 3000);
		return () => clearTimeout(timeout);
	});

	$effect(() => {
		if (mockMode || !liveEvent) return;
		if (liveEvent.id === lastLiveEventId) return;
		lastLiveEventId = liveEvent.id;

		if (liveEvent.type === 'follow') {
			const follows = categories[0];
			const newItem: EventItem = {
				name: liveEvent.displayName,
				detail: 'just now',
				icon: '\u2661'
			};
			const updated = [
				newItem,
				...follows.items.filter((n) => n.name !== liveEvent.displayName)
			].slice(0, 4);
			updated.forEach((item, i) => {
				if (i === 0) item.detail = 'just now';
				else if (i === 1) item.detail = '1m ago';
				else if (i === 2) item.detail = `${2 + i}m ago`;
				else item.detail = `${5 + i}m ago`;
			});
			categories[0] = { ...follows, items: updated };
			return;
		}

		if (liveEvent.type === 'subscription') {
			const subs = categories[1];
			const detail = liveEvent.isGift
				? 'gifted sub'
				: liveEvent.months && liveEvent.months > 1
					? `${liveEvent.months} months`
					: 'new!';
			const newItem: EventItem = { name: liveEvent.displayName, detail, icon: '\u2605' };
			categories[1] = {
				...subs,
				items: [newItem, ...subs.items.filter((n) => n.name !== liveEvent.displayName)].slice(0, 4)
			};
			return;
		}

		if (liveEvent.type === 'raid') {
			const raids = categories[3];
			const newItem: EventItem = {
				name: liveEvent.displayName,
				detail: `${liveEvent.viewers} viewers`,
				icon: '\u26A1'
			};
			categories[3] = {
				...raids,
				items: [newItem, ...raids.items.filter((n) => n.name !== liveEvent.displayName)].slice(0, 4)
			};
			return;
		}

		if (liveEvent.type === 'chat.message') {
			const nextCount = (chatterCounts[liveEvent.displayName] ?? 0) + 1;
			chatterCounts = { ...chatterCounts, [liveEvent.displayName]: nextCount };
			const top = Object.entries(chatterCounts)
				.sort((a, b) => b[1] - a[1])
				.slice(0, 4)
				.map(([name, count]) => ({ name, detail: `${count} msgs`, icon: '\u2601' }));

			categories[2] = {
				...categories[2],
				items: top.length > 0 ? top : categories[2].items
			};
		}
	});

	$effect(() => {
		const interval = setInterval(cycle, 5000);
		return () => clearInterval(interval);
	});

	const active = $derived(visibleCategories[activeIndex]);
</script>

{#if visibleCategories.length > 0}
	<div class="events-stack">
		<!-- Header row -->
		<div class="events-header">
			{#key activeIndex}
				<div
					class="header-label"
					class:label-exit={phase === 'out'}
					style:--header-rot="{headerLabelRot}deg"
				>
					<span class="header-icon">{active.icon}</span>
					<span class="header-text">{active.label}</span>
				</div>
			{/key}
			{#if visibleCategories.length > 1}
				<div class="header-pips" style:--pips-rot="{headerPipsRot}deg">
					{#each visibleCategories as _, i}
						<span class="pip" class:active={i === activeIndex}></span>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Scattered cards -->
		<div class="cards-wrap">
			{#key activeIndex}
				{#each active.items as item, i}
					<div
						class="card-row"
						class:align-right={cardAlign(i) === 'right'}
						class:phase-out={phase === 'out'}
						style:--rot="{cardRotation(i)}deg"
						style:--stagger="{i * 80}ms"
						style:--bounce-extra="{(i % 2 === 0 ? 1 : -1) * 3}deg"
					>
						<div class="event-card">
							{#if item.icon}
								<span class="card-icon">{item.icon}</span>
							{/if}
							<span class="card-name">{item.name}</span>
							{#if item.detail}
								<span class="card-detail">{item.detail}</span>
							{/if}
						</div>
					</div>
				{/each}
			{/key}
		</div>
	</div>
{/if}

<style>
	.events-stack {
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: 100%;
	}

	.events-header {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		justify-content: space-between;
		padding: 4px 6px;
	}

	.header-label {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		background: var(--overlay-card-bg);
		border: 1.5px solid var(--overlay-card-border);
		border-radius: 10px;
		padding: 5px 13px;
		box-shadow:
			0 1px 3px var(--overlay-card-shadow),
			0 3px 8px var(--overlay-card-shadow-soft);
		transform: rotate(var(--header-rot));
		position: relative;
		overflow: hidden;
		animation: label-enter 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}

	.header-label.label-exit {
		animation: label-exit 0.35s cubic-bezier(0.55, 0, 1, 0.45) both;
	}

	/* Striped bottom accent (avatar sock stripes) */
	.header-label::after {
		content: '';
		position: absolute;
		left: 0;
		bottom: 0;
		width: 100%;
		height: 3px;
		background: repeating-linear-gradient(
			90deg,
			var(--overlay-mint) 0px,
			var(--overlay-mint) 4px,
			transparent 4px,
			transparent 7px
		);
		opacity: 0.4;
		border-radius: 0 0 8px 8px;
	}

	.header-icon {
		font-size: 11px;
		opacity: 0.65;
	}

	.header-text {
		font-family: var(--font-sans);
		font-size: 11px;
		font-weight: 700;
		color: var(--overlay-glass-text-muted);
		letter-spacing: 0.04em;
		text-transform: lowercase;
	}

	.header-pips {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		background: var(--overlay-card-bg);
		border: 1.5px solid var(--overlay-card-border);
		border-radius: 8px;
		padding: 5px 9px;
		box-shadow:
			0 1px 3px var(--overlay-card-shadow),
			0 3px 8px var(--overlay-card-shadow-soft);
		transform: rotate(var(--pips-rot));
		transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	.pip {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--overlay-glass-text-muted);
		opacity: 0.25;
		transition: all 0.4s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.pip.active {
		opacity: 1;
		background: var(--primary);
		box-shadow: 0 0 6px oklch(from var(--primary) l c h / 0.35);
	}

	/* ── Cards ── */
	.cards-wrap {
		display: flex;
		flex-direction: column;
		gap: 6px;
		width: 100%;
		padding: 2px 6px;
	}

	.card-row {
		display: flex;
		justify-content: flex-start;
		transform: rotate(var(--rot));
		animation: card-enter 0.55s var(--stagger) cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}

	.card-row.align-right {
		justify-content: flex-end;
	}

	.card-row.phase-out {
		animation: card-exit 0.3s var(--stagger) cubic-bezier(0.55, 0, 1, 0.45) both;
	}

	.event-card {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		width: fit-content;
		max-width: 100%;
		background: var(--overlay-card-bg);
		border: 1.5px solid var(--overlay-card-border);
		border-radius: 12px;
		padding: 7px 14px;
		box-shadow:
			0 1px 3px var(--overlay-card-shadow),
			0 4px 12px var(--overlay-card-shadow-soft);
		position: relative;
		/* Subtle diagonal stripe texture */
		background-image: repeating-linear-gradient(
			-55deg,
			var(--overlay-stripe-b) 0px,
			var(--overlay-stripe-b) 1px,
			transparent 1px,
			transparent 6px
		);
		background-blend-mode: overlay;
	}

	/* Tiny blush dot on every other card */
	.card-row:nth-child(odd) .event-card::before {
		content: '';
		position: absolute;
		top: 3px;
		right: 5px;
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: var(--overlay-blush);
		opacity: 0.2;
	}

	.card-icon {
		font-size: 11px;
		opacity: 0.55;
		flex-shrink: 0;
	}

	.card-name {
		font-family: var(--font-sans);
		font-size: 13px;
		font-weight: 700;
		color: var(--overlay-glass-text);
		letter-spacing: 0.01em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.card-detail {
		font-family: var(--font-sans);
		font-size: 10.5px;
		font-weight: 600;
		color: var(--overlay-glass-text-muted);
		letter-spacing: 0.02em;
		white-space: nowrap;
	}

	@keyframes card-enter {
		0% {
			opacity: 0;
			transform: rotate(calc(var(--rot) + var(--bounce-extra))) scale(0.75) translateY(-15px);
		}
		45% {
			opacity: 1;
			transform: rotate(calc(var(--rot) - 1.5deg)) scale(1.06) translateY(4px);
		}
		70% {
			transform: rotate(calc(var(--rot) + 0.8deg)) scale(0.98) translateY(-2px);
		}
		100% {
			opacity: 1;
			transform: rotate(var(--rot)) scale(1) translateY(0);
		}
	}

	@keyframes card-exit {
		0% {
			opacity: 1;
			transform: rotate(var(--rot)) scale(1) translateY(0);
		}
		25% {
			transform: rotate(calc(var(--rot) + 2deg)) scale(1.04) translateY(-5px);
		}
		100% {
			opacity: 0;
			transform: rotate(calc(var(--rot) - 5deg)) scale(0.8) translateY(20px);
		}
	}

	/* ── Header label transition ── */
	@keyframes label-enter {
		0% {
			opacity: 0;
			transform: rotate(calc(var(--header-rot) + 4deg)) scale(0.7) translateY(-12px);
		}
		50% {
			opacity: 1;
			transform: rotate(calc(var(--header-rot) - 1.5deg)) scale(1.06) translateY(3px);
		}
		75% {
			transform: rotate(calc(var(--header-rot) + 0.5deg)) scale(0.98) translateY(-1px);
		}
		100% {
			opacity: 1;
			transform: rotate(var(--header-rot)) scale(1) translateY(0);
		}
	}

	@keyframes label-exit {
		0% {
			opacity: 1;
			transform: rotate(var(--header-rot)) scale(1) translateY(0);
		}
		100% {
			opacity: 0;
			transform: rotate(calc(var(--header-rot) - 4deg)) scale(0.75) translateY(10px);
		}
	}
</style>
