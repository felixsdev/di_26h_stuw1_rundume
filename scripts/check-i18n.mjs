// Every key in en.json (the base) must be in de.json and the other way round.
// Run by `npm run check`. Exits with 1 and lists the keys that don't match.
import { readFileSync } from "node:fs";

const read = (name) =>
	JSON.parse(
		readFileSync(new URL(`../i18n/locales/${name}.json`, import.meta.url)),
	);

// { a: { b: "x" } } → ["a.b"]
const keys = (object, prefix = "") =>
	Object.entries(object).flatMap(([key, value]) =>
		value && typeof value === "object"
			? keys(value, `${prefix}${key}.`)
			: [`${prefix}${key}`],
	);

const en = new Set(keys(read("en")));
const de = new Set(keys(read("de")));
const missingInDe = [...en].filter((key) => !de.has(key));
const missingInEn = [...de].filter((key) => !en.has(key));

for (const key of missingInDe) console.error(`Missing in de.json: ${key}`);
for (const key of missingInEn) console.error(`Missing in en.json: ${key}`);

if (missingInDe.length || missingInEn.length) process.exit(1);
console.log(`i18n: ${en.size} keys, en and de match`);
