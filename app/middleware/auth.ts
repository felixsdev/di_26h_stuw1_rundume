// Route middleware: runs before a page opens.
// Pages with definePageMeta({ middleware: "auth" }) are only for logged-in users;
// everyone else goes to /onboarding (the welcome screen: register or sign in).
// This only protects the UI. What the data is protected by are the checks in server/api (requireUser), because anyone can call the API without this page

export default defineNuxtRouteMiddleware(() => {
	const { user } = useAuth();

	if (!user.value) {
		return navigateTo("/onboarding");
	}
});
