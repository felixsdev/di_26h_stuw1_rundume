// Input limits, shared so the form fields (maxlength) and the API check the same values

export const ACTIVITY_NAME_MAX = 80;
export const ACTIVITY_DESCRIPTION_MAX = 2000;
export const ACTIVITY_CATEGORIES_MIN = 1;
export const ACTIVITY_CATEGORIES_MAX = 10;

export const MOOD_MIN = 1;
export const MOOD_MAX = 5;

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
// Letters (any language), digits, _ . - (no spaces, line breaks or invisible characters)
export const USERNAME_PATTERN = /^[\p{L}\p{N}_.-]+$/u;
