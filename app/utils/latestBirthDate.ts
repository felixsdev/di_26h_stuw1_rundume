// Latest birth date allowed: AGE_MIN years ago today, "YYYY-MM-DD". A hint
// for the date picker only (max), the API checks it (validateBirthDate)
export const latestBirthDate = () => {
	const today = new Date();
	today.setFullYear(today.getFullYear() - AGE_MIN);
	return today.toISOString().slice(0, 10);
};
