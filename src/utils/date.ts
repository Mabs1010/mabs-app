/** Parses "DD/MM/YYYY" (also accepts "-" or "." separators). Returns null if invalid. */
export const parseDMY = (input: string): Date | null => {
  const m = input.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m.map(Number);
  const date = new Date(y, mo - 1, d);
  // Reject roll-overs like 31/02/2027
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
};

/** "DD/MM/YYYY" → "YYYY-MM-DD" (the format Postgres DATE columns expect). */
export const dmyToIso = (input: string): string | null => {
  const date = parseDMY(input);
  if (!date) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** Validates "HH:MM" in 24-hour time. */
export const isValidTime = (input: string): boolean => /^([01]?\d|2[0-3]):[0-5]\d$/.test(input.trim());
