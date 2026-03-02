import type { PageLoad } from './$types';

export const load: PageLoad = async ({ url, fetch }) => {
	const theme = url.searchParams.get('theme') === 'dark' ? 'dark' : 'light';

	const res = await fetch('/api/overlay/title');
	const titleData: { title: string; category: string } = await res.json();

	return { theme, titleData };
};
