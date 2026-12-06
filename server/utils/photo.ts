// The only file that knows where photos live: Cloudflare R2, through its S3
// API, signed with aws4fetch. The bucket is public through a custom domain
// (NUXT_PUBLIC_R2_PUBLIC_URL), so the browser loads photos from there.
// Rows store the object key (photo_path), APIs only ever send the URL.
// Docs: https://developers.cloudflare.com/r2/api/s3/api/
//       https://github.com/mhart/aws4fetch
// Usage:
//   const file = await readPhoto(event);
//   const key = await uploadPhoto(`profiles/${user.sub}`, file);
//   await removePhoto(oldKey);
//   photoUrl(row.photo_path) // → "https://photos…/profiles/…webp" or null

import { AwsClient } from "aws4fetch";
import type { H3Event } from "h3";

// The browser shrinks photos before uploading (app/utils/resizePhoto.ts), so
// this only stops odd requests
const MAX_BYTES = 4 * 1024 * 1024;

// R2 has no bucket-level type check, so the first bytes must match the type
const text = (bytes: Uint8Array, start: number, end: number) =>
	String.fromCharCode(...bytes.subarray(start, end));
const TYPES = {
	"image/webp": {
		extension: "webp",
		matches: (b: Uint8Array) =>
			text(b, 0, 4) === "RIFF" && text(b, 8, 12) === "WEBP",
	},
	"image/jpeg": {
		extension: "jpg",
		matches: (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
	},
	"image/png": {
		extension: "png",
		matches: (b: Uint8Array) => text(b, 1, 4) === "PNG",
	},
} as const;
type PhotoType = keyof typeof TYPES;

// Own keys only: `in` would also accept names every object has (toString,
// __proto__), and their missing `matches` would throw a 500
const isPhotoType = (type: string | undefined): type is PhotoType =>
	!!type && Object.hasOwn(TYPES, type);

export type Photo = { data: Uint8Array; type: PhotoType };

// Created on first use, so the config is read at request time
let client: AwsClient | undefined;
const r2 = () => {
	const { r2: config } = useRuntimeConfig();
	client ??= new AwsClient({
		accessKeyId: config.accessKeyId,
		secretAccessKey: config.secretAccessKey,
		service: "s3",
		region: "auto",
	});
	// A bucket with a jurisdiction (e.g. EU) has its own endpoint:
	// <account>.eu.r2.cloudflarestorage.com
	const host = [
		config.accountId,
		config.jurisdiction,
		"r2.cloudflarestorage.com",
	]
		.filter(Boolean)
		.join(".");
	const objectUrl = (key: string) => `https://${host}/${config.bucket}/${key}`;
	return { client, objectUrl };
};

// Room for the multipart boundaries and part headers around the file
const FORM_OVERHEAD_BYTES = 64 * 1024;

// The `photo` field of a multipart request (FormData), checked.
// A too big request is refused by its Content-Length before it is read, so
// it never has to fit in memory
export const readPhoto = async (event: H3Event): Promise<Photo> => {
	const length = Number(getRequestHeader(event, "content-length"));
	if (length > MAX_BYTES + FORM_OVERHEAD_BYTES)
		throw await apiError(event, 413, "errors.photoTooBig");
	const parts = await readMultipartFormData(event);
	const part = parts?.find((p) => p.name === "photo");
	if (!part?.data.length)
		throw await apiError(event, 400, "errors.choosePhoto");
	if (part.data.length > MAX_BYTES)
		throw await apiError(event, 400, "errors.photoTooBig");
	const type = part.type;
	if (!isPhotoType(type) || !TYPES[type].matches(part.data)) {
		throw await apiError(event, 400, "errors.photoType");
	}
	return { data: part.data, type };
};

// Stores the photo under folder with a new random name, so a replaced photo
// never shows from a cache. Cached for a year, the file never changes
// Returns the key to save in the row
export const uploadPhoto = async (folder: string, photo: Photo) => {
	const key = `${folder}/${crypto.randomUUID()}.${TYPES[photo.type].extension}`;
	const { client, objectUrl } = r2();
	const response = await client.fetch(objectUrl(key), {
		method: "PUT",
		// A copy on a plain ArrayBuffer, the type fetch accepts as a body
		body: new Uint8Array(photo.data),
		headers: {
			"Content-Type": photo.type,
			"Cache-Control": "public, max-age=31536000, immutable",
		},
	});
	if (!response.ok) {
		throw dbError(
			`R2 upload failed: ${response.status} ${await response.text()}`,
		);
	}
	return key;
};

// Deletes photos, e.g. the old one after a replace. Never throws: a file left
// behind is better than a failed request after the row has changed
export const removePhoto = async (...keys: (string | null | undefined)[]) => {
	const { client, objectUrl } = r2();
	await Promise.all(
		keys
			.filter((key): key is string => !!key)
			.map(async (key) => {
				try {
					const response = await client.fetch(objectUrl(key), {
						method: "DELETE",
					});
					if (!response.ok && response.status !== 404) {
						console.error(`R2 delete failed: ${key} ${response.status}`);
					}
				} catch (error) {
					console.error(error);
				}
			}),
	);
};

// Public URL of a stored key (null stays null)
export const photoUrl = (key: string | null) =>
	key ? `${useRuntimeConfig().public.r2PublicUrl}/${key}` : null;
