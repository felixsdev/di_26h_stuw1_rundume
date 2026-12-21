// GET /sitemap.xml → the pages search engines may index (CLAUDE/SEO.md):
// Discover, the categories, and the activities a logged-out visitor can open
// (upcoming, not members-only, as in activities/[slug].get.ts). Here and not
// in server/api/: robots.txt points to this URL and keeps crawlers out of /api/.
// No lastmod: the tables don't record when a row changed
// Docs: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap

export default defineEventHandler(async (event) => {
	// Secret key: skips RLS, so only select public columns here
	const [categories, activities] = await Promise.all([
		supabase.from("categories").select("slug"),
		supabase
			.from("activities")
			.select("slug")
			.gt("starts_at", new Date().toISOString())
			.eq("members_only", false)
			.order("starts_at"),
	]);
	if (categories.error) throw dbError(categories.error);
	if (activities.error) throw dbError(activities.error);

	// Absolute URLs on this host (app.rundume.ch, or a preview).
	// encodeURIComponent also keeps the XML valid
	const origin = getRequestURL(event).origin;
	const paths = [
		"/",
		"/categories",
		...categories.data.map(
			({ slug }) => `/categories/${encodeURIComponent(slug)}`,
		),
		...activities.data.map(
			({ slug }) => `/activities/${encodeURIComponent(slug)}`,
		),
	];

	setResponseHeaders(event, {
		"Content-Type": "application/xml; charset=utf-8",
		"Cache-Control": "public, max-age=3600",
	});
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...paths.map((path) => `<url><loc>${origin}${path}</loc></url>`),
		"</urlset>",
	].join("\n");
});
