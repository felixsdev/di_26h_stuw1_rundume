<template>
	<div class="mx-auto min-h-dvh max-w-(--app-width) bg-cream">
		<!-- Like default.vue, but without the bottom nav: for steps that have to
		     be finished first (/onboarding), where every link would lead back
		     anyway -->
		<NuxtRouteAnnouncer />
		<!-- Wide screens: the name on the sand, top left -->
		<NavLogo />
		<main class="px-4 py-6">
			<slot />
		</main>
	</div>
</template>
