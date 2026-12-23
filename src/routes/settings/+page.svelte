<script lang="ts">
	import { enhance } from '$app/forms';
	import AccountForm from '#lib/components/AccountForm.svelte';
	import AiSettings from '#lib/components/AiSettings.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import TelegramSettings from '#lib/components/TelegramSettings.svelte';
	import ThemePicker from '#lib/components/ThemePicker.svelte';

	let { data, form } = $props();
	let admin = $derived(data.user?.role === 'admin');

	const sure = (message: string) => (e: SubmitEvent) => confirm(message) || e.preventDefault();
</script>

<div class="mx-auto max-w-xl space-y-8 p-5 pt-[calc(1.5rem+env(safe-area-inset-top))] md:p-8">
	<h1 class="text-4xl font-semibold">Household</h1>

	<!-- Pinned to the top of the screen, so it shows wherever on the page you were. -->
	{#if form && 'error' in form}
		<p role="alert" class="sticky top-3 z-10 rounded-2xl bg-red-950 p-4 text-sm text-red-200 shadow-soft md:top-20">{form.error}</p>
	{:else if form && 'message' in form}
		<p role="status" class="panel sticky top-3 z-10 p-4 text-sm shadow-soft md:top-20">{form.message}</p>
	{/if}

	<section>
		<h2 class="eyebrow mb-3 px-1">Members</h2>
		<div class="panel divide-y divide-line px-4">
			{#each data.members as m (m.id)}
				<div class="flex items-center gap-3 py-3">
					<span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-sage font-semibold text-white" aria-hidden="true">{m.name.charAt(0).toUpperCase()}</span>
					<div class="min-w-0 flex-1 leading-tight">
						<p class="truncate font-medium">{m.name}</p>
						<p class="text-sm break-words text-muted">@{m.username} · {m.role === 'admin' ? 'admin' : 'user'}</p>
					</div>
					{#if admin && m.id !== data.user?.id}
						<form method="POST" action="?/setRole" use:enhance>
							<input type="hidden" name="id" value={m.id} />
							<input type="hidden" name="role" value={m.role === 'admin' ? 'member' : 'admin'} />
							<button class="btn btn-quiet text-sm">{m.role === 'admin' ? 'Make user' : 'Make admin'}</button>
						</form>
						<form method="POST" action="?/removeMember" onsubmit={sure(`Remove ${m.name}? Their cook log and ratings are deleted too.`)}>
							<input type="hidden" name="id" value={m.id} />
							<button class="btn btn-icon text-muted" aria-label="Remove {m.name}"><Icon name="close" class="size-4" /></button>
						</form>
					{/if}
				</div>
			{/each}
			{#if admin}
				<details class="group py-1">
					<summary class="flex cursor-pointer list-none items-center gap-3 py-2 font-medium text-accent [&::-webkit-details-marker]:hidden">
						<span class="flex size-10 items-center justify-center rounded-full bg-raised"><Icon name="plus" /></span>
						Add someone
					</summary>
					<form method="POST" action="?/addMember" use:enhance class="space-y-3 py-3">
						<AccountForm />
						<button class="btn btn-primary w-full">Create account</button>
					</form>
				</details>
			{/if}
		</div>
	</section>

	<section>
		<h2 class="eyebrow mb-3 px-1">Appearance</h2>
		<ThemePicker />
	</section>

	{#if data.ai}
		<section id="ai">
			<h2 class="eyebrow mb-3 px-1">AI</h2>
			<AiSettings ai={data.ai} saved={!!(form && 'aiSaved' in form)} />
		</section>
	{/if}

	<section id="telegram">
		<h2 class="eyebrow mb-3 px-1">Telegram</h2>
		<TelegramSettings telegram={data.telegram} {admin} code={form && 'linkCode' in form ? String(form.linkCode) : ''} />
	</section>

	{#if admin}
		<section id="books">
			<h2 class="eyebrow mb-3 px-1">Recipe books</h2>
			<div class="panel divide-y divide-line px-4">
				{#each data.categories as c (c.id)}
					<form method="POST" action="?/removeCategory" class="flex items-center gap-3 py-1" use:enhance={({ cancel }) => { if (!confirm(`Remove the book ${c.name}? Its recipes are kept.`)) cancel(); }}>
						<input type="hidden" name="id" value={c.id} />
						<Icon name="books" class="size-5 text-accent" />
						<span class="min-w-0 flex-1 truncate">{c.name}</span>
						<button class="btn btn-icon text-muted" aria-label="Remove {c.name}"><Icon name="close" class="size-4" /></button>
					</form>
				{/each}
				<form method="POST" action="?/addCategory" use:enhance class="flex items-center gap-3 py-2">
					<Icon name="plus" class="size-5 text-accent" />
					<input class="min-w-0 flex-1 bg-transparent py-2 placeholder:text-muted focus:outline-none" name="name" required placeholder="New recipe book" aria-label="New recipe book" />
					<button class="btn btn-quiet text-sm">Add</button>
				</form>
			</div>
		</section>
	{/if}

	<section>
		<h2 class="eyebrow mb-3 px-1">Password</h2>
		<form method="POST" action="?/password" use:enhance class="panel space-y-4 p-4">
			{#if admin}
				<label class="block text-sm font-medium">Account
					<select class="field mt-1.5 font-normal" name="id">
						{#each data.members as m (m.id)}
							<option value={m.id} selected={m.id === data.user?.id}>{m.name}</option>
						{/each}
					</select>
				</label>
			{/if}
			<label class="block text-sm font-medium">New password
				<input class="field mt-1.5 font-normal" type="password" name="password" required minlength="8" autocomplete="new-password" placeholder="At least 8 characters" />
			</label>
			<button class="btn btn-quiet w-full">Change password</button>
		</form>
	</section>

	{#if admin}
		<a href="/settings/logs" class="panel press flex items-center justify-between p-4 font-medium">
			Logs <Icon name="next" class="size-4 text-muted" />
		</a>
	{/if}

	<form method="POST" action="/logout">
		<button class="btn w-full border border-line text-red-500">Log out</button>
	</form>
</div>
