// Shrinks a picked photo before it's uploaded, in two sizes: the photo
// (longest side at most PHOTO_SIDE) and a thumbnail for lists, pins and
// avatars (THUMB_SIDE). Both turned upright (phone photos store their
// rotation separately) and saved as WebP. Keeps uploads small (the Workers
// request size limit, data on phones), the server checks again
// (server/utils/photo.ts).
// Throws if the browser can't read the file (e.g. HEIC in some browsers)
// Docs: https://developer.mozilla.org/docs/Web/API/Window/createImageBitmap
//       https://developer.mozilla.org/docs/Web/API/HTMLCanvasElement/toBlob
// Usage: const picked = await resizePhoto(input.files[0]); // { photo, thumb }

const PHOTO_SIDE = 1600;
// The biggest small use is the 96 px activity card: sharp on 3× screens
const THUMB_SIDE = 320;
const QUALITY = 0.85;

// The bitmap drawn with its longest side at most maxSide, as WebP
const toWebp = async (bitmap: ImageBitmap, maxSide: number) => {
	const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	const blob = await new Promise<Blob | null>((resolve) =>
		canvas.toBlob(resolve, "image/webp", QUALITY),
	);
	if (!blob) throw new Error("Could not read this photo");
	return blob;
};

export const resizePhoto = async (
	file: File,
): Promise<NonNullable<PhotoChange>> => {
	const bitmap = await createImageBitmap(file, {
		imageOrientation: "from-image",
	});
	try {
		const [photo, thumb] = await Promise.all([
			toWebp(bitmap, PHOTO_SIDE),
			toWebp(bitmap, THUMB_SIDE),
		]);
		return { photo, thumb };
	} finally {
		bitmap.close();
	}
};

// Request body for PUT …/photo: the photo and the thumbnail as the `photo`
// and `thumb` fields
export const photoForm = (picked: NonNullable<PhotoChange>) => {
	const form = new FormData();
	form.append("photo", picked.photo, "photo.webp");
	form.append("thumb", picked.thumb, "thumb.webp");
	return form;
};
