import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { triggerAction } from '$lib/server/hotkeys.js';

export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json();
	const action = typeof body?.action === 'string' ? body.action : '';

	if (!action) {
		return json({ error: 'Missing "action" field' }, { status: 400 });
	}

	const ok = triggerAction(action);

	if (!ok) {
		return json({ error: `Unknown action: ${action}` }, { status: 400 });
	}

	return json({ ok: true, action });
};
