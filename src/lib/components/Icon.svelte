<script lang="ts" module>
	const PATHS = {
		books: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.500zm0 0A2.5 2.5 0 0 0 6.5 22H20v-5',
		search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 4.500 4.500',
		plus: 'M12 5v14M5 12h14',
		minus: 'M5 12h14',
		people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M18 15a6 6 0 0 1 4 6',
		back: 'm15 5-7 7 7 7',
		next: 'm9 5 7 7-7 7',
		down: 'm6 9 6 6 6-6',
		close: 'M6 6l12 12M18 6 6 18',
		edit: 'M16.500 3.500a2.100 2.100 0 0 1 3 3L8 18l-4 1 1-4z',
		play: 'M8 5v14l11-7z',
		camera: 'M4 8h3l2-3h6l2 3h3v11H4zm8 2a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z',
		star: 'm12 3 2.700 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100-4.400-4.300 6.100-.900z',
		check: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM8 12.500l2.500 2.500L16 9.500',
		pot: 'M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 3v3m6-3v3'
	};
	export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
	let { name, class: klass = 'size-5' }: { name: IconName; class?: string } = $props();
</script>

<svg viewBox="0 0 24 24" class="shrink-0 {klass}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	<path d={PATHS[name]} />
</svg>
