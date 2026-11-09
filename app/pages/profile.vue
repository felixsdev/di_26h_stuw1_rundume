<script setup lang="ts">
useHead({
	title: "Profile",
});

// Not in redirectOptions.exclude, so logged-out visitors are sent to /login
const user = useSupabaseUser();
const { data: profile, error } = await useFetch("/api/profile");
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Profile" />
		<p
			v-if="error"
			class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
		>
			{{ apiErrorMessage(error) }}
		</p>
		<section v-else class="border border-gray-200 bg-gray-100 p-4">
			<div class="min-w-0 space-y-1">
				<p class="truncate text-lg font-semibold text-gray-950">
					{{ profile?.username ?? "No username yet" }}
				</p>
				<p
					v-if="user?.email"
					class="flex items-center gap-1.5 text-sm text-gray-500"
				>
					<Icon name="lucide:mail" class="size-4 shrink-0" />
					<span class="truncate">{{ user.email }}</span>
				</p>
			</div>
		</section>
		<ul class="space-y-2">
			<li>
				<ButtonLink to="/username/change">Change username</ButtonLink>
			</li>
			<li>
				<ButtonLink to="/email/change">Change email</ButtonLink>
			</li>
			<li>
				<ButtonLink to="/password/change">Change password</ButtonLink>
			</li>
			<li>
				<ButtonLink to="/password/reset">Reset password via email</ButtonLink>
			</li>
		</ul>
		<ButtonLogout />
	</main>
</template>
