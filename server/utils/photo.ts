// The only file that knows where photos live: Cloudflare R2, through its S3
// API, signed with aws4fetch. The bucket is public through a custom domain
// (NUXT_PUBLIC_R2_PUBLIC_URL), so the browser loads photos from there.
// Each photo comes in two sizes, both made in the browser
// (app/utils/resizePhoto.ts): the photo itself and a small thumbnail for
// lists, pins and avatars. Rows store both object keys (photo_path,
// thumb_path; thumb_path is null for photos from before thumbnails), APIs
// only ever send URLs: details the photo (photoUrl), lists the thumbnail
// (thumbUrl, the photo when there is none).
// Docs: https://developers.cloudflare.com/r2/api/s3/api/
//       https://github.com/mhart/aws4fetch
// Usage:
//   const photo = await readPhoto(event);
//   const keys = await uploadPhoto(`profiles/${user.sub}`, photo);
//   await removePhoto(row.photo_path, row.thumb_path);
//   photoUrl(row.photo_path) // → "https://photos…/profiles/…webp" or null
//   thumbUrl(row)            // → "https://photos…/profiles/…-thumb.webp" or null

import { createHash } from "node:crypto";
import { AwsClient } from "aws4fetch";
import type { H3Event } from "h3";

// The browser shrinks photos before uploading (app/utils/resizePhoto.ts), so
// these only stop odd requests
const MAX_BYTES = 4 * 1024 * 1024;
const THUMB_MAX_BYTES = 512 * 1024;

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

type PhotoFile = { data: Uint8Array; type: PhotoType };
// thumb: null when the request had none (a page loaded before thumbnails);
// lists then show the photo itself
export type Photo = { photo: PhotoFile; thumb: PhotoFile | null };
// The two keys of a row, as stored
export type PhotoKeys = {
	photo_path: string | null;
	thumb_path: string | null;
};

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
	const bucketUrl = `https://${host}/${config.bucket}`;
	const objectUrl = (key: string) => `${bucketUrl}/${key}`;
	return { client, bucketUrl, objectUrl };
};

// Room for the multipart boundaries and part headers around the files
const FORM_OVERHEAD_BYTES = 64 * 1024;

// One file of the form, checked: its size and that its first bytes match
// its type
const checkFile = async (
	event: H3Event,
	part: { data: Uint8Array; type?: string },
	maxBytes: number,
): Promise<PhotoFile> => {
	if (part.data.length > maxBytes)
		throw await apiError(event, 400, "errors.photoTooBig");
	const type = part.type;
	if (!isPhotoType(type) || !TYPES[type].matches(part.data)) {
		throw await apiError(event, 400, "errors.photoType");
	}
	return { data: part.data, type };
};

// The `photo` and `thumb` fields of a multipart request (FormData), checked.
// A too big request is refused by its Content-Length before it is read, so
// it never has to fit in memory
export const readPhoto = async (event: H3Event): Promise<Photo> => {
	const length = Number(getRequestHeader(event, "content-length"));
	if (length > MAX_BYTES + THUMB_MAX_BYTES + FORM_OVERHEAD_BYTES)
		throw await apiError(event, 413, "errors.photoTooBig");
	const parts = await readMultipartFormData(event);
	const photo = parts?.find((p) => p.name === "photo");
	if (!photo?.data.length)
		throw await apiError(event, 400, "errors.choosePhoto");
	const thumb = parts?.find((p) => p.name === "thumb");
	return {
		photo: await checkFile(event, photo, MAX_BYTES),
		thumb: thumb?.data.length
			? await checkFile(event, thumb, THUMB_MAX_BYTES)
			: null,
	};
};

// Stores one file under key. Cached for a year, the file never changes
const putFile = async (key: string, file: PhotoFile) => {
	const { client, objectUrl } = r2();
	const response = await client.fetch(objectUrl(key), {
		method: "PUT",
		// A copy on a plain ArrayBuffer, the type fetch accepts as a body
		body: new Uint8Array(file.data),
		headers: {
			"Content-Type": file.type,
			"Cache-Control": "public, max-age=31536000, immutable",
		},
	});
	if (!response.ok) {
		throw dbError(
			`R2 upload failed: ${response.status} ${await response.text()}`,
		);
	}
};

// Stores the photo and its thumbnail under folder with a new random name, so
// a replaced photo never shows from a cache. Both at once; if one fails, the
// other is removed again. Returns the keys to save in the row
export const uploadPhoto = async (
	folder: string,
	photo: Photo,
): Promise<PhotoKeys> => {
	const name = `${folder}/${crypto.randomUUID()}`;
	const keys = {
		photo_path: `${name}.${TYPES[photo.photo.type].extension}`,
		thumb_path: photo.thumb
			? `${name}-thumb.${TYPES[photo.thumb.type].extension}`
			: null,
	};
	const results = await Promise.allSettled([
		putFile(keys.photo_path, photo.photo),
		keys.thumb_path && photo.thumb
			? putFile(keys.thumb_path, photo.thumb)
			: null,
	]);
	const failed = results.find((result) => result.status === "rejected");
	if (failed) {
		await removePhoto(keys.photo_path, keys.thumb_path);
		throw failed.reason;
	}
	return keys;
};

// Deletes photos, e.g. the old one after a replace. One request per 1000
// keys (S3 DeleteObjects), so deleting an account with many photos stays
// within the Workers subrequest limit (CLAUDE/DEPLOYMENT.md). Never throws: a
// file left behind is better than a failed request after the row has changed
// Docs: https://developers.cloudflare.com/r2/api/s3/api/ (DeleteObjects)
const DELETE_BATCH = 1000;
const xmlText = (text: string) =>
	text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const removePhoto = async (...keys: (string | null | undefined)[]) => {
	const unique = [...new Set(keys.filter((key): key is string => !!key))];
	if (!unique.length) return;
	const { client, bucketUrl } = r2();
	for (let start = 0; start < unique.length; start += DELETE_BATCH) {
		const batch = unique.slice(start, start + DELETE_BATCH);
		// Quiet: the answer only lists the keys that failed
		const body = `<?xml version="1.0" encoding="UTF-8"?><Delete><Quiet>true</Quiet>${batch
			.map((key) => `<Object><Key>${xmlText(key)}</Key></Object>`)
			.join("")}</Delete>`;
		try {
			const response = await client.fetch(`${bucketUrl}?delete`, {
				method: "POST",
				body,
				headers: {
					"Content-Type": "application/xml",
					// S3 requires it for DeleteObjects (node:crypto, nodejs_compat)
					"Content-MD5": createHash("md5").update(body).digest("base64"),
				},
			});
			const answer = await response.text();
			if (!response.ok || answer.includes("<Error>")) {
				console.error(`R2 delete failed: ${response.status} ${answer}`);
			}
		} catch (error) {
			console.error(error);
		}
	}
};

// Public URL of a stored key (null stays null)
export const photoUrl = (key: string | null) =>
	key ? `${useRuntimeConfig().public.r2PublicUrl}/${key}` : null;

// Public URL of a row's thumbnail, for lists, pins and avatars. A photo from
// before thumbnails has none: then the photo itself
export const thumbUrl = (row: PhotoKeys) =>
	photoUrl(row.thumb_path ?? row.photo_path);
