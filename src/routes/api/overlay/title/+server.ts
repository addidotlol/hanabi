import { json } from '@sveltejs/kit';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RequestHandler } from './$types.js';

const DATA_DIR = resolve('data');
const TITLE_FILE = resolve(DATA_DIR, 'title.json');

interface TitleData {
	title: string;
	category: string;
}

const DEFAULTS: TitleData = {
	title: 'cozy rain day stream',
	category: 'Just Chatting'
};

async function readTitle(): Promise<TitleData> {
	try {
		const raw = await readFile(TITLE_FILE, 'utf-8');
		return { ...DEFAULTS, ...JSON.parse(raw) };
	} catch {
		return { ...DEFAULTS };
	}
}

async function writeTitle(data: TitleData): Promise<void> {
	if (!existsSync(DATA_DIR)) {
		await mkdir(DATA_DIR, { recursive: true });
	}
	await writeFile(TITLE_FILE, JSON.stringify(data, null, '\t') + '\n', 'utf-8');
}

export const GET: RequestHandler = async () => {
	const data = await readTitle();
	return json(data);
};

export const PUT: RequestHandler = async ({ request }) => {
	const body = await request.json();
	const title = typeof body.title === 'string' ? body.title.trim() : DEFAULTS.title;
	const category = typeof body.category === 'string' ? body.category.trim() : DEFAULTS.category;

	const data: TitleData = {
		title: title || DEFAULTS.title,
		category: category || DEFAULTS.category
	};
	await writeTitle(data);
	return json(data);
};
