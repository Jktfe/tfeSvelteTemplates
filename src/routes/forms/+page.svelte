<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import TextField from '$lib/components/forms/TextField.svelte';
	import NumberField from '$lib/components/forms/NumberField.svelte';
	import RangeField from '$lib/components/forms/RangeField.svelte';
	import ColorField from '$lib/components/forms/ColorField.svelte';
	import TextareaField from '$lib/components/forms/TextareaField.svelte';
	import DateField from '$lib/components/forms/DateField.svelte';
	import TimeField from '$lib/components/forms/TimeField.svelte';
	import SelectField from '$lib/components/forms/SelectField.svelte';
	import RadioGroup from '$lib/components/forms/RadioGroup.svelte';
	import CheckboxGroup from '$lib/components/forms/CheckboxGroup.svelte';
	import SwitchField from '$lib/components/forms/SwitchField.svelte';
	import CheckboxField from '$lib/components/forms/CheckboxField.svelte';

	const shell = catalogShellPropsForSlug('/forms')!;

	// ----------------------------------------------------------------------
	// A holiday booking for a cat: all twelve fields, each with a real reason
	// to be here and a real way to go wrong.
	//
	// Every value lives in one $state object. The error messages are *derived*
	// from it, so they can never go out of date. A message only shows once its
	// field is "touched" (left, changed, or the form was submitted), so nobody
	// is shouted at before they have had a go.
	// ----------------------------------------------------------------------

	const today = new Date().toISOString().slice(0, 10);

	const blankForm = () => ({
		name: '',
		age: 4,
		zoomies: 20,
		blanket: '#7c9cf5',
		arrival: '',
		dinner: '18:00',
		room: '',
		bed: '',
		extras: [] as string[],
		sharing: false,
		requests: '',
		confirmed: false
	});

	let form = $state(blankForm());
	let touched = $state<Record<string, boolean>>({});
	let booked = $state(false);

	// '' means "fine". Each rule reads only the values it needs.
	const errors = $derived.by<Record<string, string>>(() => {
		const f = form;
		return {
			name: !f.name.trim() ? 'Every cat has a name' : f.name.trim().length < 2 ? 'At least two letters, please' : '',
			age: f.age < 0 || f.age > 30 ? 'Cats this old are in the record books: 0 to 30' : '',
			zoomies: f.zoomies > 30 ? 'The other guests need sleep: 30 minutes at most' : '',
			blanket: f.blanket === '#000000' ? 'Black shows every hair. Pick something lighter' : '',
			arrival: !f.arrival ? 'When should we expect them?' : f.arrival < today ? 'That day has already gone' : '',
			dinner: f.dinner < '16:00' || f.dinner > '21:00' ? 'The kitchen serves dinner from 16:00 to 21:00' : '',
			room: f.room ? '' : 'Choose a room',
			bed: f.bed ? '' : 'Choose a bed',
			extras: f.extras.length > 3 ? 'Three treats at most, or they will not fit in the basket' : '',
			sharing: f.sharing && f.room && f.room !== 'standard' ? 'Only the standard room can be shared' : '',
			requests: f.requests.length > 140 ? 'Keep it to 140 characters' : '',
			confirmed: f.confirmed ? '' : 'Please confirm before booking'
		};
	});

	const failing = $derived(Object.keys(errors).filter((key) => errors[key]));

	const touch = (key: string) => () => (touched[key] = true);

	function book() {
		// Reveal every message at once, then book only if there are none.
		for (const key of Object.keys(errors)) touched[key] = true;
		if (!failing.length) booked = true;
	}

	/** Fill the form with typical slips, so every field's error can be seen at once. */
	function makeMistakes() {
		form = {
			name: 'M',
			age: 45,
			zoomies: 55,
			blanket: '#000000',
			arrival: '2020-01-01',
			dinner: '23:30',
			room: 'suite',
			bed: '',
			extras: ['brush', 'perch', 'story', 'fish'],
			sharing: true,
			requests: 'A very long request. '.repeat(10),
			confirmed: false
		};
		book();
	}

	function reset() {
		form = blankForm();
		touched = {};
		booked = false;
	}

	const roomOptions = [
		{ value: 'standard', label: 'Standard: a basket by the radiator' },
		{ value: 'suite', label: 'Suite: a sofa and a sunny window' },
		{ value: 'penthouse', label: 'Penthouse: its own garden view' }
	];

	const bedOptions = [
		{ value: 'basket', label: 'Wicker basket' },
		{ value: 'cushion', label: 'Heated cushion' },
		{ value: 'box', label: 'Cardboard box (the cat will choose this anyway)' }
	];

	const extraOptions = [
		{ value: 'brush', label: 'Daily brushing' },
		{ value: 'perch', label: 'Window perch' },
		{ value: 'story', label: 'Bedtime story' },
		{ value: 'fish', label: 'Fresh fish on Fridays' }
	];

	const blanketColours = ['#7c9cf5', '#f59e7c', '#7cf5b0', '#f5e07c', '#c07cf5'];

	const roomName = $derived(roomOptions.find((r) => r.value === form.room)?.label.split(':')[0] ?? '');

	const codeExplanation =
		'The Forms suite is a set of small field components that share a FormField wrapper for label, error, and help-text rendering. Each field owns its own input element so native validation, keyboard handling, and screen-reader semantics come for free; you compose the ones you need rather than configuring one mega component. Here all twelve sit in one booking form: the values live in one object, the error messages are derived from it, and each message shows once its field has been touched.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Forms', 'Validation', 'A11y', 'Composable']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="forms-demo">
			<p class="forms-demo__lede">
				Book a holiday for a cat. Every one of the twelve field types is here, and each can go
				wrong: leave something out, or press <strong>Show me every mistake</strong> to see all the
				error messages at once.
			</p>

			{#if !booked}
				<form class="forms-card" onsubmit={(e) => { e.preventDefault(); book(); }} novalidate>
					<section class="step-section" aria-labelledby="cat-heading">
						<header>
							<h3 id="cat-heading">The cat</h3>
							<p>TextField, NumberField, RangeField and ColorField.</p>
						</header>

						<TextField name="name" label="Cat's name" bind:value={form.name} error={errors.name}
							touched={touched.name} required placeholder="Marmalade" helpText="What they answer to, when they feel like it."
							onblur={touch('name')} />

						<NumberField name="age" label="Age" bind:value={form.age} error={errors.age}
							touched={touched.age} min={0} max={30} step={1} required helpText="Whole years."
							onblur={touch('age')} oninput={touch('age')} />

						<RangeField name="zoomies" label="Evening zoomies, in minutes" bind:value={form.zoomies}
							error={errors.zoomies} touched={touched.zoomies} min={0} max={60} step={5} showValue showMinMax
							helpText="How long they race around after dark." oninput={touch('zoomies')} />

						<ColorField name="blanket" label="Favourite blanket colour" bind:value={form.blanket}
							error={errors.blanket} touched={touched.blanket} presetColors={blanketColours}
							helpText="We will match the bedding." oninput={touch('blanket')} />
					</section>

					<section class="step-section" aria-labelledby="stay-heading">
						<header>
							<h3 id="stay-heading">The stay</h3>
							<p>DateField, TimeField, SelectField, RadioGroup and SwitchField.</p>
						</header>

						<DateField name="arrival" label="Arrival date" bind:value={form.arrival} error={errors.arrival}
							touched={touched.arrival} min={today} required onblur={touch('arrival')} oninput={touch('arrival')} />

						<TimeField name="dinner" label="Dinner time" bind:value={form.dinner} error={errors.dinner}
							touched={touched.dinner} required helpText="Served from 16:00 to 21:00."
							onblur={touch('dinner')} oninput={touch('dinner')} />

						<SelectField name="room" label="Room" bind:value={form.room} options={roomOptions}
							error={errors.room} touched={touched.room} required placeholder="Choose a room"
							onblur={touch('room')} oninput={touch('room')} />

						<RadioGroup name="bed" label="Bed" bind:value={form.bed} options={bedOptions}
							orientation="vertical" error={errors.bed} touched={touched.bed} required oninput={touch('bed')} />

						<SwitchField name="sharing" label="Happy to share a room with another cat?" bind:checked={form.sharing}
							error={errors.sharing} touched={touched.sharing} helpText="Only the standard room is shared."
							oninput={touch('sharing')} />
					</section>

					<section class="step-section" aria-labelledby="extras-heading">
						<header>
							<h3 id="extras-heading">Extras and the small print</h3>
							<p>CheckboxGroup, TextareaField and CheckboxField.</p>
						</header>

						<CheckboxGroup name="extras" label="Treats" bind:values={form.extras} options={extraOptions}
							error={errors.extras} touched={touched.extras} helpText="Choose up to three."
							oninput={touch('extras')} />

						<TextareaField name="requests" label="Anything else we should know?" bind:value={form.requests}
							error={errors.requests} touched={touched.requests} rows={3} maxlength={200} showCharCount
							placeholder="Likes the radio on low. Dislikes Tuesdays." onblur={touch('requests')} />

						<CheckboxField name="confirmed" label="I have told the cat, and they are fine with it"
							bind:checked={form.confirmed} error={errors.confirmed} touched={touched.confirmed} required
							oninput={touch('confirmed')} />
					</section>

					<footer class="step-actions">
						<button type="button" class="btn-ghost" onclick={makeMistakes}>Show me every mistake</button>
						<button type="submit" class="btn-primary">Book the stay</button>
					</footer>
				</form>
			{:else}
				<div class="forms-card success-card" role="status">
					<div class="success-icon" aria-hidden="true">✓</div>
					<h3>{form.name} is booked in</h3>
					<p>
						Arriving <strong>{form.arrival}</strong>, in the <strong>{roomName}</strong> room, with dinner at
						<strong>{form.dinner}</strong>.
					</p>
					<button type="button" class="btn-ghost" onclick={reset}>Book another cat</button>
				</div>
			{/if}

			<aside class="forms-demo__state" aria-label="Live form state">
				<div class="state-row">
					<span class="state-label">Errors</span>
					<code>{failing.length} active{failing.length ? ` (${failing.join(', ')})` : ''}</code>
				</div>
			</aside>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr>
					<th>Prop</th>
					<th>Type</th>
					<th>Default</th>
					<th>Description</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td><code>name</code></td>
					<td><code>string</code></td>
					<td>—</td>
					<td>Required. The form submission key (the control&rsquo;s <code>name</code> attribute). Not used for ids.</td>
				</tr>
				<tr>
					<td><code>id</code></td>
					<td><code>string</code></td>
					<td>per-instance (<code>$props.id()</code>)</td>
					<td>Optional override for the control&rsquo;s id, for when something outside the field needs to target it. Help and error ids derive from it.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td>—</td>
					<td>Visible label rendered above the input.</td>
				</tr>
				<tr>
					<td><code>value</code> / <code>checked</code></td>
					<td><code>string | number | boolean</code></td>
					<td><code>''</code></td>
					<td>Bindable two-way value. Use <code>checked</code> for boolean fields.</td>
				</tr>
				<tr>
					<td><code>required</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Adds the asterisk and the native required attribute.</td>
				</tr>
				<tr>
					<td><code>error</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Error message shown when the field is touched.</td>
				</tr>
				<tr>
					<td><code>touched</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Has the user interacted with the field — gates error display.</td>
				</tr>
				<tr>
					<td><code>helpText</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Subtle helper text below the input.</td>
				</tr>
				<tr>
					<td><code>oninput</code></td>
					<td><code>(value) =&gt; void</code></td>
					<td>—</td>
					<td>Called on every change with the latest value.</td>
				</tr>
				<tr>
					<td><code>onblur</code></td>
					<td><code>() =&gt; void</code></td>
					<td>—</td>
					<td>Called when focus leaves the input.</td>
				</tr>
				<tr>
					<td><code>options</code> (Select / Radio)</td>
					<td><code>{'{ value, label }[]'}</code></td>
					<td>—</td>
					<td>List of choices for selection-type fields.</td>
				</tr>
				<tr>
					<td><code>min</code> / <code>max</code> / <code>step</code></td>
					<td><code>number</code></td>
					<td>—</td>
					<td>Number and Range fields use the native HTML constraints.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.forms-demo {
		display: grid;
		gap: 1.5rem;
	}

	.forms-demo__lede {
		margin: 0;
		color: var(--fg-2);
		font-size: 0.92rem;
		line-height: 1.55;
	}

	.forms-card {
		display: grid;
		gap: 1.25rem;
		padding: 1.5rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 0.75rem;
	}

	.step-section {
		display: grid;
		gap: 1.1rem;
	}

	.step-section header h3 {
		margin: 0;
		font-size: 1.05rem;
		color: var(--fg-1);
	}

	.step-section header p {
		margin: 0.25rem 0 0;
		color: var(--fg-2);
		font-size: 0.88rem;
	}

	.step-actions {
		display: flex;
		justify-content: space-between;
		gap: 0.75rem;
		padding-top: 0.5rem;
		border-top: 1px solid var(--border);
	}

	.btn-ghost,
	.btn-primary {
		padding: 0.55rem 1.1rem;
		font-size: 0.92rem;
		font-weight: 500;
		border-radius: 0.5rem;
		cursor: pointer;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--fg-1);
	}

	.btn-primary {
		border: none;
		background: var(--accent);
		color: var(--accent-on);
	}

	.btn-ghost:disabled,
	.btn-primary:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.btn-ghost:not(:disabled):hover,
	.btn-primary:not(:disabled):hover {
		filter: brightness(0.96);
	}

	.success-card {
		text-align: center;
		gap: 0.6rem;
	}

	.success-card h3 {
		margin: 0;
		color: var(--fg-1);
	}

	.success-card p {
		margin: 0;
		color: var(--fg-2);
	}

	.success-icon {
		width: 3rem;
		height: 3rem;
		margin: 0 auto;
		display: grid;
		place-items: center;
		font-size: 1.6rem;
		color: #fff;
		background: #22c55e;
		border-radius: 50%;
	}

	.success-card .btn-ghost {
		justify-self: center;
		margin-top: 0.5rem;
	}

	.forms-demo__state {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.5rem;
		padding: 0.7rem 1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		font-size: 0.82rem;
		color: var(--fg-2);
	}

	.state-row {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}

	.state-label {
		text-transform: uppercase;
		letter-spacing: 0.05em;
		font-size: 0.7rem;
	}

	.state-row code {
		background: var(--surface-2, var(--surface));
		padding: 0.1rem 0.45rem;
		border-radius: 0.25rem;
		color: var(--fg-1);
	}
</style>
