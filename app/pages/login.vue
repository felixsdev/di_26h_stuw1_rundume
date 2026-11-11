<script setup lang="ts">
const supabase = useSupabaseClient();
// The protected page that sent the user here (saved by the module's redirect)
const redirectInfo = useSupabaseCookieRedirect();
const email = ref("");
const password = ref("");
const loading = ref(false);
const errorMessage = ref("");

useHead({
	title: "Sign in",
});

const signInWithPassword = async () => {
	loading.value = true;
	errorMessage.value = "";
	try {
		const { error } = await supabase.auth.signInWithPassword({
			email: email.value,
			password: password.value,
		});
		if (error) throw error;
		// Straight to the saved page (cleared from the cookie), replacing /login,
		// so Back leads to the page before it
		return navigateTo(redirectInfo.pluck() || "/", { replace: true });
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>
<template>
	<div class="space-y-4">
		<NavHeader title="Sign in" />

		<form class="space-y-4" @submit.prevent="signInWithPassword">
			<UiInput
				v-model="email"
				type="email"
				placeholder="Email"
				autocomplete="email"
				required
			/>
			<UiInput
				v-model="password"
				type="password"
				placeholder="Password"
				autocomplete="current-password"
				required
			/>
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton class="w-full" :disabled="loading" type="submit">
				{{ loading ? "Signing in..." : "Sign In" }}
			</UiButton>
		</form>
		<p class="text-sm text-gray-500">
			No account yet?
			<NuxtLink to="/register" class="font-semibold text-gray-950">
				Create account
			</NuxtLink>
		</p>
		<p class="text-sm text-gray-500">
			<NuxtLink to="/password/reset" class="font-semibold text-gray-950">
				Forgot password?
			</NuxtLink>
		</p>
	</div>
</template>
