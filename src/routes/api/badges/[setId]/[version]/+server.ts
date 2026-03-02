import { error } from '@sveltejs/kit';
import { getBadgeImage, type BadgeScale } from '$lib/server/twitch/badges.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async ({ params, url }) => {
	const { setId, version } = params;
	const scaleParam = url.searchParams.get('scale');
	const scale: BadgeScale = scaleParam === '1' ? 1 : scaleParam === '2' ? 2 : 4;

	const result = await getBadgeImage(setId, version, scale);

	if (result.isErr()) {
		const msg = result.error.message;
		if (msg.includes('not found')) {
			error(404, msg);
		}
		if (msg.includes('not initialized')) {
			error(503, 'Twitch integration not connected');
		}
		error(500, msg);
	}

	const { buffer, contentType, title } = result.value;

	return new Response(new Uint8Array(buffer), {
		headers: {
			'Content-Type': contentType,
			'Cache-Control': 'public, max-age=86400, immutable',
			'X-Badge-Title': title
		}
	});
};
