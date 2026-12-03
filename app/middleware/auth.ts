// Route middleware: runs before a page opens.
// Pages with definePageMeta({ middleware: "auth" }) are only for logged-in users;
// everyone else goes to /onboarding (the welcome screen: register or sign in).
// This only protects the UI. What the data is protected by are the checks in server/api (requireUser), because anyone can call the API without this page

// The page asked for is remembered, so signing in (or signing up) leads back
// to it, e.g. a shared group or activity link (useAuth: rememberReturn)

export default defineNuxtRouteMiddleware((to) => {
	const { user, rememberReturn } = useAuth();

	if (!user.value) {
		rememberReturn(to.fullPath);
		return navigateTo("/onboarding");
	}
});
