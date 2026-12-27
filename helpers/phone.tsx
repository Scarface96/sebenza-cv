// Shared (frontend + backend) phone helpers for South African numbers.

/** Returns digits in international form (e.g. 27821234567) or null if it can't be a phone number. */
function normalize(raw: string): string | null {
  let digits = raw.replace(/[^0-9]/g, "");
  if (raw.trim().startsWith("00")) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith("0")) digits = "27" + digits.slice(1);
  if (digits.length === 9 && !digits.startsWith("0")) digits = "27" + digits;
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

/** True when two numbers are the same subscriber (compares the last 9 digits). */
function matches(a: string, b: string): boolean {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return false;
  return na.slice(-9) === nb.slice(-9);
}

/** wa.me link for a number, with an optional pre-filled message. */
function whatsappLink(raw: string, message?: string): string | null {
  const n = normalize(raw);
  if (!n) return null;
  return `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export const phone = { normalize, matches, whatsappLink };