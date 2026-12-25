import { describe, expect, it } from 'vitest';
import { starShadows } from './stars.js';

describe('starShadows', () => {
	it('makes the requested number of stars', () => {
		expect(starShadows(40, 1).split(',')).toHaveLength(40);
	});

	it('is stable for a seed and differs between seeds', () => {
		expect(starShadows(10, 1)).toBe(starShadows(10, 1));
		expect(starShadows(10, 1)).not.toBe(starShadows(10, 2));
	});

	it('keeps every star within one screen, so copies tile', () => {
		for (const star of starShadows(200, 3).split(',')) {
			const [, x, y] = star.match(/^(-?[\d.]+)vw (-?[\d.]+)vh rgb\(/)!;
			for (const value of [Number(x), Number(y)]) {
				expect(value).toBeGreaterThanOrEqual(0);
				expect(value).toBeLessThanOrEqual(100);
			}
		}
	});
});
