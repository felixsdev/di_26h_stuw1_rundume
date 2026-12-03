<script setup lang="ts">
useHead({
	title: "Sign in",
});

const { signIn, takeReturn } = useAuth();
const email = ref("");
const password = ref("");
const { run, pending, error } = useAction();

const login = () =>
	run(async () => {
		await signIn(email.value, password.value);
		// Back to the page that needed the login (e.g. a shared link), else
		// home. New users go on to /onboarding (onboarding.global.ts)
		await navigateTo(takeReturn());
	});
</script>
<template>
	<div class="space-y-4">
		<NavHeader close="/" title="Sign in" :profile="false" />

		<form class="space-y-4" @submit.prevent="login">
			<UiFieldGroup>
				<UiInput
					v-model="email"
					label="Email"
					type="email"
					autocomplete="email"
					required
				/>
				<UiInput
					v-model="password"
					label="Password"
					type="password"
					autocomplete="current-password"
					required
				/>
			</UiFieldGroup>
			<UiActionBar>
				<UiAlert v-if="error" type="error">
					{{ error }}
				</UiAlert>
				<UiButton
					variant="primary"
					class="w-full"
					type="submit"
					:disabled="pending"
				>
					{{ pending ? "Signing in..." : "Sign in" }}
				</UiButton>
			</UiActionBar>
		</form>
		<p class="text-base text-muted">
			No account yet?
			<NuxtLink
				to="/onboarding?step=register"
				class="font-bold text-ink underline"
			>
				Create account
			</NuxtLink>
		</p>
		<p class="text-base text-muted">
			<NuxtLink to="/password/reset" class="font-bold text-ink underline">
				Forgot password?
			</NuxtLink>
		</p>
	</div>
</template>
