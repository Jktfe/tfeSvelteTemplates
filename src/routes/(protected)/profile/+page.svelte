<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { authClient } from '$lib/auth-client';
	import Avatar from '$lib/components/Avatar.svelte';
	import BadgePill from '$lib/components/BadgePill.svelte';
	import AlertBanner from '$lib/components/AlertBanner.svelte';
	import Spinner from '$lib/components/Spinner.svelte';
	import KbdShortcut from '$lib/components/KbdShortcut.svelte';
	import Drawer from '$lib/components/Drawer.svelte';

	let { data } = $props();

	const user = $derived(data.authUser);
	const displayName = $derived(user?.name || user?.email || 'User');
	const isDemoUser = $derived(data.isDemoUser ?? false);

	// Editable profile fields. We seed from the server-loaded user; consumer code
	// in a real app would call authClient.updateUser to persist these.
	let editingProfile = $state(false);
	let nameInput = $state('');
	let emailInput = $state('');
	let saving = $state(false);
	let saveMessage = $state<{ tone: 'info' | 'success' | 'warning' | 'error'; text: string } | null>(
		null
	);

	// Sync editable state to user when the load function refreshes.
	$effect(() => {
		nameInput = user?.name ?? '';
		emailInput = user?.email ?? '';
	});

	function startEdit() {
		nameInput = user?.name ?? '';
		emailInput = user?.email ?? '';
		editingProfile = true;
		saveMessage = null;
	}

	function cancelEdit() {
		editingProfile = false;
		saveMessage = null;
	}

	async function saveProfile() {
		saving = true;
		saveMessage = null;
		try {
			if (isDemoUser) {
				// Faked failure mirrors what requireAuthAPI would return for a real write.
				await new Promise((resolve) => setTimeout(resolve, 400));
				saveMessage = {
					tone: 'warning',
					text: 'Demo account is read-only — changes were not saved (a real call would 403).'
				};
				return;
			}
			// In a real wired implementation:
			//   await authClient.updateUser({ name: nameInput });
			// Email changes would go through a verification flow.
			await new Promise((resolve) => setTimeout(resolve, 400));
			saveMessage = { tone: 'success', text: 'Profile saved.' };
			editingProfile = false;
		} catch {
			saveMessage = { tone: 'error', text: 'Could not save changes. Please try again.' };
		} finally {
			saving = false;
		}
	}

	let signingOut = $state(false);

	async function signOut() {
		signingOut = true;
		try {
			await authClient.signOut();
			await invalidateAll();
			await goto('/auth/sign-in');
		} finally {
			signingOut = false;
		}
	}

	let resetSending = $state(false);
	let resetMessage = $state<string | null>(null);

	async function sendPasswordReset() {
		resetSending = true;
		resetMessage = null;
		try {
			// Faked — when a real email service is wired this becomes:
			//   await authClient.requestPasswordReset({ email: user?.email })
			await new Promise((resolve) => setTimeout(resolve, 500));
			resetMessage = isDemoUser
				? 'Demo mode — no email actually sent.'
				: `Reset link sent to ${user?.email ?? 'your inbox'}.`;
		} finally {
			resetSending = false;
		}
	}

	// Imaginary device sessions — what `authClient.listSessions()` would return.
	type DeviceSession = {
		id: string;
		device: string;
		os: string;
		browser: string;
		location: string;
		lastActive: string;
		current?: boolean;
	};

	let sessions = $state<DeviceSession[]>([
		{
			id: 'sess_current',
			device: 'MacBook Pro',
			os: 'macOS 14.4',
			browser: 'Chrome 124',
			location: 'London, UK',
			lastActive: 'Active now',
			current: true
		},
		{
			id: 'sess_iphone',
			device: 'iPhone 15',
			os: 'iOS 17.4',
			browser: 'Safari',
			location: 'London, UK',
			lastActive: '2 hours ago'
		},
		{
			id: 'sess_windows',
			device: 'ThinkPad X1',
			os: 'Windows 11',
			browser: 'Firefox 125',
			location: 'Manchester, UK',
			lastActive: 'Yesterday, 18:22'
		}
	]);

	let revokingId = $state<string | null>(null);

	async function revokeSession(id: string) {
		revokingId = id;
		try {
			// Faked. In production: authClient.revokeSession({ token: id })
			await new Promise((resolve) => setTimeout(resolve, 350));
			sessions = sessions.filter((s) => s.id !== id);
		} finally {
			revokingId = null;
		}
	}

	let signingOutEverywhere = $state(false);

	async function signOutEverywhere() {
		signingOutEverywhere = true;
		try {
			// Faked. In production: authClient.revokeOtherSessions()
			await new Promise((resolve) => setTimeout(resolve, 500));
			sessions = sessions.filter((s) => s.current);
		} finally {
			signingOutEverywhere = false;
		}
	}

	// Danger-zone confirmation drawer — never actually deletes the account.
	let confirmDrawerOpen = $state(false);
	let confirmText = $state('');
	let deleteRequested = $state(false);

	function openDeleteConfirm() {
		confirmText = '';
		deleteRequested = false;
		confirmDrawerOpen = true;
	}

	function pretendDelete() {
		// Don't actually delete in the demo — just acknowledge the request.
		deleteRequested = true;
	}

	const expectedConfirm = 'DELETE';
