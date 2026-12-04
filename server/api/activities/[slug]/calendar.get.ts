// GET /api/activities/:slug/calendar → the activity as an .ics file, for
// "Add to calendar" (iOS opens it in Calendar, others in their calendar app).
// Loads it through GET /api/activities/:slug with the same cookies, so who
// may see it is checked there (404 otherwise)
// Docs: https://nuxt.com/docs/4.x/directory-structure/server

// Without an end time the event is one hour long
const DEFAULT_LENGTH_MS = 60 * 60 * 1000;

export default defineEventHandler(async (event) => {
	// The router only matches this route with a slug
	const slug = getRouterParam(event, "slug")!;
	const activity = await event.$fetch<ActivityDetail>(
		`/api/activities/${encodeURIComponent(slug)}`,
	);

	const url = new URL(`/activities/${activity.slug}`, getRequestURL(event));
	const starts = new Date(activity.starts_at);
	const ends = activity.ends_at
		? new Date(activity.ends_at)
		: new Date(starts.getTime() + DEFAULT_LENGTH_MS);

	setResponseHeader(event, "Content-Type", "text/calendar; charset=utf-8");
	setResponseHeader(
		event,
		"Content-Disposition",
		`attachment; filename="${activity.slug}.ics"`,
	);
	return icsEvent({
		uid: `${activity.slug}@${url.hostname}`,
		title: activity.name,
		starts,
		ends,
		description: [activity.description, url.href].filter(Boolean).join("\n\n"),
		url: url.href,
		lat: activity.lat,
		lng: activity.lng,
	});
});
