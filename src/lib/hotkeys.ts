// ---------------------------------------------------------------------------
// Hotkey definitions — shared between dashboard (config) and overlay (listener)
//
// The system uses a companion PowerShell script running on the Windows host
// to capture system-wide hotkeys via Win32 RegisterHotKey. When a hotkey is
// pressed, the script POSTs the action to /api/hotkeys/trigger and the
// server broadcasts it to overlay clients via SSE.
// ---------------------------------------------------------------------------

/**
 * Every action the hotkey system can trigger on the overlay.
 * Add new entries here to extend what hotkeys can do.
 */
export const HOTKEY_ACTIONS = {
	'overlay.toggle-chat': 'Toggle Chat Visibility',
	'overlay.toggle-events': 'Toggle Events Ticker',
	'overlay.toggle-avatar': 'Toggle Avatar',
	'overlay.toggle-rain': 'Toggle Rain Effect',
	'overlay.toggle-title': 'Toggle Title Bar',
	'overlay.trigger-follow-effect': 'Trigger Follow Effect',
	'overlay.trigger-sub-effect': 'Trigger Sub Effect',
	'overlay.trigger-raid-effect': 'Trigger Raid Effect',
	'overlay.trigger-cheer-effect': 'Trigger Cheer Effect',
	'overlay.toggle-mock-mode': 'Toggle Mock Mode',
	'overlay.toggle-starting-soon': 'Toggle Starting Soon',
	'overlay.toggle-brb': 'Toggle Be Right Back',
	'overlay.toggle-blur': 'Toggle Background Blur',
	'overlay.toggle-now-playing': 'Toggle Now Playing'
} as const;

export type HotkeyAction = keyof typeof HOTKEY_ACTIONS;

/** A single persisted hotkey binding. */
export interface HotkeyBinding {
	/** Unique id for the binding (used for keying). */
	id: string;
	/** The action to trigger. */
	action: HotkeyAction;
	/**
	 * Key combo string using native key names joined by `+`.
	 * Modifiers first (Ctrl, Alt, Shift, Meta), then the key.
	 * e.g. "Ctrl+Shift+A", "F5", "Alt+R"
	 *
	 * These use browser KeyboardEvent names for recording on the dashboard,
	 * and get translated to native names for the server-side listener.
	 */
	combo: string;
}

export type HotkeyConfig = HotkeyBinding[];

// ---------------------------------------------------------------------------
// Browser-side combo recording (used by the dashboard)
// ---------------------------------------------------------------------------

/**
 * Parse a KeyboardEvent into a normalised combo string.
 * Order: Ctrl → Alt → Shift → Meta → key (uppercase letter or key name).
 */
export function eventToCombo(e: KeyboardEvent): string {
	const parts: string[] = [];

	if (e.ctrlKey) parts.push('Ctrl');
	if (e.altKey) parts.push('Alt');
	if (e.shiftKey) parts.push('Shift');
	if (e.metaKey) parts.push('Meta');

	// Normalise the key part — avoid duplicating modifier names
	const modifiers = new Set(['Control', 'Alt', 'Shift', 'Meta']);
	if (!modifiers.has(e.key)) {
		// Use uppercase for single chars, otherwise keep as-is
		const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
		parts.push(key);
	}

	return parts.join('+');
}

/** Pretty-print a combo for display. */
export function formatCombo(combo: string): string {
	return combo
		.replace(/Meta/g, '⌘')
		.replace(/Ctrl/g, 'Ctrl')
		.replace(/Alt/g, 'Alt')
		.replace(/Shift/g, '⇧')
		.replace(/\+/g, ' + ');
}
