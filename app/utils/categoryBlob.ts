// Blob shape (app/assets/icons/dots/) behind each category icon, per category
// slug. All blobs share one color (dot in main.css). Used by CategoryIcon
const shapes: Record<string, string> = {
	"sports-and-fitness": "mint",
	"nightlife-and-parties": "sky-blue",
	creative: "pink-1",
	"food-and-drink": "coral",
	"games-and-fun": "pink-2",
	relaxation: "lavender",
	outdoor: "vanilla-1",
	"live-events": "peach-2",
	culture: "peach-3",
	"classes-and-workshops": "vanilla-3",
};

export const categoryBlob = (slug: string) => shapes[slug] ?? "peach-1";
