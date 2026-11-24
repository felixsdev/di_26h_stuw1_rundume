// What a photo field (UiPhotoInput) changed, for saving: undefined = nothing,
// null = remove the photo, a Blob = the new photo (already resized)
export type PhotoChange = Blob | null | undefined;
