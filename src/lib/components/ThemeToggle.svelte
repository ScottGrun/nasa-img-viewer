<script lang="ts">
	import { theme } from '#lib/theme.svelte.js';
</script>

<!-- The icon is picked by CSS, so it is right before hydration too -->
<button
	type="button"
	aria-label="Dark mode"
	aria-pressed={theme.isDark}
	class="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-primary-dark"
	onclick={theme.toggle}
>
	<svg
		viewBox="0 0 24 24"
		class="size-5"
		fill="none"
		stroke="currentColor"
		stroke-width="1.75"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<path class="dark:hidden" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
		<g class="hidden dark:inline">
			<circle cx="12" cy="12" r="4" />
			<path
				d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"
			/>
		</g>
	</svg>
</button>
