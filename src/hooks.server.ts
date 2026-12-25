import type { Handle } from '@sveltejs/kit/hooks';

// The fonts used above the fold are preloaded, so `font-display: optional` nearly always has them
// in time for the first paint. Optional fonts never swap in late, so text never reflows.
const FONTS = /\/(inter-latin-wght|dm-mono-latin-400)-normal[^/]*\.woff2$/;

export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		preload: ({ type, path }) => type === 'js' || type === 'css' || FONTS.test(path)
	});
