<template>
	<!-- Desktop (lg): the nav is a rail on the left (--side-width, main.css),
	     the page sits right of it in the centered column (page-column) -->
	<div
		class="min-h-dvh pb-(--nav-height) lg:pl-(--side-width) lg:[--side-width:6rem]"
	>
		<!-- Shell of every page, and of the error page (app.vue and error.vue).
		     Page color and text color come from <html> (main.css) -->
		<NuxtRouteAnnouncer />
		<!-- Page padding lives here; a page's root is a space-y-4 stack, except
		     hero pages and Discover (STYLEGUIDE.md) -->
		<main class="page-column px-4 py-6">
			<slot />
		</main>
		<NavBottom />
	</div>
</template>
