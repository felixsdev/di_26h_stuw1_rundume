<script setup lang="ts">
// Step 1 of the signup (NavSteps): email and password. Supabase then sends a
// confirmation link; its landing page continues with /onboarding (steps 2–4)
definePageMeta({ layout: "focus" });

useHead({
	title: "Register",
});

const { signUp } = useAuth();
const email = ref("");
const password = ref("");
const errorMessage = ref("");
const emailSent = ref(false);
const loading = ref(false);

const register = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		// Without a session yet, Supabase sent a confirmation email first
		if (await signUp(email.value, password.value)) {
			emailSent.value = true;
			return;
		}
		// New users go on to /onboarding (onboarding.global.ts)
		await navigateTo("/");
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<div class="flex min-h-[calc(100dvh-3rem)] flex-col gap-4">
		<!-- Full screen height (minus the layout's py-6), so the button sits at the
		     bottom -->
		<NavSteps :step="1" :total="ONBOARDING_STEPS" back="/welcome" />

		<!-- After signing up: the link in the email continues the signup -->
		<template v-if="emailSent">
			<span
				class="relative mx-auto mt-8 size-24 motion-safe:animate-pop-in"
				aria-hidden="true"
			>
				<Icon
					name="dot:sky-blue"
					class="absolute inset-0 size-full text-sky-blue"
				/>
				<Icon name="nav:mail" class="relative m-6 size-12" />
			</span>
			<h1 class="text-center type-title">Check your email</h1>
			<p class="text-center text-base text-muted">
				We sent a link to <strong class="text-ink">{{ email }}</strong>. Open it
				to continue.
			</p>
		</template>

		<form v-else class="flex flex-1 flex-col gap-4" @submit.prevent="register">
			<h1 class="type-title">What's your email?</h1>
			<p class="text-base text-muted">
				We'll send you a link to confirm it's really you.
			</p>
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
					autocomplete="new-password"
					required
				/>
			</UiFieldGroup>
			<AuthPasswordRules :password="password" />
			<p class="text-base text-muted">
				Already have an account?
				<NuxtLink to="/login" class="font-bold text-ink underline">
					Sign in
				</NuxtLink>
			</p>
			<UiActionBar class="mt-auto">
				<p class="text-center text-sm text-muted">
					No spam, only your link and news about your events.
				</p>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					:disabled="loading || !isStrongPassword(password)"
					type="submit"
				>
					{{ loading ? "Creating..." : "Continue" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
