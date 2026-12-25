import { expect, test, type Page } from '@playwright/test';

const LANDSCAPE = '/image/AFRC2026-0062-27';
// Portrait, and NASA's metadata has no size for it
const PORTRAIT = '/image/S65-14150';
const HEADER = 90;

const layout = (page: Page) =>
	page.evaluate(() => {
		const title = document.querySelector('h1')?.getBoundingClientRect() ?? new DOMRect();
		const image =
			document.querySelector('main picture img')?.getBoundingClientRect() ?? new DOMRect();
		return {
			above: image.top - title.bottom,
			below: innerHeight - image.bottom,
			top: image.top,
			bottom: image.bottom,
			left: image.left,
			ratio: image.height ? image.width / image.height : 0,
			overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
		};
	});

const loaded = (page: Page) =>
	expect
		.poll(() =>
			page
				.locator('main picture img')
				.first()
				.evaluate((el: HTMLImageElement) => (el.complete ? el.naturalWidth : 0))
		)
		.toBeGreaterThan(0);

for (const [name, path] of [
	['landscape', LANDSCAPE],
	['portrait', PORTRAIT]
]) {
	for (const viewport of [
		{ width: 1440, height: 900 },
		{ width: 1024, height: 640 }
	]) {
		test(`${name} fits above the fold, right under the title, at ${viewport.width}px`, async ({
			page
		}) => {
			await page.setViewportSize(viewport);
			await page.goto(path);
			await loaded(page);
			const { above, below, top, overflow } = await layout(page);
			expect(Math.abs(above - 12)).toBeLessThanOrEqual(1);
			expect(below).toBeGreaterThanOrEqual(11);
			// A photo limited by height has the same gap below as above
			if (name === 'portrait') expect(Math.abs(above - below)).toBeLessThanOrEqual(1);

			// The first line's capitals start level with the image, about 6px into a 24px line
			const text = (await page.locator('main .description').boundingBox())!.y;
			expect(Math.abs(text + 6 - top)).toBeLessThanOrEqual(1);
			expect(overflow).toBe(0);
		});
	}

	test(`${name} fits on a phone`, async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(path);
		await loaded(page);
		const { above, below, overflow } = await layout(page);
		expect(Math.abs(above - 12)).toBeLessThanOrEqual(1);
		expect(below).toBeGreaterThanOrEqual(11);
		expect(overflow).toBe(0);
	});

	for (const viewport of [
		{ width: 1440, height: 900 },
		{ width: 390, height: 844 }
	]) {
		test(`${name} has no layout shift at ${viewport.width}px, even on a slow connection`, async ({
			page
		}) => {
			await page.setViewportSize(viewport);
			// Slow fonts and images, so anything that moves when they arrive is caught
			await page.route(/\.woff2?$|images-assets\.nasa\.gov/, async (route) => {
				await new Promise((done) => setTimeout(done, 1500));
				await route.continue().catch(() => {});
			});
			await page.addInitScript(() => {
				const w = window as unknown as { __shift: number };
				w.__shift = 0;
				new PerformanceObserver((list) => {
					for (const entry of list.getEntries())
						w.__shift += (entry as unknown as { value: number }).value;
				}).observe({ type: 'layout-shift', buffered: true });
			});
			await page.goto(path, { waitUntil: 'commit' });
			await expect(page.locator('main picture img')).toBeAttached();
			// Styled, so past the point where the browser may first paint
			await expect.poll(async () => (await layout(page)).ratio).toBeGreaterThan(0);
			const before = await layout(page);
			await loaded(page);
			await expect(page.locator('h2:text("Related images")')).toBeAttached();
			await page.waitForTimeout(300);
			expect(await layout(page)).toEqual(before);
			expect(await page.evaluate(() => (window as unknown as { __shift: number }).__shift)).toBe(0);

			const natural = await page
				.locator('main picture img')
				.evaluate((el: HTMLImageElement) => el.naturalWidth / el.naturalHeight);
			expect(before.ratio).toBeCloseTo(natural, 2);
		});
	}
}

test('the header keeps the height the image page counts on', async ({ page }) => {
	await page.goto('/');
	expect((await page.locator('header').boundingBox())!.height).toBe(HEADER);
});
