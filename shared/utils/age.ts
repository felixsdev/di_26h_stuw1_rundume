// Age in full years from a birth date "YYYY-MM-DD", on today's date in
// ACTIVITY_TIMEZONE (the API decides, so every viewer sees the same age).
// Comparing "MM-DD" strings works since both have leading zeros
//   ageFromBirthDate("1997-05-03", "2026-11-23")  // 29
export const ageFromBirthDate = (
	birthDate: string,
	today = zurichDateKey(new Date().toISOString()),
) => {
	const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
	return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
};
