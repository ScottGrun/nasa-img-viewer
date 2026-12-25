export type Theme = 'light' | 'dark';

// The inline script in app.html reads the same key, so the first paint is already right
export const THEME_KEY = 'theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

const savedTheme = (): Theme | undefined => {
	try {
		const saved = localStorage.getItem(THEME_KEY);
		return saved === 'dark' || saved === 'light' ? saved : undefined;
	} catch {
		return undefined; // Storage can be blocked
	}
};

let current = $state<Theme>('light');

const apply = (next: Theme) => {
	current = next;
	document.documentElement.dataset.theme = next;
};

export const theme = {
	get isDark() {
		return current === 'dark';
	},
	/** Picks up the theme set before hydration, then follows the system until one is chosen. */
	init() {
		const system = matchMedia(DARK_QUERY);
		apply(savedTheme() ?? (system.matches ? 'dark' : 'light'));
		const onSystemChange = () => {
			if (!savedTheme()) apply(system.matches ? 'dark' : 'light');
		};
		system.addEventListener('change', onSystemChange);
		return () => system.removeEventListener('change', onSystemChange);
	},
	toggle() {
		apply(current === 'dark' ? 'light' : 'dark');
		try {
			localStorage.setItem(THEME_KEY, current);
		} catch {
			// Still applies for this visit
		}
	}
};
