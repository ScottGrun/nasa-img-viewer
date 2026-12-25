import { expect, test, type Page } from '@playwright/test';

const toggle = (page: Page) => page.getByRole('button', { name: 'Dark mode' });
const stars = (page: Page) => page.getByTestId('star-field');
const html = (page: Page) => page.locator('html');
const DARK = 'rgb(8, 11, 20)';
const LIGHT = 'rgb(255, 255, 255)';

test('light by default; the toggle turns on dark mode and stars, and back', async ({ page }) => {
	await page.goto('/');
	await expect(html(page)).toHaveCSS('background-color', LIGHT);
	await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
	await expect(stars(page)).toHaveCount(0);

	// Retried, since a click before hydration does nothing
	await expect(async () => {
		await toggle(page).click();
		await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true', { timeout: 500 });
	}).toPass();
	await expect(html(page)).toHaveCSS('background-color', DARK);
	await expect(stars(page)).toBeVisible();

	await toggle(page).click();
	await expect(html(page)).toHaveCSS('background-color', LIGHT);
	await expect(stars(page)).toHaveCount(0);
});

test('a saved choice beats the system setting and survives navigation', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/');
	await expect(stars(page)).toBeVisible();
	await toggle(page).click();
	await expect(html(page)).toHaveAttribute('data-theme', 'light');
	await page.reload();
	await expect(html(page)).toHaveAttribute('data-theme', 'light');
	await page.locator('main a[href^="/image/"]').first().click({ force: true });
	await expect(page.locator('h1')).toBeVisible();
	await expect(html(page)).toHaveAttribute('data-theme', 'light');
});

test('follows a system change while nothing is saved', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/');
	await expect(stars(page)).toBeVisible();
	await page.emulateMedia({ colorScheme: 'light' });
	await expect(html(page)).toHaveAttribute('data-theme', 'light');
	await expect(stars(page)).toHaveCount(0);
});

test('is dark before the app starts, so it does not flash', async ({ browser }) => {
	const context = await browser.newContext({ colorScheme: 'dark' });
	const page = await context.newPage();
	// With the app's own scripts blocked, only the inline one in app.html can set the theme
	await page.route('**/_app/**/*.js', (route) => route.abort());
	await page.goto('/');
	await expect(html(page)).toHaveCSS('background-color', DARK);
	await context.close();
});

test('stars never block clicks, and hold still with reduced motion', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/');
	await expect(stars(page)).toHaveCSS('pointer-events', 'none');
	const layer = stars(page).locator('.stars').first();
	await expect(layer).not.toHaveCSS('animation-name', 'none');
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await expect(layer).toHaveCSS('animation-name', 'none');
});
