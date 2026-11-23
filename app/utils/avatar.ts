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

export const avatarColor = (name: string) => {
	let hash = 0;
	for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) | 0;
	return COLORS[Math.abs(hash) % COLORS.length]!;
};

// Array.from: one whole character, also outside the BMP
export const avatarLetter = (name: string) =>
	Array.from(name)[0]?.toUpperCase() ?? "?";
