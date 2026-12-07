<template>
	<div class="min-h-dvh pb-(--nav-height)">
		<!-- Shell of every page, and of the error page (app.vue and error.vue).
		     Page color and text color come from <html> (main.css). One root,
		     no comment above it: the page transition needs a single element -->
		<NuxtRouteAnnouncer />
		<!-- Page padding lives here; a page's root is a space-y-4 stack, except
		     hero pages and Discover (STYLEGUIDE.md) -->
		<main class="px-4 py-6">
			<slot />
		</main>
		<NavBottom />
	</div>
</template>
