import type { RequestHandler } from './$types.js';
import { readHotkeys, generatePowerShellScript } from '$lib/server/hotkeys.js';

export const GET: RequestHandler = async ({ url }) => {
	const bindings = await readHotkeys();

	// Use the request origin as the server URL, or fall back to localhost
	const serverUrl = url.origin || 'http://localhost:5173';
	const script = generatePowerShellScript(bindings, serverUrl);

	return new Response(script, {
		headers: {
			'Content-Type': 'application/octet-stream',
			'Content-Disposition': 'attachment; filename="hanabi-hotkeys.ps1"'
		}
	});
};
