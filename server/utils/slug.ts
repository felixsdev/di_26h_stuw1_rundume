// Turns a name into a URL slug: "Zürich Straße Café!" → "zurich-strasse-cafe-x7k2q9"
// The random suffix keeps slugs apart, so the readable part is only cosmetic.
// fallback: the readable part for names without usable letters
// Usage: toSlug(values.name, "activity") (activities and groups)

const MAX_LENGTH = 60;
const SUFFIX_LENGTH = 6;

// 6 random base36 characters ≈ 2 billion combinations
const randomSuffix = () => {
	const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
	const bytes = crypto.getRandomValues(new Uint8Array(SUFFIX_LENGTH));
	return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
};

export const toSlug = (name: string, fallback: string) => {
	const base = name
		.toLowerCase()
		.normalize("NFD") // "é" splits into "e" + accent
		.replace(/\p{M}/gu, "") // drop the accents (all combining marks)
		.replace(/ß/g, "ss") // the one common letter that has no accent to drop
		.replace(/[^a-z0-9]+/g, "-") // everything else (emoji, symbols, spaces) becomes a dash
		.slice(0, MAX_LENGTH - SUFFIX_LENGTH - 1) // room for "-" + suffix
		.replace(/^-+|-+$/g, "");

	// Names with no usable letters (e.g. only symbols) still get a valid slug
	return `${base || fallback}-${randomSuffix()}`;
};
