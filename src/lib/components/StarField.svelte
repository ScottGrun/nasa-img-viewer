<script lang="ts">
	import { fade } from 'svelte/transition';
	import { starShadows } from '#lib/stars.js';

	// Seconds per twinkle, and per screen width drifted: only 1.5 to 3 pixels a second on a laptop.
	// Twinkles differ so the layers never brighten together; bigger stars drift faster, for depth.
	const layers = [
		{ size: 1.5, twinkle: 11, drift: 960, shadows: starShadows(90, 11) },
		{ size: 2, twinkle: 17, drift: 760, shadows: starShadows(70, 23) },
		{ size: 3, twinkle: 13, drift: 520, shadows: starShadows(40, 37) }
	];
</script>

<div
	in:fade={{ duration: 1200 }}
	aria-hidden="true"
	data-testid="star-field"
	class="sky pointer-events-none fixed inset-0 -z-10 overflow-hidden"
>
	{#each layers as { size, twinkle, drift, shadows } (shadows)}
		<div
			class="stars"
			style="width:{size}px;height:{size}px;box-shadow:{shadows};--twinkle:{twinkle}s;--drift:{drift}s"
		></div>
	{/each}
</div>

<style>
	.sky {
		background:
			radial-gradient(60% 50% at 80% 0%, rgb(56 72 140 / 0.16), transparent),
			radial-gradient(50% 50% at 10% 100%, rgb(88 60 130 / 0.1), transparent);
	}

	/* Only opacity and transform move, so the browser never has to repaint the stars */
	.stars {
		position: absolute;
		top: 0;
		left: 0;
		border-radius: 50%;
		opacity: 0.75;
		animation:
			twinkle var(--twinkle) ease-in-out infinite alternate,
			drift var(--drift) linear infinite;
	}

	/* The same stars one screen over, so the drift loops without a seam */
	.stars::after {
		content: '';
		position: absolute;
		left: 100vw;
		width: inherit;
		height: inherit;
		border-radius: inherit;
		box-shadow: inherit;
	}

	@keyframes twinkle {
		from {
			opacity: 0.5;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes drift {
		to {
			transform: translateX(-100vw);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.stars {
			animation: none;
		}
	}
</style>
