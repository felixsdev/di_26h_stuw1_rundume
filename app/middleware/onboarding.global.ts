// Route middleware for every page: logged-in users without a username yet are sent
// to /onboarding first, wherever they go (typed URL, link, after login).
// Like auth.ts this only guards the UI; the API doesn't check onboarding

// Pages that must stay reachable before onboarding: the page itself, the
// email link landing page and setting a new password from a reset link
const ALLOWED = ["/onboarding", "/confirm", "/password/update"];

export default defineNuxtRouteMiddleware(async (to) => {
	if (ALLOWED.includes(to.path)) return;

	const { needsOnboarding } = useProfileActions();
	if (await needsOnboarding()) {
		// Back there once the onboarding is done (useAuth: rememberReturn)
		useAuth().rememberReturn(to.fullPath);
		return navigateTo("/onboarding");
	}
});
