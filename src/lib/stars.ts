// Mulberry32: a small seeded generator, so the sky looks the same on every visit
const seeded = (seed: number) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Mostly white, with the odd cool or warm one
const TINTS = ['255 255 255', '255 255 255', '200 215 255', '255 232 210'];

/**
 * A layer of stars as one `box-shadow` value. Positions are viewport units, so the sky fills any
 * window without redrawing. They span exactly one screen, so copies can sit side by side.
 */
export const starShadows = (count: number, seed: number): string => {
	const random = seeded(seed);
	return Array.from({ length: count }, () => {
		const x = (random() * 100).toFixed(2);
		const y = (random() * 100).toFixed(2);
		const alpha = (0.4 + random() * 0.6).toFixed(2);
		const tint = TINTS[Math.floor(random() * TINTS.length)];
		return `${x}vw ${y}vh rgb(${tint} / ${alpha})`;
	}).join(',');
};
