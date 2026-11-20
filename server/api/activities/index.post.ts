// POST /api/activities → create an activity for the logged-in user
// Body: { name, description, mood_energy, mood_social, mood_adventure, max_participants, requires_approval, starts_at, ends_at, lat, lng, categoryIds } (at least one category)
// The checks live in server/utils/validateActivity.ts (shared with PATCH)
// Response: 201, no body

// Turns a name into a URL slug: "Zürich Straße Café!" → "zurich-strasse-cafe-x7k2q9"
// The random suffix keeps slugs apart, so the readable part is only cosmetic

const MAX_LENGTH = 60;
const SUFFIX_LENGTH = 6;

// 6 random base36 characters ≈ 2 billion combinations
const randomSuffix = () => {
	const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
	const bytes = crypto.getRandomValues(new Uint8Array(SUFFIX_LENGTH));
	return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
};

const toSlug = (name: string) => {
	const base = name
		.toLowerCase()
		.normalize("NFD") // "é" splits into "e" + accent
		.replace(/\p{M}/gu, "") // drop the accents (all combining marks)
		.replace(/ß/g, "ss") // the one common letter that has no accent to drop
		.replace(/[^a-z0-9]+/g, "-") // everything else (emoji, symbols, spaces) becomes a dash
		.slice(0, MAX_LENGTH - SUFFIX_LENGTH - 1) // room for "-" + suffix
		.replace(/^-+|-+$/g, "");

	// Names with no usable letters (e.g. only symbols) still get a valid slug
	return `${base || "activity"}-${randomSuffix()}`;
};

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const { categoryIds, ...fields } = validateActivity(await readBody(event));

	// The secret key skips RLS: only write rows for the logged-in user.
	// Database function (Supabase project): inserts the activity and its
	// category links in one transaction, so a failure leaves nothing behind
	const create = () =>
		supabase.rpc("create_activity", {
			p_user_id: user.sub,
			p_slug: toSlug(fields.name),
			p_name: fields.name,
			p_description: fields.description,
			p_mood_energy: fields.mood_energy,
			p_mood_social: fields.mood_social,
			p_mood_adventure: fields.mood_adventure,
			p_requires_approval: fields.requires_approval,
			// Left out when null, so the database uses its default (no limit)
			p_max_participants: fields.max_participants ?? undefined,
			p_starts_at: fields.starts_at,
			// Left out when null, so the database uses its default (no end)
			p_ends_at: fields.ends_at ?? undefined,
			// Left out when null, so the database stores no location
			p_lat: fields.lat ?? undefined,
			p_lng: fields.lng ?? undefined,
			p_category_ids: categoryIds,
		});

	// 23505: the slug is taken (unique index on activities.slug), so try once
	// more with a new random suffix
	let { error } = await create();
	if (error?.code === "23505") ({ error } = await create());
	if (error) throw activityDbError(error);

	setResponseStatus(event, 201);
	return null;
});
