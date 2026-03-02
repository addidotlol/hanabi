import { broadcastAction } from './twitch/sse.js';
import type { HotkeyAction, HotkeyConfig } from '$lib/hotkeys.js';
import { HOTKEY_ACTIONS } from '$lib/hotkeys.js';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// ---------------------------------------------------------------------------
// Global hotkey system — persistence + action dispatch
//
// Hotkeys are captured by a companion PowerShell script running on the
// Windows host. When a hotkey is pressed, the script sends a POST to
// /api/hotkeys/trigger with the action name. The server then broadcasts
// the action to all overlay clients via SSE.
// ---------------------------------------------------------------------------

const DATA_DIR = resolve('data');
const HOTKEYS_FILE = resolve(DATA_DIR, 'hotkeys.json');

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

export async function readHotkeys(): Promise<HotkeyConfig> {
	try {
		const raw = await readFile(HOTKEYS_FILE, 'utf-8');
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

export async function writeHotkeys(data: HotkeyConfig): Promise<void> {
	if (!existsSync(DATA_DIR)) {
		await mkdir(DATA_DIR, { recursive: true });
	}
	await writeFile(HOTKEYS_FILE, JSON.stringify(data, null, '\t') + '\n', 'utf-8');
}

// ---------------------------------------------------------------------------
// Action dispatch
// ---------------------------------------------------------------------------

const validActions = new Set(Object.keys(HOTKEY_ACTIONS));

/**
 * Trigger a hotkey action, broadcasting it to all overlay clients via SSE.
 * Returns true if the action was valid and broadcast, false otherwise.
 */
export function triggerAction(action: string): boolean {
	if (!validActions.has(action)) return false;
	broadcastAction('hotkey.action', { action: action as HotkeyAction });
	console.log(`[hanabi/hotkeys] Triggered: ${action}`);
	return true;
}

// ---------------------------------------------------------------------------
// PowerShell companion script generator
// ---------------------------------------------------------------------------

function keyToVKCode(key: string): number {
	// Single letter or digit
	if (/^[A-Z]$/.test(key)) return key.charCodeAt(0);
	if (/^[0-9]$/.test(key)) return key.charCodeAt(0);

	// Function keys
	const fmatch = key.match(/^F(\d+)$/);
	if (fmatch) {
		const n = parseInt(fmatch[1], 10);
		if (n >= 1 && n <= 24) return 0x6f + n; // VK_F1=0x70
		return 0;
	}

	// Special keys
	const VK_MAP: Record<string, number> = {
		Enter: 0x0d,
		Escape: 0x1b,
		Backspace: 0x08,
		Tab: 0x09,
		' ': 0x20,
		Delete: 0x2e,
		Insert: 0x2d,
		Home: 0x24,
		End: 0x23,
		PageUp: 0x21,
		PageDown: 0x22,
		ArrowUp: 0x26,
		ArrowDown: 0x28,
		ArrowLeft: 0x25,
		ArrowRight: 0x27,
		'=': 0xbb,
		'-': 0xbd,
		'[': 0xdb,
		']': 0xdd,
		';': 0xba,
		"'": 0xde,
		'\\': 0xdc,
		',': 0xbc,
		'.': 0xbe,
		'/': 0xbf,
		'`': 0xc0
	};

	return VK_MAP[key] ?? 0;
}

function comboToRegisterHotKeyArgs(combo: string): {
	modifiers: number;
	vk: number;
} | null {
	const parts = combo.split('+');
	let modifierBits = 0;
	let key = '';

	for (const part of parts) {
		switch (part) {
			case 'Ctrl':
				modifierBits |= 0x0002; // MOD_CONTROL
				break;
			case 'Alt':
				modifierBits |= 0x0001; // MOD_ALT
				break;
			case 'Shift':
				modifierBits |= 0x0004; // MOD_SHIFT
				break;
			case 'Meta':
				modifierBits |= 0x0008; // MOD_WIN
				break;
			default:
				key = part;
				break;
		}
	}

	if (!key) return null;
	const vk = keyToVKCode(key);
	if (!vk) return null;

	return {
		modifiers: modifierBits | 0x4000, // MOD_NOREPEAT
		vk
	};
}

export interface RuntimeHotkeyBinding {
	id: number;
	action: HotkeyAction;
	combo: string;
	label: string;
	modifiers: number;
	vk: number;
}

export function getRuntimeHotkeyBindings(bindings: HotkeyConfig): RuntimeHotkeyBinding[] {
	const runtime: RuntimeHotkeyBinding[] = [];

	bindings
		.filter((b) => b.combo)
		.forEach((binding, i) => {
			const parsed = comboToRegisterHotKeyArgs(binding.combo);
			if (!parsed) return;

			runtime.push({
				id: i + 1,
				action: binding.action,
				combo: binding.combo,
				label: HOTKEY_ACTIONS[binding.action],
				modifiers: parsed.modifiers,
				vk: parsed.vk
			});
		});

	return runtime;
}

/**
 * Generate a PowerShell script that registers system-wide hotkeys
 * and sends POST requests to the hanabi server when triggered.
 */
export function generatePowerShellScript(bindings: HotkeyConfig, serverUrl: string): string {
	const hasBindings = getRuntimeHotkeyBindings(bindings).length > 0;

	return `#Requires -Version 5.1
# ═══════════════════════════════════════════════════════════════════
# Hanabi — Global Hotkey Companion
#
# This script registers system-wide hotkeys on Windows and sends
# actions to the hanabi server running in WSL.
#
# Generated from your hotkey configuration. Re-download from the
# hanabi dashboard if you change your bindings.
#
# Usage: Right-click -> "Run with PowerShell"
#    or: pwsh -File hanabi-hotkeys.ps1
# ═══════════════════════════════════════════════════════════════════

$HanabiUrl = "${serverUrl}"
$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "  hanabi hotkeys" -ForegroundColor Cyan
Write-Host "  Listening for global hotkeys..." -ForegroundColor DarkGray
Write-Host "  Auto-syncing hotkey changes from hanabi every 2s." -ForegroundColor DarkGray
Write-Host ""

if (-not [System.Net.ServicePointManager]::SecurityProtocol.HasFlag([System.Net.SecurityProtocolType]::Tls12)) {
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor [System.Net.SecurityProtocolType]::Tls12
}

# ── Win32 API imports ──
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class HotkeyHelper {
    [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr hWnd, int id, uint fsModifiers, uint vk);
    [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr hWnd, int id);
    [DllImport("user32.dll")] public static extern bool PeekMessage(out MSG lpMsg, IntPtr hWnd, uint wMsgFilterMin, uint wMsgFilterMax, uint wRemoveMsg);
    [StructLayout(LayoutKind.Sequential)] public struct MSG {
        public IntPtr hwnd; public uint message; public IntPtr wParam; public IntPtr lParam;
        public uint time; public int pt_x; public int pt_y;
    }
}
"@

$script:registered = @{}
$script:idToAction = @{}
$script:lastSignature = ""

function Sync-HanabiHotkeys {
    param([array]$bindings)

    foreach ($id in @($script:registered.Keys)) {
        [void][HotkeyHelper]::UnregisterHotKey([IntPtr]::Zero, [int]$id)
    }

    $script:registered = @{}
    $script:idToAction = @{}

    foreach ($binding in $bindings) {
        $id = [int]$binding.id
        $mods = [uint32]$binding.modifiers
        $vk = [uint32]$binding.vk

        if ([HotkeyHelper]::RegisterHotKey([IntPtr]::Zero, $id, $mods, $vk)) {
            $script:registered[$id] = $binding.combo
            $script:idToAction[$id] = $binding.action
            Write-Host "  [$id] $($binding.combo) -> $($binding.label)" -ForegroundColor Green
        } else {
            Write-Host "  Failed to register: $($binding.combo)" -ForegroundColor Yellow
        }
    }

    if ($script:registered.Count -eq 0) {
        Write-Host "  No active bindings yet. Save hotkeys in the dashboard." -ForegroundColor DarkGray
    }

    Write-Host ""
}

function Refresh-HanabiHotkeys {
    try {
        $payload = Invoke-RestMethod -Uri "$HanabiUrl/api/hotkeys/runtime" -Method GET
        $signature = [string]$payload.signature

        if ($signature -ne $script:lastSignature) {
            Write-Host "  Syncing hotkeys..." -ForegroundColor DarkCyan
            Sync-HanabiHotkeys -bindings $payload.bindings
            $script:lastSignature = $signature
        }
    } catch {
        Write-Host "  Failed to sync hotkeys: $_" -ForegroundColor Yellow
    }
}

${
	hasBindings
		? 'Write-Host "  Initial bindings detected from dashboard." -ForegroundColor DarkGray'
		: 'Write-Host "  No bindings saved yet; waiting for dashboard updates." -ForegroundColor DarkGray'
}
Write-Host "  Press Ctrl+C in this window to stop." -ForegroundColor DarkGray
Write-Host ""

# ── Message loop ──
$msg = New-Object HotkeyHelper+MSG
$WM_HOTKEY = 0x0312
$PM_REMOVE = 0x0001
$nextRefreshAt = Get-Date

try {
    while ($true) {
        if ((Get-Date) -ge $nextRefreshAt) {
            Refresh-HanabiHotkeys
            $nextRefreshAt = (Get-Date).AddSeconds(2)
        }

        while ([HotkeyHelper]::PeekMessage([ref]$msg, [IntPtr]::Zero, $WM_HOTKEY, $WM_HOTKEY, $PM_REMOVE)) {
            $hotkeyId = $msg.wParam.ToInt32()
            if ($script:idToAction.ContainsKey($hotkeyId)) {
                $action = $script:idToAction[$hotkeyId]
                try {
                    $body = @{ action = $action } | ConvertTo-Json -Compress
                    Invoke-RestMethod -Uri "$HanabiUrl/api/hotkeys/trigger" -Method POST -ContentType "application/json" -Body $body | Out-Null
                    Write-Host "  Triggered: $action" -ForegroundColor DarkCyan
                } catch {
                    Write-Host "  Failed to reach hanabi: $_" -ForegroundColor Yellow
                }
            }
        }

        Start-Sleep -Milliseconds 50
    }
} finally {
    # ── Cleanup ──
    foreach ($id in @($script:registered.Keys)) {
        [void][HotkeyHelper]::UnregisterHotKey([IntPtr]::Zero, [int]$id)
    }
    Write-Host "  Hotkeys unregistered. Goodbye!" -ForegroundColor DarkGray
}
`;
}
