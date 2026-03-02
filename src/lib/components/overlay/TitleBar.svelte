<script lang="ts">
	/**
	 * TitleBar - Bear-cloud floating pill inspired by the VTuber avatar.
	 * Features a cloud mascot with bear ears (matching the avatar's hat),
	 * scalloped collar-like bottom edge with dangling raindrop ornaments,
	 * and a tiny bow accent. Bouncy entrance, gentle hover animation.
	 * Click title or category to edit inline — persists via API.
	 */
	import { tick } from 'svelte';

	interface Props {
		title?: string;
		category?: string;
		onupdate?: (data: { title: string; category: string }) => void;
		onmocktoggle?: () => void;
	}

	let {
		title = 'cozy rain day stream',
		category = 'Just Chatting',
		onupdate,
		onmocktoggle
	}: Props = $props();

	let editingTitle = $state(false);
	let editingCategory = $state(false);
	let titleEl: HTMLSpanElement | undefined = $state();
	let categoryEl: HTMLSpanElement | undefined = $state();
	let cloudTapCount = 0;
	let tapResetTimeout: ReturnType<typeof setTimeout> | null = null;

	function selectAll(el: HTMLElement) {
		const range = document.createRange();
		range.selectNodeContents(el);
		const sel = window.getSelection();
		sel?.removeAllRanges();
		sel?.addRange(range);
	}

	function startEdit(field: 'title' | 'category') {
		if (field === 'title') {
			editingTitle = true;
			tick().then(() => {
				if (titleEl) {
					titleEl.focus();
					selectAll(titleEl);
				}
			});
		} else {
			editingCategory = true;
			tick().then(() => {
				if (categoryEl) {
					categoryEl.focus();
					selectAll(categoryEl);
				}
			});
		}
	}

	function commitEdit(field: 'title' | 'category') {
		if (field === 'title') {
			if (!editingTitle) return;
			editingTitle = false;
			const newVal = titleEl?.textContent?.trim() || title;
			if (newVal !== title) {
				onupdate?.({ title: newVal, category });
			}
		} else {
			if (!editingCategory) return;
			editingCategory = false;
			const newVal = categoryEl?.textContent?.trim() || category;
			if (newVal !== category) {
				onupdate?.({ title, category: newVal });
			}
		}
	}

	function handleKeydown(e: KeyboardEvent, field: 'title' | 'category') {
		if (e.key === 'Enter') {
			e.preventDefault();
			commitEdit(field);
		} else if (e.key === 'Escape') {
			if (field === 'title' && titleEl) {
				titleEl.textContent = title;
				editingTitle = false;
			} else if (field === 'category' && categoryEl) {
				categoryEl.textContent = category;
				editingCategory = false;
			}
		}
	}

	function handleCloudTap() {
		cloudTapCount += 1;

		if (tapResetTimeout) clearTimeout(tapResetTimeout);

		if (cloudTapCount >= 5) {
			cloudTapCount = 0;
			onmocktoggle?.();
			return;
		}

		tapResetTimeout = setTimeout(() => {
			cloudTapCount = 0;
		}, 1400);
	}

	$effect(() => {
		return () => {
			if (tapResetTimeout) clearTimeout(tapResetTimeout);
		};
	});
</script>

