<script setup lang="ts">
// Right end of the header. Signed in: a round button with the user's photo or
// initial (UiAvatar, same as everywhere else) in an ink ring that opens the
// profile. Signed out: a "Sign in" paper pill to the sign-in form (/login,
// which links to register; like "Sign in to join"). Hidden on the own
// profile and its subpages (/profile, /profile/edit, /settings) when signed
// in, /onboarding and /login when signed out
const { user } = useAuth();
const route = useRoute();

// Only fetched when signed in (the API answers 401 otherwise). Shares the
// cached "profile" data with the pages, so it's usually loaded already
const { profile } = user.value
	? await useProfile()
	: { profile: ref<Profile | null>(null) };

const hidden = computed(() =>
	user.value
		? ["/profile", "/profile/edit", "/settings"].includes(route.path)
		: ["/onboarding", "/login"].includes(route.path),
);
</script>

<template>
	<NuxtLink
		v-if="user && !hidden"
		to="/profile"
		:aria-label="$t('nav.profile')"
		class="inline-flex size-11 hover-grow items-center justify-center rounded-pill focus-visible:outline-2 focus-visible:outline-ink"
	>
		<UiAvatar
			v-if="profile?.username"
			:name="profile.username"
			:photo="profile.thumb"
			class="size-11 text-base ring-2 ring-ink"
		/>
		<!-- Before onboarding there is no username yet -->
		<span
			v-else
			class="inline-grid size-11 place-items-center rounded-pill bg-paper text-ink ring-2 ring-ink"
		>
			<Icon name="nav:profile" class="size-6" />
		</span>
	</NuxtLink>
	<NuxtLink
		v-else-if="!user && !hidden"
		to="/login"
		class="inline-flex h-11 hover-grow items-center gap-2 rounded-pill bg-paper px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-ink"
	>
		<Icon name="nav:log-in" class="size-5" />
		{{ $t("common.signIn") }}
	</NuxtLink>
</template>
