// The icons a like can have: the files in app/assets/icons/activities/
// ("activity:<name>"). Each like picks one; the API only accepts these names.
// Keep in sync with the folder

export const LIKE_ICONS = [
	"animals",
	"barbecue",
	"beach",
	"bike",
	"camping",
	"climbing",
	"dance-ballet",
	"dance-disco-ball",
	"fitness",
	"football",
	"gardening",
	"hiking",
	"nature-butterfly",
	"nature-fir-trees",
	"nature-flower",
	"nature-hills-with-sun",
	"nature-leaf",
	"nature-mushroom",
	"picnic",
	"roadtrip-map",
	"ski",
	"ski-beanie",
	"ski-crossed-skis",
	"ski-gondola",
	"ski-skier",
	"ski-snowman",
	"sport-basketball",
	"sport-medal",
	"sport-stopwatch",
	"sport-tennis",
	"sport-trophy",
	"swimming",
	"travel",
	"wellness",
	"yoga",
];

// Readable name of an icon, for screen readers: "nature-fir-trees" → "nature fir trees"
export const likeIconLabel = (icon: string) => icon.replaceAll("-", " ");
