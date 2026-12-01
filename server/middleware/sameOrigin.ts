// Blocks cross-site writes (CSRF): a POST, PUT, PATCH or DELETE to /api/ must come
// from a page of this app. The SameSite=Lax login cookie alone doesn't stop
// requests from sibling subdomains.
// Browsers send Origin with every such request. Requests without one (curl,
// server to server) aren't made by a browser on someone's behalf, so they pass
// and still need the login cookie like any other request

export default defineEventHandler((event) => {
	if (event.method === "GET" || event.method === "HEAD") return;
	if (!event.path.startsWith("/api/")) return;

	const origin = getRequestHeader(event, "origin");
	if (!origin) return;

	// Origin is "scheme://host[:port]". Only the host is compared, because a
	// proxy in front of the app can end https, so the request itself is http
	const originHost = origin.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
	if (originHost !== getRequestHost(event, { xForwardedHost: true })) {
		throw createError({ status: 403, message: "This request is not allowed." });
	}
});