</script>

<svelte:head>
	<title>Profile | TFE Svelte Templates</title>
	<meta name="description" content="Manage your account settings and profile" />
</svelte:head>

<div class="page-container">
	<header class="page-header">
		<div class="header-top">
			<div>
				<h1 class="page-title">Your profile</h1>
				<p class="page-description">
					Account details, sessions, and security actions for the active Better Auth session.
				</p>
			</div>
			<div class="badge-row">
				<BadgePill label="Protected" tone="danger" variant="soft" dot />
				{#if isDemoUser}
					<BadgePill label="Read-only demo" tone="info" variant="soft" />
				{/if}
			</div>
		</div>
	</header>

	{#if isDemoUser}
		<section class="profile-section">
			<AlertBanner
				variant="info"
				title="Demo account — writes will fail"
				message="The public demo user is read-only. Save / reset / revoke actions on this page simulate the request and show a 403-style warning where a real call would be rejected by requireAuthAPI."
			/>
		</section>
	{/if}

	<!-- Top card: avatar + editable name/email + save action. -->
	<section class="profile-section">
		<article class="card identity-card">
			<div class="identity-row">
				<Avatar name={displayName} size="lg" />
				<div class="identity-info">
					{#if editingProfile}
						<form
							class="edit-form"
							onsubmit={(e) => {
								e.preventDefault();
								saveProfile();
							}}
						>
							<label class="field">
								<span class="field-label">Name</span>
								<input
									type="text"
									bind:value={nameInput}
									required
									minlength="1"
									autocomplete="name"
								/>
							</label>
							<label class="field">
								<span class="field-label">Email</span>
								<input
									type="email"
									bind:value={emailInput}
									required
									autocomplete="email"
									disabled
								/>
								<span class="field-hint">
									Email changes go through a verification flow — not editable inline.
								</span>
							</label>
							<div class="edit-actions">
								<button type="submit" class="btn btn-primary" disabled={saving}>
									{#if saving}<Spinner label="" />{/if}
									{saving ? 'Saving…' : 'Save changes'}
								</button>
								<button type="button" class="btn" onclick={cancelEdit} disabled={saving}>
									Cancel
								</button>
							</div>
						</form>
					{:else}
						<h2 class="identity-name">{displayName}</h2>
						{#if user?.email}
							<p class="identity-email">{user.email}</p>
						{/if}
						<button type="button" class="btn btn-link" onclick={startEdit}>
							Edit name
						</button>
					{/if}
				</div>
			</div>

			{#if saveMessage}
				<div class="save-message">
					<AlertBanner variant={saveMessage.tone} message={saveMessage.text} />
				</div>
			{/if}
		</article>
	</section>

	<!-- Account info — read-only audit fields. -->
	<section class="profile-section">
		<article class="card">
			<header class="card-header">
				<h2 class="card-title">Account information</h2>
			</header>
			<dl class="info-grid">
				<div class="info-row">
					<dt>User ID</dt>
					<dd class="mono">{user?.id ?? '—'}</dd>
				</div>
				<div class="info-row">
					<dt>Created</dt>
					<dd>April 2024</dd>
				</div>
				<div class="info-row">
					<dt>Last sign-in</dt>
					<dd>Today at 09:42</dd>
				</div>
				<div class="info-row">
					<dt>Auth provider</dt>
					<dd>Email + password (Better Auth)</dd>
				</div>
			</dl>
		</article>
	</section>

	<!-- Password reset — calls authClient.requestPasswordReset in production. -->
	<section class="profile-section">
		<article class="card">
			<header class="card-header">
				<h2 class="card-title">Password</h2>
			</header>
			<p class="card-body">
				We don't show or accept your current password here — for security, password changes go
				through an email link.
			</p>
			<div class="card-actions">
				<button
					type="button"
					class="btn btn-primary"
					onclick={sendPasswordReset}
					disabled={resetSending}
				>
					{#if resetSending}<Spinner label="" />{/if}
					{resetSending ? 'Sending…' : 'Send password reset email'}
				</button>
				{#if resetMessage}
					<span class="reset-message">{resetMessage}</span>
				{/if}
			</div>
		</article>
	</section>

	<!-- Sessions — list of devices currently signed in. -->
	<section class="profile-section">
		<article class="card">
			<header class="card-header">
				<h2 class="card-title">Active sessions</h2>
				<BadgePill
					label={`${sessions.length} device${sessions.length === 1 ? '' : 's'}`}
					tone="neutral"
					variant="outline"
					size="sm"
				/>
			</header>
			<p class="card-body">
				Devices that currently have a valid session. Sign out of one or all at once.
			</p>
			<ul class="session-list">
				{#each sessions as session (session.id)}
					<li class="session-item">
						<div class="session-icon" aria-hidden="true">
							{#if session.os.startsWith('iOS')}
								<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 5h16v38H16ZM21 37h6" /></svg>
							{:else}
								<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 11h26v21H11ZM5 37h38l-3-5H8Z" /></svg>
							{/if}
						</div>
						<div class="session-body">
							<div class="session-line">
								<strong>{session.device}</strong>
								{#if session.current}
									<BadgePill
										label="This device"
										tone="success"
										variant="soft"
										size="sm"
										dot
									/>
								{/if}
							</div>
							<p class="session-meta">
								{session.browser} · {session.os} · {session.location}
							</p>
							<span class="session-time">{session.lastActive}</span>
						</div>
						<div class="session-actions">
							{#if !session.current}
								<button
									type="button"
									class="btn btn-sm"
									onclick={() => revokeSession(session.id)}
									disabled={revokingId === session.id}
								>
									{#if revokingId === session.id}<Spinner label="" />{/if}
									{revokingId === session.id ? 'Signing out…' : 'Sign out'}
								</button>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
			<div class="card-actions card-actions-end">
				<button
					type="button"
					class="btn"
					onclick={signOutEverywhere}
					disabled={signingOutEverywhere || sessions.length <= 1}
				>
					{#if signingOutEverywhere}<Spinner label="" />{/if}
					{signingOutEverywhere ? 'Signing out…' : 'Sign out everywhere else'}
				</button>
				<button type="button" class="btn btn-primary" onclick={signOut} disabled={signingOut}>
					{#if signingOut}<Spinner label="" />{/if}
					{signingOut ? 'Signing out…' : 'Sign out this device'}
				</button>
			</div>
		</article>
	</section>

	<!-- Danger zone — destructive actions kept visually distinct. -->
	<section class="profile-section">
		<article class="card danger-card">
			<header class="card-header">
				<h2 class="card-title danger-title">Danger zone</h2>
				<BadgePill label="Irreversible" tone="danger" variant="soft" size="sm" />
			</header>
			<div class="danger-row">
				<div>
					<h3 class="danger-action-title">Delete account</h3>
					<p class="danger-action-body">
						Permanently delete your account and all associated data. This cannot be undone.
					</p>
				</div>
				<button type="button" class="btn btn-danger" onclick={openDeleteConfirm}>
					Delete account…
				</button>
			</div>
		</article>
	</section>

	<!-- Quick links to other authed pages. -->
	<section class="profile-section">
		<div class="nav-links">
			<a href="/dashboard" class="nav-link">
				<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 8v32h32M15 40V28M23 40V18M31 40V23" /></svg>
				<span>Dashboard</span>
			</a>
			<a href="/auth" class="nav-link">
				<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 22h24v19H12ZM17 22v-7a7 7 0 0 1 14 0v7M24 29v6" /></svg>
				<span>Auth overview</span>
			</a>
			<a href="/" class="nav-link">
				<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 23 24 8l17 15M12 20v21h24V20M20 41V29h8v12" /></svg>
				<span>Home</span>
			</a>
			<div class="nav-shortcut">
				<span>Search</span>
				<KbdShortcut keys="Cmd K" />
			</div>
		</div>
	</section>

	<!-- Confirmation drawer for delete. The "DELETE" gate is intentional friction. -->
	<Drawer bind:open={confirmDrawerOpen} position="right" size={420} ariaLabel="Confirm account deletion">
		<div class="drawer-inner">
			<h2 class="drawer-title">Delete your account?</h2>
			<p class="drawer-body">
				This is a demo — no account will actually be deleted. In a real app this would call
				<code>authClient.deleteUser()</code> after the verification step below.
			</p>

			<AlertBanner
				variant="warning"
				title="Type DELETE to confirm"
				message="We require an explicit phrase so this can't be triggered by accident."
			/>

			<label class="field drawer-field">
				<span class="field-label">Confirmation</span>
				<input
					type="text"
					bind:value={confirmText}
					placeholder="Type DELETE"
					autocomplete="off"
				/>
			</label>

			{#if deleteRequested}
				<AlertBanner
					variant="success"
					title="Demo only"
					message="In production this would have permanently deleted your account."
				/>
			{/if}

			<div class="drawer-actions">
				<button type="button" class="btn" onclick={() => (confirmDrawerOpen = false)}>
					Cancel
				</button>
				<button
					type="button"
					class="btn btn-danger"
					onclick={pretendDelete}
					disabled={confirmText !== expectedConfirm || deleteRequested}
				>
					{deleteRequested ? 'Request acknowledged' : 'Delete account'}
				</button>
			</div>
		</div>
	</Drawer>
</div>

<style>
	.page-container {
		color-scheme: light dark;
		max-width: 1000px;
		margin: 0 auto;
		padding: 2rem;
	}
	:global([data-theme='light']) .page-container { color-scheme: light; }
	:global([data-theme='dark']) .page-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .page-container { color-scheme: light; }


	.page-header {
		margin-bottom: 2rem;
	}

	.header-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.page-title {
		font-size: 2rem;
		font-weight: 700;
		margin: 0 0 0.5rem;
		color: light-dark(#111827, #f8fafc);
	}

	.page-description {
		font-size: 1rem;
		color: light-dark(#4b5563, #cbd5e1);
		margin: 0;
	}

	.badge-row {
		display: inline-flex;
		gap: 0.5rem;
		flex-wrap: wrap;
		flex-shrink: 0;
		padding-top: 0.25rem;
	}

	.profile-section {
		margin-bottom: 1.5rem;
	}

	.card {
		background: light-dark(#ffffff, #111827);
		border: 1px solid light-dark(#e5e7eb, #334155);
		border-radius: 0.75rem;
		padding: 1.5rem;
		box-shadow: 0 1px 3px light-dark(rgba(15, 23, 42, 0.08), rgba(255, 255, 255, 0.05));
	}

	.card-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.card-title {
		margin: 0;
		font-size: 1.0625rem;
		font-weight: 700;
		color: light-dark(#111827, #f8fafc);
	}

	.card-body {
		margin: 0 0 1rem;
		color: light-dark(#4b5563, #cbd5e1);
		font-size: 0.9375rem;
	}

	.card-actions {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
		align-items: center;
	}

	.card-actions-end {
		justify-content: flex-end;
		margin-top: 1rem;
	}

	/* Identity card */
	.identity-card {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.identity-row {
		display: flex;
		gap: 1.25rem;
		align-items: center;
	}

	.identity-info {
		flex: 1;
		min-width: 0;
	}

	.identity-name {
		margin: 0 0 0.25rem;
		font-size: 1.25rem;
		color: light-dark(#111827, #f8fafc);
	}

	.identity-email {
		margin: 0 0 0.5rem;
		color: light-dark(#4b5563, #cbd5e1);
	}

	.btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0.875rem;
		border: 1px solid light-dark(#d1d5db, #334155);
		border-radius: 0.5rem;
		background: light-dark(#ffffff, #0f172a);
		color: light-dark(#111827, #e2e8f0);
		font: inherit;
		font-weight: 600;
		font-size: 0.875rem;
		cursor: pointer;
		transition: background 0.15s ease, border-color 0.15s ease;
	}

	.btn:hover:not(:disabled) {
		background: light-dark(#f8fafc, #1e293b);
		border-color: light-dark(#cbd5e1, #475569);
	}

	.btn:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.btn-sm {
		padding: 0.375rem 0.625rem;
		font-size: 0.8125rem;
	}

	.btn-primary {
		background: light-dark(#111827, #f8fafc);
		border-color: light-dark(#111827, #f8fafc);
		color: light-dark(#ffffff, #0f172a);
	}

	.btn-primary:hover:not(:disabled) {
		background: light-dark(#1f2937, #e2e8f0);
		border-color: light-dark(#1f2937, #e2e8f0);
	}

	.btn-danger {
		background: light-dark(#fee2e2, #450a0a);
		border-color: light-dark(#fecaca, #7f1d1d);
		color: light-dark(#991b1b, #fecaca);
	}

	.btn-danger:hover:not(:disabled) {
		background: light-dark(#fecaca, #7f1d1d);
		border-color: light-dark(#fca5a5, #b91c1c);
	}

	.btn-link {
		background: transparent;
		border-color: transparent;
		color: light-dark(#2563eb, #60a5fa);
		padding: 0.25rem 0;
	}

	.btn-link:hover:not(:disabled) {
		background: transparent;
		text-decoration: underline;
	}

	/* Edit form */
	.edit-form {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.field-label {
		font-size: 0.8125rem;
		font-weight: 600;
		color: light-dark(#374151, #cbd5e1);
	}

	.field-hint {
		font-size: 0.75rem;
		color: light-dark(#6b7280, #cbd5e1);
	}

	.field input {
		padding: 0.5rem 0.75rem;
		border: 1px solid light-dark(#d1d5db, #334155);
		border-radius: 0.5rem;
		font: inherit;
		font-size: 0.9375rem;
		background: light-dark(#ffffff, #0f172a);
		color: light-dark(#111827, #e2e8f0);
	}

	.field input:focus {
		outline: 2px solid #3b82f6;
		outline-offset: 1px;
	}

	.field input:disabled {
		background: light-dark(#f8fafc, #111827);
		color: light-dark(#6b7280, #94a3b8);
	}

	.edit-actions {
		display: flex;
		gap: 0.5rem;
	}

	.save-message {
		margin-top: 0.5rem;
	}

	/* Account info grid */
	.info-grid {
		display: grid;
		grid-template-columns: 1fr;
		margin: 0;
		gap: 0.5rem;
	}

	.info-row {
		display: grid;
		grid-template-columns: 180px 1fr;
		align-items: baseline;
		gap: 1rem;
		padding: 0.5rem 0;
		border-top: 1px solid light-dark(#f1f5f9, #1e293b);
	}

	.info-row:first-child {
		border-top: 0;
	}

	.info-row dt {
		font-size: 0.8125rem;
		font-weight: 600;
		color: light-dark(#6b7280, #cbd5e1);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.info-row dd {
		margin: 0;
		color: light-dark(#111827, #f8fafc);
		font-size: 0.9375rem;
		word-break: break-all;
	}

	.mono {
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
		font-size: 0.8125rem;
	}

	/* Password reset feedback */
	.reset-message {
		font-size: 0.875rem;
		color: light-dark(#15803d, #4ade80);
	}

	/* Sessions */
	.session-list {
		list-style: none;
		margin: 0 0 0.5rem;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.session-item {
		display: flex;
		gap: 0.875rem;
		padding: 0.875rem;
		border: 1px solid light-dark(#e5e7eb, #334155);
		border-radius: 0.625rem;
		background: light-dark(#f8fafc, #0f172a);
		align-items: center;
	}

	.session-icon {
		display: flex;
		justify-content: center;
		width: 2.5rem;
		flex-shrink: 0;
	}

	/* The drawings: fine lines in one gold. */
	.session-icon svg {
		width: 2rem;
		height: 2rem;
		flex-shrink: 0;
		fill: none;
		stroke: light-dark(#8a6a1c, #d9b45b);
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* The drawings: fine lines in one gold. */
	.nav-link svg {
		width: 1.25rem;
		height: 1.25rem;
		flex-shrink: 0;
		fill: none;
		stroke: light-dark(#8a6a1c, #d9b45b);
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.session-body {
		flex: 1;
		min-width: 0;
	}

	.session-line {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.session-line strong {
		color: light-dark(#111827, #f8fafc);
	}

	.session-meta {
		margin: 0.125rem 0 0;
		font-size: 0.8125rem;
		color: light-dark(#4b5563, #cbd5e1);
	}

	.session-time {
		display: block;
		margin-top: 0.125rem;
		font-size: 0.75rem;
		color: light-dark(#64748b, #94a3b8);
	}

	.session-actions {
		flex-shrink: 0;
	}

	/* Danger zone */
	.danger-card {
		border-color: light-dark(#fecaca, #7f1d1d);
		background: linear-gradient(180deg, light-dark(#fff7f7, #1f0f10) 0%, light-dark(#ffffff, #111827) 60%);
	}

	.danger-title {
		color: light-dark(#991b1b, #fca5a5);
	}

	.danger-row {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		align-items: center;
		flex-wrap: wrap;
	}

	.danger-action-title {
		margin: 0 0 0.25rem;
		font-size: 0.9375rem;
		color: light-dark(#111827, #f8fafc);
	}

	.danger-action-body {
		margin: 0;
		font-size: 0.875rem;
		color: light-dark(#4b5563, #cbd5e1);
		max-width: 38rem;
	}

	/* Nav links */
	.nav-links {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
		align-items: center;
	}

	.nav-link {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.625rem 0.875rem;
		background: light-dark(#ffffff, #111827);
		border: 1px solid light-dark(#e5e7eb, #334155);
		border-radius: 0.5rem;
		color: light-dark(#111827, #f8fafc);
		text-decoration: none;
		font-weight: 600;
		font-size: 0.875rem;
	}

	.nav-link:hover {
		border-color: light-dark(#cbd5e1, #64748b);
	}

	.nav-shortcut {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		margin-left: auto;
		font-size: 0.8125rem;
		color: light-dark(#6b7280, #94a3b8);
	}

	/* Drawer content */
	.drawer-inner {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding: 1.5rem;
	}

	.drawer-title {
		margin: 0;
		font-size: 1.25rem;
		color: light-dark(#111827, #f8fafc);
	}

	.drawer-body {
		margin: 0;
		color: light-dark(#4b5563, #cbd5e1);
		font-size: 0.9375rem;
	}

	.drawer-field input {
		padding: 0.625rem 0.75rem;
	}

	.drawer-actions {
		display: flex;
		gap: 0.5rem;
		justify-content: flex-end;
		margin-top: auto;
		padding-top: 0.5rem;
	}

	.drawer-inner code {
		color: light-dark(#111827, #bfdbfe);
		padding: 0.125rem 0.375rem;
		border-radius: 0.25rem;
		background: light-dark(#f3f4f6, #1e293b);
		font-size: 0.875em;
	}

	@media (max-width: 640px) {
		.page-container {
			padding: 1rem;
		}

		.identity-row {
			flex-direction: column;
			align-items: flex-start;
		}

		.info-row {
			grid-template-columns: 1fr;
			gap: 0.125rem;
		}

		.danger-row {
			align-items: flex-start;
		}

		.session-item {
			flex-wrap: wrap;
		}

		.nav-shortcut {
			margin-left: 0;
		}
	}

</style>
