<script setup lang="ts">
// Right end of the header. Signed in: a round button with the user's photo or
// initial (UiAvatar, same as everywhere else) that opens the profile,
// ringed in ink while on /profile like an active tab. The avatar sits in a white
// frame like the other header buttons, so on the map it doesn't look like one
// of the avatar pins (white ring with a tip). Signed out: a "Log in"
// white pill to the login page (which links to register). Hidden on /login
// and /register, where it would lead to itself
const { user } = useAuth();
const route = useRoute();

// Only fetched when signed in (the API answers 401 otherwise). Shares the
// cached "profile" data with the pages, so it's usually loaded already
const { profile } = user.value
	? await useProfile()
	: { profile: ref<Profile | null>(null) };

const hidden = computed(
	() => !user.value && ["/login", "/register"].includes(route.path),
);
const active = computed(() => route.path === "/profile");
</script>

<template>
	<NuxtLink
		v-if="user"
		to="/profile"
		aria-label="Profile"
		class="group inline-flex size-11 items-center justify-center rounded-full transition-transform duration-300 ease-out focus-visible:outline-2 focus-visible:outline-ink active:scale-105 motion-reduce:transition-none"
	>
		<span
			v-if="profile?.username"
			class="inline-grid size-11 place-items-center rounded-full border border-line bg-white transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
			:class="active && 'ring-2 ring-ink'"
		>
			<UiAvatar
				:name="profile.username"
				:photo="profile.photo"
				class="size-8 text-sm"
			/>
		</span>
		<!-- Before onboarding there is no username yet -->
		<span
			v-else
			class="inline-grid size-11 place-items-center rounded-full border border-line bg-white text-ink"
		>
			<Icon name="lucide:circle-user-round" class="size-6" />
		</span>
	</NuxtLink>
	<NuxtLink
		v-else-if="!hidden"
		to="/login"
		class="group inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-ink"
	>
		<Icon
			name="lucide:log-in"
			class="size-5 transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
		/>
		Log in
	</NuxtLink>
</template>
