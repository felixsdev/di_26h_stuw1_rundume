// Shrinks a picked photo before it's uploaded: longest side at most
// MAX_SIDE, turned upright (phone photos store their rotation separately),
// saved as WebP. Keeps uploads small (the Workers request size limit, data
// on phones), the server checks again (server/utils/photo.ts).
// Throws if the browser can't read the file (e.g. HEIC in some browsers)
// Docs: https://developer.mozilla.org/docs/Web/API/Window/createImageBitmap
//       https://developer.mozilla.org/docs/Web/API/HTMLCanvasElement/toBlob
// Usage: const blob = await resizePhoto(input.files[0]);

const MAX_SIDE = 1600;
const QUALITY = 0.85;

export const resizePhoto = async (file: File): Promise<Blob> => {
	const bitmap = await createImageBitmap(file, {
		imageOrientation: "from-image",
	});
	const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();

	const blob = await new Promise<Blob | null>((resolve) =>
		canvas.toBlob(resolve, "image/webp", QUALITY),
	);
	if (!blob) throw new Error("Could not read this photo");
	return blob;
};

// Request body for PUT …/photo: the photo as the `photo` field
export const photoForm = (photo: Blob) => {
	const form = new FormData();
	form.append("photo", photo, "photo.webp");
	return form;
};
