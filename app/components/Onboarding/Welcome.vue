<script setup lang="ts">
// Onboarding, logged out: the welcome screen. Get started → the register
// step, or sign in
</script>

<template>
	<div class="flex flex-1 flex-col gap-4">
		<!-- Closes the welcome screen: back to where the user came from
		     (Discover without history), top left like on every page -->
		<NavBackButton to="/" close class="self-start" />
		<!-- Chummli spinning through his poses. The box keeps its size while the
		     client-only canvas loads, so the text below doesn't jump -->
		<div class="mx-auto aspect-square w-full max-w-96">
			<Chummli />
		</div>
		<h1 class="mx-auto mt-4 max-w-80 text-center type-title text-[2.5rem]/12">
			{{ $t("onboarding.welcome.title") }}
		</h1>
		<UiActionBar sticky class="mt-auto">
			<NuxtLink
				to="/login"
				class="flex min-h-12 items-center justify-center text-base font-bold text-ink underline"
			>
				{{ $t("onboarding.welcome.haveAccount") }}
			</NuxtLink>
			<UiButton to="/onboarding?step=register" variant="primary" class="w-full">
				{{ $t("onboarding.welcome.start") }}
			</UiButton>
		</UiActionBar>
	</div>
</template>
