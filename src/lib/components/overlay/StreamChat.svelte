<script lang="ts">
	/**
	 * StreamChat - frosted-glass chat bubbles with live mock messages.
	 * Uses Twitch-standard user colors with good contrast.
	 * Constrained within bounds with overflow handling.
	 */

	interface ChatMessage {
		id: string;
		displayName: string;
		color: string;
		content: ChatContentPart[];
		badges: Badge[];
		tilt: number;
		nudge: number;
	}

	type ChatContentPart =
		| { type: 'text'; value: string }
		| { type: 'emote'; name: string; src: string };

	type Badge = { id: string; version?: string };

	interface LiveChatMessage {
		id: string;
		displayName: string;
		color?: string;
		message: string;
		bttvEmotes?: BttvEmote[];
		seventvEmotes?: SevenTvEmote[];
		badges: Badge[];
	}

	type BttvEmote = { id: string; name: string; start: number; end: number; url: string };
	type SevenTvEmote = { id: string; name: string; start: number; end: number; url: string };
	type ExternalEmote = BttvEmote | SevenTvEmote;

	interface Props {
		mockMode?: boolean;
		liveMessage?: LiveChatMessage | null;
	}

	let { mockMode = false, liveMessage = null }: Props = $props();

	// Twitch default user colors — these are the actual colors Twitch assigns
	const twitchColors = [
		'#FF0000',
		'#0000FF',
		'#008000',
		'#B22222',
		'#FF7F50',
		'#9ACD32',
		'#FF4500',
		'#2E8B57',
		'#DAA520',
		'#D2691E',
		'#5F9EA0',
		'#1E90FF',
		'#FF69B4',
		'#8A2BE2',
		'#00FF7F'
	];

	const mockPool = [
		{
			displayName: 'cloudpuff',
			color: '#1E90FF',
			badges: [{ id: 'subscriber' }],
			messages: [
				'good morning everyone!!',
				'do a spin!!',
				'the rain is so relaxing',
				'cloud bag supremacy',
				'love this stream so much'
			]
		},
		{
			displayName: 'raindropmel',
			color: '#FF69B4',
			badges: [{ id: 'vip' }],
			messages: [
				'the overlay is so pretty today',
				'love this stream',
				'cozy vibes only',
				'we love you!!'
			]
		},
		{
			displayName: 'nimbus_nine',
			color: '#00FF7F',
			badges: [],
			messages: ['cozy vibes', 'hey everyone!', 'first time catching live', 'this is so cute']
		},
		{
			displayName: 'thunderpaws',
			color: '#FF4500',
			badges: [{ id: 'subscriber' }],
			messages: [
				'i love the rain sounds',
				'this is so calming',
				'bear hat is adorable',
				'paws up!!'
			]
		},
		{
			displayName: 'mistymorning',
			color: '#8A2BE2',
			badges: [],
			messages: ['hey chat!!', 'this is so cool', 'love the theme', 'hi hi!!']
		},
		{
			displayName: 'cumulostratus',
			color: '#2E8B57',
			badges: [{ id: 'moderator' }],
			messages: ['welcome everyone!!', 'glad you made it!', 'enjoy the stream!', 'behave chat~']
		},
		{
			displayName: 'petrichor_',
			color: '#DAA520',
			badges: [{ id: 'subscriber' }],
			messages: ['cloud bag is adorable', 'vibes are immaculate', 'so cozy in here']
		},
		{
			displayName: 'drizzlebit',
			color: '#5F9EA0',
			badges: [],
			messages: ['raining irl too??', 'perfect stream weather', 'could watch all day']
		},
		{
			displayName: 'foggy_lens',
			color: '#FF7F50',
			badges: [{ id: 'subscriber' }],
			messages: ['raining here too!', 'matching weather!', 'love this community']
		},
		{
			displayName: 'skybreaker',
			color: '#9ACD32',
			badges: [],
			messages: ['bear hat!! so cute', 'hi everyone!!', 'whats up chat']
		},
		{
			displayName: 'rainonroof',
			color: '#B22222',
			badges: [{ id: 'vip' }],
			messages: ['love the overlay', 'this is beautiful', 'rain asmr when']
		}
	];

	const badgeMap: Record<string, { char: string; cls: string }> = {
		moderator: { char: '\u2694', cls: 'b-mod' },
		vip: { char: '\u2605', cls: 'b-vip' },
		subscriber: { char: '\u2661', cls: 'b-sub' }
	};

	function badgeSrc(badge: Badge): string {
		return `/api/badges/${badge.id}/${badge.version}?scale=2`;
	}

	const MAX_VISIBLE = 8;
	let msgCounter = 0;
	let lastLiveId: string | null = null;
	let modeEpoch = 0;
	let messageQueue = Promise.resolve();
	const assetImageCache = new Map<string, Promise<void>>();

	const tilts = [-1.2, 0.7, -0.3, 0.9, -0.8, 0.5, -0.6, 1.0];
	const nudges = [0, 4, -3, 6, -2, 5, -4, 2];

	function randomTilt(): number {
		return tilts[Math.floor(Math.random() * tilts.length)];
	}
	function randomNudge(): number {
		return nudges[Math.floor(Math.random() * nudges.length)];
	}

	function createMockMessage(): ChatMessage {
		const user = mockPool[Math.floor(Math.random() * mockPool.length)];
		const message = user.messages[Math.floor(Math.random() * user.messages.length)];
		msgCounter++;
		return {
			id: `msg-${msgCounter}-${Date.now()}`,
			displayName: user.displayName,
			color: user.color,
			content: [{ type: 'text', value: message }],
			badges: user.badges,
			tilt: randomTilt(),
			nudge: randomNudge()
		};
	}

	function buildChatContent(message: string, emotes: ExternalEmote[] = []): ChatContentPart[] {
		if (emotes.length === 0) {
			return [{ type: 'text', value: message }];
		}

		const sorted = [...emotes].sort((a, b) => a.start - b.start);
		const parts: ChatContentPart[] = [];
		let cursor = 0;

		for (const emote of sorted) {
			if (emote.start < cursor || emote.end < emote.start || emote.end >= message.length) continue;
			if (cursor < emote.start) {
				parts.push({ type: 'text', value: message.slice(cursor, emote.start) });
			}
			parts.push({ type: 'emote', name: emote.name, src: emote.url });
			cursor = emote.end + 1;
		}

		if (cursor < message.length) {
			parts.push({ type: 'text', value: message.slice(cursor) });
		}

		if (parts.length === 0) {
			return [{ type: 'text', value: message }];
		}

		return parts;
	}

	function fallbackColor(displayName: string): string {
		let hash = 0;
		for (let i = 0; i < displayName.length; i++) {
			hash = (hash << 5) - hash + displayName.charCodeAt(i);
			hash |= 0;
		}
		return twitchColors[Math.abs(hash) % twitchColors.length];
	}

	function addMessage(message: ChatMessage) {
		messages = [...messages.slice(-(MAX_VISIBLE - 1)), message];
	}

	function preloadImage(src: string): Promise<void> {
		const cached = assetImageCache.get(src);
		if (cached) return cached;

		const pending = new Promise<void>((resolve) => {
			const img = new Image();
			img.onload = () => resolve();
			img.onerror = () => resolve();
			img.src = src;
		});

		assetImageCache.set(src, pending);
		return pending;
	}

	async function waitForMessageAssets(message: ChatMessage): Promise<void> {
		const badgeSources = message.badges
			.filter((badge) => Boolean(badge.version))
			.map((badge) => badgeSrc(badge as { id: string; version: string }));
		const bttvSources = message.content
			.filter((part): part is Extract<ChatContentPart, { type: 'emote' }> => part.type === 'emote')
			.map((part) => part.src);
		const sources = [...badgeSources, ...bttvSources];

		if (sources.length === 0) return;
		await Promise.all(sources.map((src) => preloadImage(src)));
	}

	function enqueueMessage(message: ChatMessage, epoch: number) {
		messageQueue = messageQueue.then(async () => {
			await waitForMessageAssets(message);
			if (epoch !== modeEpoch) return;
			addMessage(message);
		});
	}

	let messages: ChatMessage[] = $state([]);

	$effect(() => {
		modeEpoch += 1;
		messages = mockMode ? Array.from({ length: 5 }, () => createMockMessage()) : [];
	});

	$effect(() => {
		if (!mockMode) return;

		function addMessage() {
			const newMsg = createMockMessage();
			messages = [...messages.slice(-(MAX_VISIBLE - 1)), newMsg];
			const nextDelay = 2000 + Math.random() * 3000;
			timeout = setTimeout(addMessage, nextDelay);
		}

		let timeout = setTimeout(addMessage, 2000 + Math.random() * 2000);
		return () => clearTimeout(timeout);
	});

	$effect(() => {
		if (mockMode || !liveMessage) return;
		if (liveMessage.id === lastLiveId) return;
		lastLiveId = liveMessage.id;

		enqueueMessage(
			{
				id: liveMessage.id,
				displayName: liveMessage.displayName,
				color: liveMessage.color ?? fallbackColor(liveMessage.displayName),
				content: buildChatContent(liveMessage.message, [
					...(liveMessage.seventvEmotes ?? []),
					...(liveMessage.bttvEmotes ?? [])
				]),
				badges: liveMessage.badges,
				tilt: randomTilt(),
				nudge: randomNudge()
			},
			modeEpoch
		);
	});
