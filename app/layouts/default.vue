<template>
	<div
		class="mx-auto min-h-dvh max-w-(--app-width) bg-cream pt-(--app-top) pb-[calc(var(--nav-height)+var(--app-bottom))]"
	>
		<!-- Shell of every page, and of the error page (app.vue and error.vue).
		     Page color and text color come from <html> (main.css) -->
		<NuxtRouteAnnouncer />
		<!-- Wider than a phone: the phone around the app -->
		<AppFrame />
		<!-- Page padding lives here; a page's root is a space-y-4 stack, except
		     hero pages and Discover (CLAUDE/STYLEGUIDE.md) -->
		<main class="px-4 py-6">
			<slot />
		</main>
		<NavBottom />
	</div>
</template>
