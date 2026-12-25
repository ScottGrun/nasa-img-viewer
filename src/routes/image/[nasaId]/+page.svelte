<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Image from '#lib/components/Image.svelte';
	import ImageLightbox from '#lib/components/ImageLightbox.svelte';
	import ImageTag from '#lib/components/ImageTag.svelte';
	import { twMerge } from 'tailwind-merge';
	import type { PageData, Snapshot } from './$types';
	import type { Loaded } from '#lib/components/InfiniteGallery.svelte';
	import RelatedImageGallery from './RelatedImageGallery.svelte';
	import { formatExifDate } from '#lib/helpers.js';

	interface Props {
		data: PageData;
	}
	let { data }: Props = $props();
	const asset = $derived(data.asset);
	const metadata = $derived(data.metadata);

	const keywords = $derived(metadata['AVAIL:Keywords'] ?? []);
	// Known before the image loads, so its box never changes size
	const knownRatio = $derived.by(() => {
		const width = Number(metadata['EXIF:ImageWidth'] ?? metadata['File:ImageWidth']);
		const height = Number(metadata['EXIF:ImageHeight'] ?? metadata['File:ImageHeight']);
		return data.aspectRatio ?? (width > 0 && height > 0 ? width / height : undefined);
	});
	const aspectRatio = $derived(knownRatio ?? 16 / 9);

	const originalWidth = $derived(
		Number(metadata['EXIF:ImageWidth'] ?? metadata['File:ImageWidth'] ?? Number.NaN)
	);

	// Related images loaded by scrolling. Only applies while it matches this image; restored on Back.
	let relatedLoaded = $state<Loaded | undefined>(undefined);
	export const snapshot: Snapshot<Loaded | undefined> = {
		capture: () => $state.snapshot(relatedLoaded),
		restore: (value) => {
			relatedLoaded = value;
		}
	};

	let trigger: HTMLButtonElement | undefined = $state(undefined);
	let lightbox: ComponentProps<typeof ImageLightbox>['initial'] | null = $state(null);

	const openLightbox = (event: MouseEvent) => {
		const img = trigger?.querySelector('img');
		if (!img?.currentSrc) return;
		const rect = img.getBoundingClientRect();
		const pointerType = (event as PointerEvent).pointerType;
		lightbox = {
			src: img.currentSrc,
			aspect: img.naturalWidth / img.naturalHeight || aspectRatio,
			rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
			pointer:
				pointerType === 'mouse' || pointerType === 'pen'
					? { x: event.clientX, y: event.clientY }
					: undefined
		};
	};
	const targetRect = () => {
		const rect = trigger?.querySelector('img')?.getBoundingClientRect();
		return rect && { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
	};
	const closeLightbox = () => {
		lightbox = null;
		trigger?.focus();
	};

	const photographer = $derived(metadata['AVAIL:Photographer']);
	const location = $derived(metadata['AVAIL:Location']);
	const date = $derived(
		metadata['EXIF:DateTimeOriginal'] ?? metadata['Composite:DateTimeOriginal']
	);
	const year = $derived(date ? date.split(':')[0] : undefined);
</script>

<svelte:head>
	<title>{metadata['AVAIL:Title']} | NASA Image Viewer</title>
</svelte:head>

{#snippet imageInfo(name: string, value?: string, query?: string)}
	{#if Boolean(value)}
		<div>
			<span class="block font-mono text-xs text-neutral-600">{name}</span>
			{#if query}
				<a
					href={resolve(`/?${query}`)}
					class="mt-2 block text-sm font-semibold text-primary-dark transition-colors hover:text-nasa-red"
					>{value}</a
				>
			{:else}
				<span class="mt-2 block text-sm font-semibold text-primary-dark">{value}</span>
			{/if}
		</div>
	{/if}
{/snippet}

<div class="image-page pb-6">
	<main class="layout">
		<h1 class="title text-2xl font-extrabold text-primary-dark">
			{metadata['AVAIL:Title']}
		</h1>
		<div class="first-screen" style:--ratio={aspectRatio}>
			<div
				class="title-space text-2xl font-extrabold"
				data-title={metadata['AVAIL:Title']}
				aria-hidden="true"
			></div>
			<div class="stage">
				{#key page.params.nasaId}
					<button
						bind:this={trigger}
						type="button"
						aria-label="View full screen"
						class="fitted m-0 block cursor-zoom-in border-0 bg-transparent p-0"
						onclick={openLightbox}
					>
						<Image
							images={asset.items}
							alt={metadata['EXIF:ImageDescription']}
							class={twMerge('block w-full rounded-lg', !knownRatio && 'object-contain')}
							loading="eager"
							fetchpriority="high"
							{aspectRatio}
							fixedRatio
						/>
					</button>
					{#if lightbox}
						<ImageLightbox
							images={asset.items}
							alt={metadata['EXIF:ImageDescription']}
							{originalWidth}
							initial={lightbox}
							{targetRect}
							onclose={closeLightbox}
						/>
					{/if}
				{/key}
			</div>
		</div>

		<div class="info">
			<p class="description prose-sm mb-6 max-w-none text-base text-neutral-800">
				<!-- eslint-disable-next-line svelte/no-at-html-tags -- NASA API description is trusted HTML markup from the NASA Image API -->
				{@html metadata['AVAIL:Description']}
			</p>
			<div class="mt-2 flex flex-wrap gap-8">
				{@render imageInfo(
					'Photographer',
					photographer,
					photographer && new URLSearchParams({ photographer }).toString()
				)}
				{@render imageInfo('Album', metadata['AVAIL:Album']?.[0])}
				{@render imageInfo(
					'Location',
					location,
					location && new URLSearchParams({ location }).toString()
				)}
				{@render imageInfo(
					'Date',
					formatExifDate(date),
					year && `year_start=${year}&year_end=${year}`
				)}
			</div>
			<div class="mt-6 flex flex-wrap gap-3">
				{#each keywords as keyword, i (`${keyword}:${i}`)}
					<ImageTag {keyword} />
				{/each}
			</div>
		</div>
	</main>
	{#await data.related}
		<p class="mt-6 text-sm text-neutral-600">Loading related images…</p>
	{:then related}
		{#key page.params.nasaId}
			<RelatedImageGallery
				nasaId={page.params.nasaId ?? ''}
				images={related.images}
				hasMore={related.hasMore}
				query={related.query}
				bind:loaded={relatedLoaded}
				class="mt-6"
			/>
		{/key}
	{/await}
</div>

<style>
	.image-page {
		container-type: inline-size;
	}

	.layout {
		--gap: 0.75rem;
		--sidebar: 0rem;
		display: grid;
		grid-template-rows: auto 1fr;
	}

	/* Above .first-screen, which overlaps it, so the title can still be selected */
	.title {
		grid-area: 1 / 1 / 2 / -1;
		z-index: 1;
	}

	/* The title and image together end at the fold. `svh` ignores mobile browser bars sliding away. */
	.first-screen {
		grid-area: 1 / 1 / 3 / 2;
		display: flex;
		flex-direction: column;
		max-height: max(100svh - var(--header-height), 26rem);
	}

	/* An invisible copy of the title: it takes the same height, so the image gets exactly the rest */
	.title-space {
		width: calc(100% + var(--sidebar));
		visibility: hidden;
	}
	.title-space::before {
		content: attr(data-title);
	}

	/* As tall as a full-width image needs, shrinking to what the title leaves of the screen */
	.stage {
		container-type: size;
		display: grid;
		place-items: start center;
		min-height: 0;
		padding-block: var(--gap);
		flex: 0 1 calc((100cqw - var(--sidebar)) / var(--ratio) + 2 * var(--gap));
	}

	/* As large as fits in both directions */
	.fitted {
		width: min(100cqw, 100cqh * var(--ratio));
	}

	@media (min-width: 1024px) {
		.layout {
			--sidebar: calc(400px + 1rem);
			grid-template-columns: minmax(0, 1fr) 400px;
			column-gap: 1rem;
		}
		.info {
			grid-area: 2 / 2;
			padding-top: var(--gap);
		}
		/* Lines up the top of the letters, not of the line box, with the top of the image */
		.description {
			margin-top: calc((1cap - 1lh) / 2);
		}
	}
</style>
