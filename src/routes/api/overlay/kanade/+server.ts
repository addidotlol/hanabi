import { json } from '@sveltejs/kit';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RequestHandler } from './$types.js';

const DATA_DIR = resolve('data');
const KANADE_FILE = resolve(DATA_DIR, 'kanade.json');

interface KanadeConfig {
	port: number;
}

const DEFAULTS: KanadeConfig = {
	port: 24124
};

async function readKanade(): Promise<KanadeConfig> {
	try {
		const raw = await readFile(KANADE_FILE, 'utf-8');
		return { ...DEFAULTS, ...JSON.parse(raw) };
	} catch {
		return { ...DEFAULTS };
	}
}

async function writeKanade(data: KanadeConfig): Promise<void> {
	if (!existsSync(DATA_DIR)) {
		await mkdir(DATA_DIR, { recursive: true });
	}
	await writeFile(KANADE_FILE, JSON.stringify(data, null, '\t') + '\n', 'utf-8');
}

export const GET: RequestHandler = async () => {
	const data = await readKanade();
	return json(data);
};

export const PUT: RequestHandler = async ({ request }) => {
	const body = await request.json();
	const port = typeof body.port === 'number' ? body.port : DEFAULTS.port;

	const data: KanadeConfig = {
		port: Math.max(1, Math.min(65535, Math.round(port)))
	};
	await writeKanade(data);
	return json(data);
};
