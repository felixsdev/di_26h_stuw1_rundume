// GET /api/activities/:slug/calendar → the activity as an .ics file (one
// event), for "Add to calendar". Phones open it straight in their calendar
// app. Public like the activity itself
// Format: https://datatracker.ietf.org/doc/html/rfc5545

// 2026-12-04T18:00:00.000Z → 20261204T180000Z (UTC)
const icsDate = (iso: string) =>
	new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// Text values escape \ ; , and newlines (RFC 5545 3.3.11)
const icsText = (text: string) =>
	text
		.replace(/\\/g, "\\\\")
		.replace(/;/g, "\\;")
		.replace(/,/g, "\\,")
		.replace(/\r?\n/g, "\\n");

// Lines longer than 75 bytes continue on the next line after a space
const fold = (line: string) => {
	const parts: string[] = [];
	let part = "";
	for (const char of line) {
		if (Buffer.byteLength(part + char) > (parts.length ? 74 : 75)) {
			parts.push(part);
			part = "";
		}
		part += char;
	}
	parts.push(part);
	return parts.join("\r\n ");
};

export default defineEventHandler(async (event) => {
	// The router only matches this route with a slug
	const slug = getRouterParam(event, "slug")!;

	// Secret key: skips RLS, so only select public columns here
	const { data, error } = await supabase
		.from("activities")
		.select("name, slug, description, starts_at, ends_at, lat, lng")
		.eq("slug", slug)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "Activity not found" });

	const url = `${getRequestURL(event).origin}/activities/${data.slug}`;
	const lines = [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//meetup//activities//EN",
		"CALSCALE:GREGORIAN",
		"BEGIN:VEVENT",
		`UID:${data.slug}@meetup`,
		`DTSTAMP:${icsDate(new Date().toISOString())}`,
		`DTSTART:${icsDate(data.starts_at)}`,
		// Without an end the event is just the start time
		...(data.ends_at ? [`DTEND:${icsDate(data.ends_at)}`] : []),
		`SUMMARY:${icsText(data.name)}`,
		`DESCRIPTION:${icsText(data.description ? `${data.description}\n\n${url}` : url)}`,
		`URL:${url}`,
		// Only the pin is stored, no address
		...(data.lat != null && data.lng != null
			? [`GEO:${data.lat};${data.lng}`, `LOCATION:${data.lat}\\, ${data.lng}`]
			: []),
		"END:VEVENT",
		"END:VCALENDAR",
	];

	setResponseHeader(event, "Content-Type", "text/calendar; charset=utf-8");
	setResponseHeader(
		event,
		"Content-Disposition",
		`attachment; filename="${data.slug}.ics"`,
	);
	return lines.map(fold).join("\r\n") + "\r\n";
});
