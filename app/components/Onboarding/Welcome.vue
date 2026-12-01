<script setup lang="ts">
// Onboarding, logged out: the welcome screen. Get started → the register
// step, or sign in
</script>

<template>
	<div class="flex flex-1 flex-col gap-4">
		<!-- Closes the welcome screen: back to where the user came from
		     (Discover without history), top left like on every page -->
		<NavBackButton to="/" close class="self-start" />
		<!-- Placeholder illustration: one blob with an activity icon on it -->
		<div
			class="relative mx-auto grid h-80 w-64 place-items-center"
			aria-hidden="true"
		>
			<Icon name="dot:peach-1" class="absolute inset-0 size-full text-peach" />
			<Icon name="activity:hiking" class="relative size-32 text-ink" />
		</div>
		<h1 class="type-title">Meet new people by doing things.</h1>
		<p class="text-base text-muted">
			Hiking, cycling, game nights: join activities or start your own.
		</p>
		<UiActionBar sticky class="mt-auto">
			<NuxtLink
				to="/login"
				class="flex min-h-12 items-center justify-center text-base font-bold text-ink hover:underline active:underline"
			>
				I already have an account
			</NuxtLink>
			<UiButton to="/onboarding?step=register" variant="primary" class="w-full">
				Get started
			</UiButton>
		</UiActionBar>
	</div>
</template>
