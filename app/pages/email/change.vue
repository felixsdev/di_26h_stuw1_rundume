<script setup lang="ts">
useHead({
	title: "Change email",
});

// Logged-in only. Supabase sends a link to the new address (and to the
// current one if "Secure email change" is on). The email changes only after
// the link(s) are opened, see /auth/confirm (type=email_change).
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const newEmail = ref("");
const loading = ref(false);
const errorMessage = ref("");
const sent = ref(false);
// Own origin (works on server and client), e.g. http://localhost:3000
const { origin } = useRequestURL();

const changeEmail = async () => {
	loading.value = true;
	errorMessage.value = "";
	const { error } = await supabase.auth.updateUser(
		{ email: newEmail.value },
		{ emailRedirectTo: `${origin}/profile` },
	);
	loading.value = false;
	if (error) {
		errorMessage.value = error.message;
		return;
	}
	sent.value = true;
};
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Change email" back="/profile" />
		<div
			v-if="sent"
			class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
		>
			Check your inbox: we sent a link to {{ newEmail }}. If you also get a
			link at {{ user?.email }}, open both to finish the change.
		</div>
		<template v-else>
			<p class="text-sm text-gray-500">
				Current email: {{ user?.email }}
			</p>
			<input
				v-model="newEmail"
				type="email"
				placeholder="New email"
				autocomplete="email"
				class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
			/>
			<div
				v-if="errorMessage"
				class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
			>
				{{ errorMessage }}
			</div>
			<ButtonApp
				color="orange"
				class="w-full"
				:disabled="loading || !newEmail"
				@click="changeEmail"
			>
				{{ loading ? "Sending..." : "Send confirmation link" }}
			</ButtonApp>
		</template>
	</main>
</template>
