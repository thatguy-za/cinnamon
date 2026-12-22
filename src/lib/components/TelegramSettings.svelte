<script lang="ts">
	import { enhance } from '$app/forms';

	type Telegram = { username: string; problem: string; hasToken: boolean; linked: boolean };
	let { telegram, admin, code }: { telegram: Telegram; admin: boolean; code: string } = $props();
</script>

<div class="panel space-y-4 p-4">
	<div class="flex items-baseline justify-between text-sm">
		<span class="font-medium">Recipe bot</span>
		<span class="text-xs {telegram.username && !telegram.problem ? 'text-accent' : 'text-muted'}">
			{telegram.problem || (telegram.username ? `@${telegram.username}` : 'Not set up')}
		</span>
	</div>

	{#if telegram.linked}
		<p class="text-sm text-muted">Your Telegram is connected. Send the bot a Short or reel link.</p>
		<form method="POST" action="?/telegramUnlink" use:enhance>
			<button class="btn btn-quiet w-full">Disconnect my Telegram</button>
		</form>
	{:else if telegram.username && code}
		<a class="btn btn-primary w-full" href="https://t.me/{telegram.username}?start={code}" target="_blank" rel="noopener noreferrer">Open Telegram</a>
		<p class="text-sm text-muted">Or send this to @{telegram.username} within 15 minutes:</p>
		<p class="rounded-2xl bg-raised p-3 text-center font-mono text-sm select-all">/start {code}</p>
		<a href="/settings#telegram" data-sveltekit-reload class="btn w-full text-sm text-muted">I've sent it</a>
	{:else if telegram.username}
		<form method="POST" action="?/telegramLink" use:enhance={() => ({ update }) => update({ reset: false })}>
			<button class="btn btn-primary w-full">Connect my Telegram</button>
		</form>
	{:else if !admin}
		<p class="text-sm text-muted">Ask your household admin to set up the bot.</p>
	{/if}

	{#if admin}
		<form method="POST" action="?/telegramToken" use:enhance class="space-y-3 border-t border-line pt-4">
			<label class="block text-sm font-medium">Bot token
				<input class="field mt-1.5 font-normal" type="password" name="token" autocomplete="off" placeholder={telegram.hasToken ? 'Saved. Paste to replace it' : 'From @BotFather'} />
			</label>
			<button class="btn btn-quiet w-full">Save token</button>
			{#if telegram.hasToken}
				<button class="btn w-full text-sm text-muted" name="remove" value="1" onclick={(e) => confirm('Remove the Telegram bot?') || e.preventDefault()}>Remove bot</button>
			{/if}
		</form>
	{/if}
</div>
