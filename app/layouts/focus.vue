<template>
	<div class="mx-auto min-h-dvh max-w-(--app-width) bg-cream">
		<!-- Like default.vue, but without the bottom nav: pages with a fixed
		     action bar in its place (activity pages, profiles, forms), chats,
		     and steps that have to be finished first (/onboarding) -->
		<NuxtRouteAnnouncer />
		<!-- Wide screens: the name on the sand, top left -->
		<NavLogo />
		<main class="px-4 py-6">
			<slot />
		</main>
	</div>
</template>
