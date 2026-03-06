import type { PageLoad } from './$types';

export const load: PageLoad = async ({ url, fetch }) => {
	const theme = url.searchParams.get('theme') === 'dark' ? 'dark' : 'light';

	const [titleRes, kanadeRes] = await Promise.all([
		fetch('/api/overlay/title'),
		fetch('/api/overlay/kanade')
	]);

	const titleData: { title: string; category: string } = await titleRes.json();
	const kanadeData: { port: number } = await kanadeRes.json();

	return { theme, titleData, kanadeData };
};