<div class="title-cloud">
	<!-- Bear-ear cloud mascot (matching avatar's bear hat) -->
	<button class="cloud-mascot" type="button" onclick={handleCloudTap} aria-label="Toggle mock mode">
		<svg width="42" height="34" viewBox="0 0 42 34" fill="none">
			<!-- Cloud body -->
			<path
				d="M32 26H10C6 26 3 23 3 19.5C3 16.5 5.3 14 8.2 13.5C8.2 13.3 8.2 13 8.2 12.8C8.2 9.3 11 6.5 14.5 6.5C17 6.5 19.1 8 20.1 10.1C20.8 9.7 21.6 9.5 22.5 9.5C25.3 9.5 27.5 11.7 27.5 14.5C27.5 14.7 27.5 14.8 27.5 15C31.5 15.4 34.5 18.8 34.5 22.8C34.5 24.7 33.5 26 32 26Z"
				fill="var(--overlay-cloud-fill)"
				stroke="var(--overlay-glass-border)"
				stroke-width="0.8"
			/>
			<!-- Cute face — bigger eyes, rounder smile -->
			<circle cx="16" cy="18.5" r="1.6" fill="var(--overlay-glass-text-muted)" />
			<circle cx="26" cy="18.5" r="1.6" fill="var(--overlay-glass-text-muted)" />
			<!-- Eye highlights -->
			<circle cx="16.6" cy="17.8" r="0.6" fill="oklch(0.97 0 0 / 0.8)" />
			<circle cx="26.6" cy="17.8" r="0.6" fill="oklch(0.97 0 0 / 0.8)" />
			<!-- Smile -->
			<path
				d="M15 22 Q21 25.5 27 22"
				stroke="var(--overlay-glass-text-muted)"
				stroke-width="1.1"
				stroke-linecap="round"
				fill="none"
			/>
			<!-- Blush marks (like the avatar's rosy cheeks) -->
			<ellipse cx="12.5" cy="20.5" rx="2.5" ry="1.2" fill="var(--overlay-blush)" opacity="0.22" />
			<ellipse cx="29.5" cy="20.5" rx="2.5" ry="1.2" fill="var(--overlay-blush)" opacity="0.22" />
			<!-- Tiny bow (matching avatar's neck bow) -->
			<path d="M20 25.5 L21 24 L22 25.5 L21 26.2Z" fill="var(--overlay-bow)" opacity="0.5" />
		</svg>
	</button>

	<div class="title-text">
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<span
			class="title-main"
			class:editing={editingTitle}
			role="textbox"
			tabindex="0"
			contenteditable={editingTitle}
			bind:this={titleEl}
			onclick={() => !editingTitle && startEdit('title')}
			onblur={() => commitEdit('title')}
			onkeydown={(e) => editingTitle && handleKeydown(e, 'title')}>{title}</span
		>
		{#if category}
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<span
				class="title-cat"
				class:editing={editingCategory}
				role="textbox"
				tabindex="0"
				contenteditable={editingCategory}
				bind:this={categoryEl}
				onclick={() => !editingCategory && startEdit('category')}
				onblur={() => commitEdit('category')}
				onkeydown={(e) => editingCategory && handleKeydown(e, 'category')}>{category}</span
			>
		{/if}
	</div>

	<!-- Scalloped collar edge with dangling raindrop ornaments -->
	<div class="collar" aria-hidden="true">
		<svg
			class="collar-scallop"
			width="100%"
			height="14"
			viewBox="0 0 200 14"
			preserveAspectRatio="none"
			fill="none"
		>
			<path
				d="M0 0 Q10 12 20 0 Q30 12 40 0 Q50 12 60 0 Q70 12 80 0 Q90 12 100 0 Q110 12 120 0 Q130 12 140 0 Q150 12 160 0 Q170 12 180 0 Q190 12 200 0"
				stroke="var(--overlay-glass-border)"
				stroke-width="1"
				fill="none"
			/>
		</svg>
		<div class="dangles">
			<span class="dangle d1">
				<svg width="6" height="10" viewBox="0 0 6 10" fill="none">
					<path d="M3 0 C3 0 6 5 3 9 C0 5 3 0 3 0Z" fill="var(--overlay-bow)" opacity="0.55" />
				</svg>
			</span>
			<span class="dangle d2">
				<svg width="5" height="8" viewBox="0 0 5 8" fill="none">
					<path
						d="M2.5 0 C2.5 0 5 4 2.5 7.5 C0 4 2.5 0 2.5 0Z"
						fill="var(--overlay-mint)"
						opacity="0.45"
					/>
				</svg>
			</span>
			<span class="dangle d3">
				<svg width="6" height="10" viewBox="0 0 6 10" fill="none">
					<path d="M3 0 C3 0 6 5 3 9 C0 5 3 0 3 0Z" fill="var(--overlay-bow)" opacity="0.45" />
				</svg>
			</span>
		</div>
	</div>

	<!-- Tiny decorative star (like the avatar's hair clips) -->
	<div class="hair-clip" aria-hidden="true">
		<svg width="10" height="10" viewBox="0 0 10 10" fill="none">
			<path
				d="M5 0 L6.2 3.5 L10 3.8 L7 6.2 L7.8 10 L5 7.8 L2.2 10 L3 6.2 L0 3.8 L3.8 3.5Z"
				fill="var(--overlay-mint)"
				opacity="0.5"
			/>
		</svg>
	</div>
</div>

<style>
	.title-cloud {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		padding: 10px 20px 10px 10px;
		background: var(--overlay-glass);
		border: 1px solid var(--overlay-glass-border);
		border-radius: 22px 22px 22px 8px;
		box-shadow:
			0 6px 24px -6px var(--overlay-card-shadow),
			inset 0 1px 0 oklch(0.95 0.01 220 / 0.12);
		transform: rotate(-1.5deg);
		animation: title-bob 5s ease-in-out infinite;
		position: relative;
		/* Subtle striped texture inspired by avatar's socks */
		background-image: repeating-linear-gradient(
			-45deg,
			var(--overlay-stripe-a) 0px,
			var(--overlay-stripe-a) 1px,
			transparent 1px,
			transparent 8px
		);
		background-blend-mode: overlay;
	}

	.cloud-mascot {
		appearance: none;
		background: transparent;
		border: 0;
		padding: 0;
		margin: 0;
		line-height: 0;
		cursor: pointer;
		flex-shrink: 0;
		animation: mascot-bounce 3s ease-in-out infinite;
		filter: drop-shadow(0 1px 3px var(--overlay-card-shadow));
	}

	.cloud-mascot:hover {
		filter: drop-shadow(0 2px 6px var(--overlay-card-shadow)) brightness(1.04);
	}

	.cloud-mascot:focus-visible {
		outline: 2px solid var(--overlay-glass-border);
		outline-offset: 2px;
		border-radius: 10px;
	}

	.title-text {
		display: flex;
		flex-direction: column;
		gap: 1px;
	}

	.title-main {
		font-family: var(--font-sans);
		font-size: 15px;
		font-weight: 700;
		color: var(--overlay-glass-text);
		letter-spacing: 0.01em;
		line-height: 1.2;
		cursor: pointer;
		border-radius: 4px;
		padding: 1px 3px;
		margin: -1px -3px;
		transition: background 0.15s ease;
		outline: none;
	}

	.title-main:hover:not(.editing) {
		background: oklch(0.5 0 0 / 0.08);
	}

	.title-main.editing {
		cursor: text;
		background: oklch(0.5 0 0 / 0.1);
		box-shadow: 0 0 0 1.5px var(--overlay-glass-border);
	}

	.title-cat {
		font-family: var(--font-sans);
		font-size: 10.5px;
		font-weight: 500;
		color: var(--overlay-glass-text-muted);
		letter-spacing: 0.03em;
		line-height: 1.2;
		cursor: pointer;
		border-radius: 3px;
		padding: 1px 3px;
		margin: -1px -3px;
		transition: background 0.15s ease;
		outline: none;
	}

	.title-cat:hover:not(.editing) {
		background: oklch(0.5 0 0 / 0.06);
	}

	.title-cat.editing {
		cursor: text;
		background: oklch(0.5 0 0 / 0.08);
		box-shadow: 0 0 0 1.5px var(--overlay-glass-border);
	}

	/* Scalloped collar edge (inspired by avatar's teardrop collar) */
	.collar {
		position: absolute;
		bottom: -16px;
		left: 14px;
		right: 14px;
		display: flex;
		flex-direction: column;
		align-items: center;
		pointer-events: none;
	}

	.collar-scallop {
		opacity: 0.45;
	}

	/* Dangling raindrop ornaments */
	.dangles {
		display: flex;
		gap: 10px;
		margin-top: -2px;
	}

	.dangle {
		display: block;
		line-height: 0;
	}

	.d1 {
		animation: dangle-swing 2.8s ease-in-out infinite;
	}
	.d2 {
		animation: dangle-swing 2.8s ease-in-out 0.4s infinite;
	}
	.d3 {
		animation: dangle-swing 2.8s ease-in-out 0.8s infinite;
	}

	/* Tiny star hair clip decoration */
	.hair-clip {
		position: absolute;
		top: -4px;
		right: 12px;
		animation: clip-twinkle 3s ease-in-out infinite;
		pointer-events: none;
	}

	@keyframes title-bob {
		0%,
		100% {
			transform: rotate(-1.5deg) translateY(0);
		}
		50% {
			transform: rotate(-1deg) translateY(-3px);
		}
	}

	@keyframes mascot-bounce {
		0%,
		100% {
			transform: translateY(0) scale(1);
		}
		40% {
			transform: translateY(-2px) scale(1.03);
		}
		60% {
			transform: translateY(-1px) scale(1.01);
		}
	}

	@keyframes dangle-swing {
		0%,
		100% {
			transform: translateY(0) rotate(0deg);
			opacity: 0.6;
		}
		50% {
			transform: translateY(3px) rotate(3deg);
			opacity: 0.9;
		}
	}

	@keyframes clip-twinkle {
		0%,
		100% {
			transform: scale(1) rotate(0deg);
			opacity: 0.5;
		}
		50% {
			transform: scale(1.15) rotate(8deg);
			opacity: 0.8;
		}
	}
</style>
