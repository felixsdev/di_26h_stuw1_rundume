// Letter avatar of a username: UiAvatar and the Discover map pins (MapView).
// The color is one of the blob colors, always the same per name

// Full class strings so Tailwind can find them
const COLORS = [
	"bg-coral",
	"bg-lavender",
	"bg-lilac",
	"bg-mint",
	"bg-peach",
	"bg-pink",
	"bg-sage",
	"bg-sky-blue",
	"bg-vanilla",
];

// Same number for the same text, spread over the whole range
export const textHash = (text: string) => {
	let hash = 0;
	for (const char of text) hash = (hash * 31 + char.codePointAt(0)!) | 0;
	return Math.abs(hash);
};

export const avatarColor = (name: string) =>
	COLORS[textHash(name) % COLORS.length]!;

// Array.from: one whole character, also outside the BMP
export const avatarLetter = (name: string) =>
	Array.from(name)[0]?.toUpperCase() ?? "?";
