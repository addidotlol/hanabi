<script lang="ts">
	/**
	 * TitleBar - Whimsical floating cloud-pill with a slight tilt.
	 * Bouncy entrance, gentle hover animation, playful angle.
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
	<!-- Cloud icon with happy face matching avatar's bag -->
	<button class="cloud-mascot" type="button" onclick={handleCloudTap} aria-label="Toggle mock mode">
		<svg width="36" height="28" viewBox="0 0 36 28" fill="none">
			<path
				d="M28 21H8C4.4 21 1.5 18.1 1.5 14.5C1.5 11.4 3.7 8.8 6.6 8.3C6.6 8.1 6.6 7.9 6.6 7.7C6.6 4.3 9.4 1.5 12.8 1.5C15.2 1.5 17.2 2.9 18.2 5C18.8 4.6 19.6 4.4 20.4 4.4C23.1 4.4 25.3 6.6 25.3 9.3C25.3 9.5 25.3 9.6 25.3 9.8C29.2 10.2 32.2 13.5 32.2 17.5C32.2 19.4 30.3 21 28 21Z"
				fill="var(--overlay-cloud-fill)"
				stroke="var(--overlay-glass-border)"
				stroke-width="0.8"
			/>
			<!-- Cute face -->
			<circle cx="13.5" cy="13" r="1.4" fill="var(--overlay-glass-text-muted)" />
			<circle cx="20.5" cy="13" r="1.4" fill="var(--overlay-glass-text-muted)" />
			<path
				d="M12.5 16.5 Q17 19.5 21.5 16.5"
				stroke="var(--overlay-glass-text-muted)"
				stroke-width="1.1"
				stroke-linecap="round"
				fill="none"
			/>
			<!-- Tiny blush marks -->
			<ellipse cx="10.5" cy="15" rx="2" ry="1" fill="var(--overlay-badge-sub)" opacity="0.25" />
			<ellipse cx="23.5" cy="15" rx="2" ry="1" fill="var(--overlay-badge-sub)" opacity="0.25" />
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

	<!-- Dangling raindrops -->
	<div class="dangles" aria-hidden="true">
		<span class="dangle d1"></span>
		<span class="dangle d2"></span>
	</div>
</div>

<style>
	.title-cloud {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		padding: 10px 20px 10px 12px;
		background: var(--overlay-glass);
		border: 1px solid var(--overlay-glass-border);
		border-radius: 24px 24px 24px 8px;
		box-shadow:
			0 6px 24px -6px var(--overlay-card-shadow),
			inset 0 1px 0 oklch(0.95 0.01 220 / 0.12);
		transform: rotate(-1.5deg);
		animation: title-bob 5s ease-in-out infinite;
		position: relative;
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

	/* Dangling raindrop ornaments */
	.dangles {
		position: absolute;
		bottom: -14px;
		left: 30px;
		display: flex;
		gap: 8px;
	}

	.dangle {
		display: block;
		width: 4px;
		background: var(--overlay-rain);
		border-radius: 0 0 50% 50%;
	}

	.d1 {
		height: 10px;
		animation: dangle-swing 2.8s ease-in-out infinite;
	}
	.d2 {
		height: 7px;
		animation: dangle-swing 2.8s ease-in-out 0.5s infinite;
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
			transform: translateY(3px) rotate(2deg);
			opacity: 0.9;
		}
	}
</style>
