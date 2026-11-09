// For pages that redirectOptions.exclude makes public by pattern but that
// need a login (the activity forms under /activities/*)
export default defineNuxtRouteMiddleware(() => {
	const user = useSupabaseUser();
	if (!user.value) {
		return navigateTo("/login");
	}
});
