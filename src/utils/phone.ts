/**
 * Normalises what a user types into a Ghana number in E.164 form (+233XXXXXXXXX).
 * Accepts "024 123 4567", "0241234567", "241234567", "233241234567", "+233241234567".
 * Returns null when the input cannot be a valid Ghana mobile number.
 */
export const normalizeGhanaPhone = (input: string): string | null => {
  let digits = input.replace(/[^\d]/g, '');
  if (digits.startsWith('233')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return /^\d{9}$/.test(digits) ? `+233${digits}` : null;
};
