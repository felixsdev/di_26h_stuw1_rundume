// POST /api/activities → create an activity for the logged-in user
// Body: { name, description, mood_energy, mood_social, mood_adventure, max_participants, requires_approval, starts_at, ends_at, lat, lng, categoryIds, icon } (at least one category; icon null when a photo follows)
// The checks live in server/utils/validateActivity.ts (shared with PATCH)
// Response: 201, { slug } (the form uploads the photo there next)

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
	const values = validateActivity(await readBody(event));

	// The secret key skips RLS: only write rows for the logged-in user.
	// Database function (Supabase project): inserts the activity and its
	// category links in one transaction, so a failure leaves nothing behind
	let slug = toSlug(values.name);
	const create = () =>
		supabase.rpc("create_activity", {
			p_user_id: user.sub,
			p_slug: slug,
			...activityParams(values),
		});

	// 23505: the slug is taken (unique index on activities.slug), so try once
	// more with a new random suffix
	let { error } = await create();
	if (error?.code === "23505") {
		slug = toSlug(values.name);
		({ error } = await create());
	}
	if (error) throw rpcError(error);

	// The cover icon isn't part of create_activity, so it's set right after.
	// The activity exists already: a failure here is only logged, so the form
	// isn't sent again (that would create it twice). It then shows the gray
	// placeholder until the owner picks a cover again
	if (values.icon) {
		const { error: iconError } = await supabase
			.from("activities")
			.update({ icon: values.icon })
			.eq("slug", slug);
		if (iconError) console.error(iconError);
	}

	setResponseStatus(event, 201);
	return { slug };
});
