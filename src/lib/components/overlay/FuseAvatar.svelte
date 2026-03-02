<script lang="ts">
	/**
	 * FuseAvatar — WebRTC VTuber avatar via Fuse (NDI → AV1 → WebGL alpha compositing).
	 *
	 * Connects to a local Fuse server, receives a double-height AV1 frame
	 * (color top / alpha bottom), and renders it on a transparent canvas
	 * using a WebGL2 shader that splits and composites the alpha channel.
	 *
	 * Uses onMount (not $effect) so the WebRTC + WebGL pipeline is set up
	 * exactly once and never torn down by reactive state writes.
	 */
	import { onMount, untrack } from 'svelte';

	interface Props {
		/** Base URL of the Fuse server */
		url?: string;
		/** Milliseconds between reconnection attempts */
		reconnectDelay?: number;
		/** Display scale factor for the canvas (CSS) */
		scale?: number;
		/** Whether to show the floating connection status pill */
		showStatus?: boolean;
		/** Additional CSS class for the wrapper */
		class?: string;
	}

	let {
		url = 'http://localhost:9090',
		reconnectDelay = 3000,
		scale = 1,
		showStatus = true,
		class: className = ''
	}: Props = $props();

	let canvas: HTMLCanvasElement;
	let connectionState: 'connecting' | 'connected' | 'disconnected' = $state('connecting');
	let hasReceivedFrame = $state(false);

	// ── WebGL Shaders ──

	const VERT = `#version 300 es
		const vec2 pos[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
		const vec2 uv[4]  = vec2[](vec2(0,1),   vec2(1,1),  vec2(0,0),  vec2(1,0));
		out vec2 vUV;
		void main() {
			gl_Position = vec4(pos[gl_VertexID], 0.0, 1.0);
			vUV = uv[gl_VertexID];
		}
	`;

	const FRAG = `#version 300 es
		precision highp float;
		uniform sampler2D uVideo;
		in vec2 vUV;
		out vec4 fragColor;
		void main() {
			vec3 color = texture(uVideo, vec2(vUV.x, vUV.y * 0.5)).rgb;
			float alpha = texture(uVideo, vec2(vUV.x, vUV.y * 0.5 + 0.5)).r;
			fragColor = vec4(color, alpha);
		}
	`;

	function compileShader(ctx: WebGL2RenderingContext, type: number, source: string) {
		const s = ctx.createShader(type)!;
		ctx.shaderSource(s, source);
		ctx.compileShader(s);
		if (!ctx.getShaderParameter(s, ctx.COMPILE_STATUS)) {
			console.error('fuse: shader compile failed', ctx.getShaderInfoLog(s));
			return null;
		}
		return s;
	}

	function initWebGL(el: HTMLCanvasElement) {
		const ctx = el.getContext('webgl2', {
			alpha: true,
			premultipliedAlpha: false,
			desynchronized: true,
			powerPreference: 'high-performance'
		});
		if (!ctx) {
			console.error('fuse: webgl2 not supported');
			return null;
		}

		const vs = compileShader(ctx, ctx.VERTEX_SHADER, VERT);
		const fs = compileShader(ctx, ctx.FRAGMENT_SHADER, FRAG);
		if (!vs || !fs) return null;

		const prog = ctx.createProgram()!;
		ctx.attachShader(prog, vs);
		ctx.attachShader(prog, fs);
		ctx.linkProgram(prog);

		if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) {
			console.error('fuse: shader link failed', ctx.getProgramInfoLog(prog));
			return null;
		}

		ctx.useProgram(prog);

		const tex = ctx.createTexture();
		ctx.activeTexture(ctx.TEXTURE0);
		ctx.bindTexture(ctx.TEXTURE_2D, tex);
		ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE);
		ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE);
		ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.LINEAR);
		ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.LINEAR);
		ctx.uniform1i(ctx.getUniformLocation(prog, 'uVideo'), 0);

		ctx.enable(ctx.BLEND);
		ctx.blendFunc(ctx.SRC_ALPHA, ctx.ONE_MINUS_SRC_ALPHA);
		ctx.bindVertexArray(ctx.createVertexArray());

		return { ctx, tex };
	}

	onMount(() => {
		const video = document.createElement('video');
		video.autoplay = true;
		video.muted = true;
		video.playsInline = true;

		const gl = initWebGL(canvas);
		if (!gl) return;

		let pc: RTCPeerConnection | null = null;
		let dead = false;
		let frameReceived = false;

		async function connect() {
			if (dead) return;

			if (pc) {
				pc.onconnectionstatechange = null;
				pc.ontrack = null;
				pc.close();
				pc = null;
			}

			untrack(() => {
				connectionState = 'connecting';
			});

			const conn = new RTCPeerConnection();
			pc = conn;

			conn.addTransceiver('video', { direction: 'recvonly' });

			conn.ontrack = (e) => {
				video.srcObject = e.streams[0];
				video.play();
				untrack(() => {
					connectionState = 'connected';
				});
			};

			conn.onconnectionstatechange = () => {
				if (conn !== pc || dead) return;
				const s = conn.connectionState;

				if (s === 'connected') {
					untrack(() => {
						connectionState = 'connected';
					});
				} else if (s === 'failed' || s === 'closed') {
					untrack(() => {
						connectionState = 'disconnected';
					});
					setTimeout(connect, reconnectDelay);
				} else if (s === 'disconnected') {
					untrack(() => {
						connectionState = 'disconnected';
					});
					setTimeout(() => {
						if (conn === pc && conn.connectionState === 'disconnected') connect();
					}, 5000);
				}
			};

			const offer = await conn.createOffer();
			await conn.setLocalDescription(offer);

			try {
				const resp = await fetch(`${url}/offer`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(conn.localDescription)
				});
				if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
				await conn.setRemoteDescription(await resp.json());
			} catch {
				untrack(() => {
					connectionState = 'disconnected';
				});
				setTimeout(connect, reconnectDelay);
			}
		}

		// ── Render loop — only draw when a new video frame arrives ──

		const { ctx, tex } = gl;
		let raf: number;
		let needsDraw = false;

		// Use requestVideoFrameCallback when available (Chrome/CEF) to avoid
		// redundant texImage2D uploads when the video frame hasn't changed.
		const hasRVFC = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;

		function onVideoFrame() {
			if (dead) return;
			needsDraw = true;
			if (hasRVFC) video.requestVideoFrameCallback(onVideoFrame);
		}

		function render() {
			if (dead) return;

			// Without RVFC, fall back to checking readyState each frame
			if (!hasRVFC && video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0) {
				needsDraw = true;
			}

			if (needsDraw && video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0) {
				needsDraw = false;

				// Set $state flag exactly once via local guard
				if (!frameReceived) {
					frameReceived = true;
					untrack(() => {
						hasReceivedFrame = true;
					});
				}

				const w = video.videoWidth;
				const h = video.videoHeight / 2;

				if (canvas.width !== w || canvas.height !== h) {
					canvas.width = w;
					canvas.height = h;
					ctx.viewport(0, 0, w, h);
				}

				ctx.bindTexture(ctx.TEXTURE_2D, tex);
				ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA, ctx.RGBA, ctx.UNSIGNED_BYTE, video);
				ctx.clearColor(0, 0, 0, 0);
				ctx.clear(ctx.COLOR_BUFFER_BIT);
				ctx.drawArrays(ctx.TRIANGLE_STRIP, 0, 4);
			}

			raf = requestAnimationFrame(render);
		}

		if (hasRVFC) video.requestVideoFrameCallback(onVideoFrame);

		connect();
		raf = requestAnimationFrame(render);

		return () => {
			dead = true;
			cancelAnimationFrame(raf);
			if (pc) {
				pc.onconnectionstatechange = null;
				pc.ontrack = null;
				pc.close();
			}
			video.srcObject = null;
		};
	});
