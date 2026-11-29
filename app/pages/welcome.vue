<script setup lang="ts">
// First page for logged-out users: where pages that need a login send them
// (middleware/auth.ts) and where the header's "Log in" pill leads. Get
// started → /register, or log in. Signed-in users go straight to Discover
definePageMeta({ layout: "focus" });

useHead({
	title: "Welcome",
});

const { user } = useAuth();
if (user.value) {
	await navigateTo("/", { replace: true });
}
</script>

<template>
	<div class="flex min-h-[calc(100dvh-3rem)] flex-col gap-4">
		<!-- Full screen height (minus the layout's py-6), so the buttons sit at the
		     bottom like on the onboarding steps -->
		<!-- Back to where the user came from (Discover without history), top
		     left like on every page -->
		<NavBackButton to="/" class="self-start" />
		<!-- Placeholder illustration: one blob with an activity icon on it -->
		<div
			class="relative mx-auto grid h-80 w-64 place-items-center"
			aria-hidden="true"
		>
			<Icon name="dot:peach-1" class="absolute inset-0 size-full text-peach" />
			<Icon name="activity:hiking" class="relative size-32 text-ink" />
		</div>
		<h1 class="type-title">Meet new people – by doing things.</h1>
		<p class="text-base text-muted">
			Hiking, cycling, game nights: join events in Lucerne or start your own.
		</p>
		<UiActionBar class="mt-auto">
			<UiButton to="/register" variant="primary" class="w-full">
				Get started
			</UiButton>
			<NuxtLink
				to="/login"
				class="flex min-h-12 items-center justify-center text-base font-bold text-ink hover:underline active:underline"
			>
				I already have an account
			</NuxtLink>
		</UiActionBar>
	</div>
</template>
