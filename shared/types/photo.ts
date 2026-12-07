// What a photo field (UiPhotoInput) changed, for saving: undefined = nothing,
// null = remove the photo, else the new photo and its thumbnail (already
// resized, app/utils/resizePhoto.ts)
export type PhotoChange = { photo: Blob; thumb: Blob } | null | undefined;