</script>

<div class="avatar-wrap {className}" style:--avatar-scale={scale}>
	<!-- Soft glow halo behind the avatar -->
	<div class="avatar-halo" class:visible={hasReceivedFrame} aria-hidden="true"></div>

	<!-- WebGL canvas — transparent background -->
	<canvas
		bind:this={canvas}
		class="avatar-canvas"
		class:visible={hasReceivedFrame}
		style="background: transparent;"
	></canvas>

	<!-- Disconnected overlay — shows whenever stream is not connected -->
	{#if showStatus && connectionState !== 'connected'}
		<div class="disconnect-overlay">
			<div class="disconnect-card">
				<svg
					class="disconnect-cloud"
					width="52"
					height="36"
					viewBox="0 0 42 30"
					fill="none"
					aria-hidden="true"
				>
					<!-- Cloud body -->
					<path
						d="M32 24H10C6 24 3 21 3 17.5C3 14.5 5.3 12 8.2 11.5C8.2 11.3 8.2 11 8.2 10.8C8.2 7.3 11 4.5 14.5 4.5C17 4.5 19.1 6 20.1 8.1C20.8 7.7 21.6 7.5 22.5 7.5C25.3 7.5 27.5 9.7 27.5 12.5C27.5 12.7 27.5 12.8 27.5 13C31.5 13.4 34.5 16.8 34.5 20.8C34.5 22.7 33.5 24 32 24Z"
						fill="oklch(0.72 0.15 25 / 0.5)"
						stroke="var(--overlay-card-border)"
						stroke-width="0.8"
					/>
					<!-- Sad face -->
					<circle cx="16" cy="15.5" r="1.5" fill="var(--overlay-glass-text-muted)" />
					<circle cx="26" cy="15.5" r="1.5" fill="var(--overlay-glass-text-muted)" />
					<path
						d="M15 21 Q21 18 27 21"
						stroke="var(--overlay-glass-text-muted)"
						stroke-width="1.1"
						stroke-linecap="round"
						fill="none"
					/>
					<!-- Tear drop -->
					<path
						d="M17.5 17.5 C17.5 17.5 18.5 20 17.5 21.5 C16.5 20 17.5 17.5 17.5 17.5Z"
						fill="oklch(0.72 0.08 220 / 0.4)"
					/>
				</svg>
				<span class="disconnect-text">uh oh! reconnecting...</span>
				<div class="disconnect-dots" aria-hidden="true">
					<span class="d-dot"></span>
					<span class="d-dot"></span>
					<span class="d-dot"></span>
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.avatar-wrap {
		position: relative;
		display: flex;
		align-items: flex-end;
		justify-content: flex-start;
		width: 800px;
		height: 600px;
		transform: scale(var(--avatar-scale, 1));
		transform-origin: bottom left;
		animation: avatar-idle-bob 6s ease-in-out infinite;
		will-change: transform;
	}

	/* ── Glow halo — lightweight, no blur filter ── */
	.avatar-halo {
		position: absolute;
		bottom: -10px;
		left: 50%;
		transform: translateX(-50%);
		width: 60%;
		height: 30%;
		background: radial-gradient(
			ellipse at 50% 80%,
			oklch(0.8 0.08 220 / 0.15) 0%,
			oklch(0.85 0.05 210 / 0.06) 50%,
			transparent 80%
		);
		border-radius: 50%;
		pointer-events: none;
		opacity: 0;
		transition: opacity 1.2s ease-out;
		z-index: 0;
	}

	.avatar-halo.visible {
		opacity: 1;
	}

	/* ── Canvas — no drop-shadow filter (perf killer on large transparent canvas) ── */
	.avatar-canvas {
		position: relative;
		z-index: 1;
		max-height: 100%;
		width: auto;
		opacity: 0;
		transition: opacity 0.6s ease-out;
	}

	.avatar-canvas.visible {
		opacity: 1;
	}

	/* ── Disconnect overlay — full canvas coverage ── */
	.disconnect-overlay {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		padding-top: 150px;
		z-index: 10;
		animation: disconnect-fade-in 0.5s ease-out both;
	}

	.disconnect-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding: 28px 40px 22px;
		background: var(--overlay-card-bg);
		border: 1.5px solid oklch(0.65 0.18 25 / 0.3);
		border-radius: 22px;
		box-shadow:
			0 4px 20px var(--overlay-card-shadow),
			0 8px 32px var(--overlay-card-shadow-soft),
			0 0 40px oklch(0.65 0.18 25 / 0.06);
		backdrop-filter: blur(12px);
		animation: card-bounce-in 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}

	.disconnect-cloud {
		animation: cloud-sad-bob 2s ease-in-out infinite;
		filter: drop-shadow(0 2px 6px oklch(0.65 0.18 25 / 0.2));
	}

	.disconnect-text {
		font-family: var(--font-sans);
		font-size: 15px;
		font-weight: 700;
		color: var(--overlay-glass-text);
		letter-spacing: 0.02em;
		text-align: center;
		line-height: 1.3;
	}

	.disconnect-dots {
		display: flex;
		gap: 5px;
		margin-top: 2px;
	}

	.d-dot {
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: oklch(0.65 0.18 25);
		animation: dot-bounce 1.4s ease-in-out infinite;
	}
	.d-dot:nth-child(2) {
		animation-delay: 0.15s;
	}
	.d-dot:nth-child(3) {
		animation-delay: 0.3s;
	}

	/* ── Keyframes ── */

	@keyframes avatar-idle-bob {
		0%,
		100% {
			transform: scale(var(--avatar-scale, 1)) translateY(0);
		}
		40% {
			transform: scale(var(--avatar-scale, 1)) translateY(-4px);
		}
		60% {
			transform: scale(var(--avatar-scale, 1)) translateY(-6px);
		}
	}

	@keyframes disconnect-fade-in {
		0% {
			opacity: 0;
		}
		100% {
			opacity: 1;
		}
	}

	@keyframes card-bounce-in {
		0% {
			opacity: 0;
			transform: translateY(20px) scale(0.8) rotate(-3deg);
		}
		100% {
			opacity: 1;
			transform: translateY(0) scale(1) rotate(-1deg);
		}
	}

	@keyframes cloud-sad-bob {
		0%,
		100% {
			transform: translateY(0) rotate(0deg);
		}
		30% {
			transform: translateY(-3px) rotate(-2deg);
		}
		60% {
			transform: translateY(-1px) rotate(1deg);
		}
	}

	@keyframes dot-bounce {
		0%,
		80%,
		100% {
			transform: scale(1);
			opacity: 0.4;
		}
		40% {
			transform: scale(1.4);
			opacity: 1;
		}
	}
</style>
