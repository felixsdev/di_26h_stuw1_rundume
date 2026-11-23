<script setup lang="ts">
// One round glass button with the profile icon, in the header like the bottom nav.
// Signed in it opens the profile, otherwise the login page (which links to
// register). Hidden on /login and /register, where it would lead to itself.
// On /profile the icon is filled like an active tab (Lucide has no filled
// icons: inline SVG, outer circle filled, head and shoulders drawn in cream)
const { user } = useAuth();
const route = useRoute();

const to = computed(() => (user.value ? "/profile" : "/login"));
const hidden = computed(
	() => !user.value && ["/login", "/register"].includes(route.path),
);
const active = computed(() => route.path === "/profile");
</script>

<template>
	<NuxtLink
		v-if="!hidden"
		:to="to"
		:aria-label="user ? 'Profile' : 'Sign in'"
		class="group inline-flex size-10 items-center justify-center rounded-full glass text-brown transition-transform duration-300 ease-out active:scale-105 focus-visible:outline-2 focus-visible:outline-gray-950 motion-reduce:transition-none"
	>
		<Icon
			name="lucide:circle-user-round"
			mode="svg"
			class="size-6 transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
			:class="
				active &&
				'[&_circle:last-of-type]:fill-current [&_circle:first-of-type]:stroke-cream [&_path]:stroke-cream'
			"
		/>
	</NuxtLink>
</template>