</script>

<div class="chat-section">
	<!-- Label — bear paw + cloud icon with striped accent -->
	<div class="chat-label">
		<svg
			class="label-icon"
			width="14"
			height="10"
			viewBox="0 0 16 11"
			fill="none"
			aria-hidden="true"
		>
			<path
				d="M13 9H3.8C2.25 9 1 7.75 1 6.2C1 4.8 2.05 3.6 3.42 3.38C3.43 3.28 3.43 3.18 3.43 3.08C3.43 1.6 4.63 0.4 6.1 0.4C7.2 0.4 8.14 1.07 8.56 2.02C8.86 1.83 9.22 1.72 9.6 1.72C10.82 1.72 11.8 2.7 11.8 3.92C11.8 3.99 11.8 4.06 11.79 4.13C13.45 4.34 14.75 5.78 14.75 7.5C14.75 8.4 13.82 9 13 9Z"
				fill="var(--overlay-glass-text-muted)"
				opacity="0.5"
			/>
		</svg>
		<span class="label-text">chat</span>
		<span class="label-stripe" aria-hidden="true"></span>
	</div>

	<!-- Bubbles -->
	<div class="chat-bubbles">
		{#each messages as msg (msg.id)}
			<div class="bubble" style:--tilt="{msg.tilt}deg" style:--nudge="{msg.nudge}px">
				<span class="bubble-meta inline-flex items-center gap-1 align-middle">
					{#each msg.badges as badge}
						{@const fallback = badgeMap[badge.id]}
						{#if badge.version}
							<img
								class="h-[18px] w-[18px] shrink-0 rounded-[3px] align-middle"
								src={badgeSrc(badge)}
								alt={badge.id}
								loading="lazy"
								width="18"
								height="18"
							/>
						{:else if fallback}
							<span
								class="{fallback.cls} inline-block shrink-0 align-middle text-[10px] leading-none font-bold"
								>{fallback.char}</span
							>
						{/if}
					{/each}
					<span class="bubble-author" style:color={msg.color}>{msg.displayName}</span>
				</span>
				<span class="bubble-text">
					{#each msg.content as part, index (`${msg.id}-${index}`)}
						{#if part.type === 'text'}
							{part.value}
						{:else}
							<img
								class="inline-block h-[28px] w-[28px] align-middle"
								src={part.src}
								alt={part.name}
								loading="lazy"
								decoding="async"
								width="28"
								height="28"
							/>
						{/if}
					{/each}
				</span>
			</div>
		{/each}
	</div>
</div>

<style>
	.chat-section {
		display: flex;
		flex-direction: column;
		gap: 6px;
		width: 100%;
		overflow: hidden;
	}

	.chat-label {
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
		align-self: flex-end;
		flex-shrink: 0;
		transform: rotate(-1.3deg);
		position: relative;
		overflow: hidden;
	}

	/* Tiny striped accent bar (avatar's sock stripes) */
	.label-stripe {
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

	.label-icon {
		opacity: 0.7;
	}

	.label-text {
		font-family: var(--font-sans);
		font-size: 11px;
		font-weight: 700;
		color: var(--overlay-glass-text-muted);
		letter-spacing: 0.05em;
		text-transform: lowercase;
	}

	.chat-bubbles {
		display: flex;
		flex-direction: column;
		gap: 4px;
		align-items: flex-end;
		overflow-y: auto;
		overflow-x: hidden;
		scrollbar-width: none;
		-ms-overflow-style: none;
		padding: 4px 6px 4px 10px;
	}

	.chat-bubbles::-webkit-scrollbar {
		display: none;
	}

	.bubble {
		transform: rotate(var(--tilt)) translateX(var(--nudge));
		animation: bubble-enter 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
		max-width: 280px;
		background: var(--overlay-card-bg);
		border: 1.5px solid var(--overlay-card-border);
		border-radius: 12px 12px 4px 12px;
		padding: 6px 12px;
		box-shadow:
			0 1px 3px var(--overlay-card-shadow),
			0 4px 12px var(--overlay-card-shadow-soft);
		line-height: 1.5;
		flex-shrink: 0;
		position: relative;
		/* Subtle striped texture on every other bubble */
		background-image: repeating-linear-gradient(
			-55deg,
			var(--overlay-stripe-b) 0px,
			var(--overlay-stripe-b) 1px,
			transparent 1px,
			transparent 6px
		);
		background-blend-mode: overlay;
	}

	/* Tiny raindrop on last bubble's corner */
	.bubble:last-child::after {
		content: '';
		position: absolute;
		bottom: -5px;
		right: 6px;
		width: 4px;
		height: 6px;
		background: var(--overlay-bow);
		opacity: 0.3;
		clip-path: path('M2 0 C2 0 4 3 2 5.5 C0 3 2 0 2 0');
	}

	.bubble-author {
		font-family: var(--font-sans);
		font-size: 11.5px;
		font-weight: 800;
		margin-right: 4px;
		/* Text shadow for readability on glass */
		text-shadow: 0 0 8px oklch(from var(--overlay-card-bg) l c h / 0.8);
	}

	.b-mod {
		color: var(--overlay-badge-mod);
	}
	.b-vip {
		color: oklch(0.55 0.18 320);
	}
	.b-sub {
		color: var(--overlay-badge-sub);
	}

	.bubble-text {
		font-family: var(--font-sans);
		font-size: 12.5px;
		font-weight: 500;
		color: var(--overlay-glass-text);
	}

	@keyframes bubble-enter {
		0% {
			opacity: 0;
			transform: rotate(calc(var(--tilt) + 3deg)) translateX(calc(var(--nudge) + 30px))
				translateY(12px) scale(0.7);
		}
		40% {
			opacity: 1;
			transform: rotate(calc(var(--tilt) - 1deg)) translateX(calc(var(--nudge) - 4px))
				translateY(-3px) scale(1.05);
		}
		65% {
			transform: rotate(calc(var(--tilt) + 0.5deg)) translateX(calc(var(--nudge) + 2px))
				translateY(1px) scale(0.98);
		}
		100% {
			opacity: 1;
			transform: rotate(var(--tilt)) translateX(var(--nudge)) translateY(0) scale(1);
		}
	}
</style>
