export const rollNumberPattern = /^[A-Z]{2,5}\d{6}$/;
// Spaces, dashes and letter case are typing differences. Anything beyond that is kept for a lecturer to correct.
export function normalizeRollNumber(value: string) {
  const typed = value.normalize("NFKC").trim().toUpperCase();
  const compact = typed.replace(/[^A-Z0-9]/g, "");
  return rollNumberPattern.test(compact) ? compact : typed;
}
export const isStandardRollNumber = (value: string) => rollNumberPattern.test(normalizeRollNumber(value));
