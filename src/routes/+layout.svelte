<script lang="ts">
	import '../app.css';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { version } from '../../package.json';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';

	let { data, children } = $props();

	const links: { href: string; label: string; icon: IconName }[] = [
		{ href: '/', label: 'Books', icon: 'books' },
		{ href: '/search', label: 'Search', icon: 'search' },
		{ href: '/recipes/new', label: 'Add', icon: 'plus' },
		{ href: '/cooked', label: 'Cooked', icon: 'check' },
		{ href: '/settings', label: 'Household', icon: 'people' }
	];

	onNavigate((navigation) => {
		// Typing in search changes only the query, which should not animate.
		if (!document.startViewTransition || navigation.from?.url.pathname === navigation.to?.url.pathname)
			return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head><title>Cinnamon</title></svelte:head>

{#if data.user}
	<!-- On a phone a recipe has its own back button, and the bar would cover its actions. -->
	<nav
		class="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-1/2 z-20 -translate-x-1/2 rounded-full border border-line bg-surface/85 p-1.5 shadow-soft backdrop-blur-xl [view-transition-name:nav] md:inset-x-0 md:top-0 md:bottom-auto md:translate-x-0 md:rounded-none md:border-x-0 md:border-t-0 md:bg-ink/85 md:p-0
			{page.route.id === '/recipes/[id]' ? 'max-md:hidden' : ''}"
	>
		<div class="mx-auto flex max-w-5xl items-center gap-1.5 md:gap-2 md:px-6">
			<a href="/" class="mr-auto hidden py-4 md:block"><Logo nameOnly class="h-5" /></a>
			{#each links as link (link.href)}
				{@const active = page.url.pathname === link.href}
				<a
					href={link.href}
					aria-label={link.label}
					aria-current={active ? 'page' : undefined}
					class="press flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold md:h-10 md:px-4
						{active ? 'bg-sage px-5 text-white' : 'w-11 bg-raised text-cream/80 md:w-auto md:bg-transparent'}"
				>
					<Icon name={link.icon} />
					<span class={active ? '' : 'hidden md:inline'}>{link.label}</span>
				</a>
			{/each}
		</div>
	</nav>
{/if}

<main class="pb-32 md:pt-16 md:pb-16">
	{@render children()}
	{#if data.user}
		<footer class="mt-6 text-center text-xs text-muted">Cinnamon {version}</footer>
	{/if}
</main>
