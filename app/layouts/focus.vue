<template>
	<div
		class="mx-auto min-h-dvh max-w-(--app-width) bg-cream pt-(--app-top) pb-(--app-bottom)"
	>
		<!-- Like default.vue, but without the bottom nav: pages with a fixed
		     action bar in its place (activity pages, profiles, forms), chats,
		     and steps that have to be finished first (/onboarding) -->
		<NuxtRouteAnnouncer />
		<!-- Wider than a phone: the phone around the app -->
		<AppFrame />
		<main class="px-4 py-6">
			<slot />
		</main>
	</div>
</template>
