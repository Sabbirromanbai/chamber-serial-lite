import type { PatientDTO } from "./queue";
import { bn } from "./format";

/** Let patients type Bengali digits too: ১২ -> "12" */
export function normalizeDigits(value: string): string {
  const map: Record<string, string> = {
    "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
    "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
  };
  return value.replace(/[০-৯]/g, (d) => map[d] ?? d);
}

/**
 * If the lookup text is just a serial number (digits only, Bengali digits
 * allowed), return that number. Otherwise return null — the visitor typed
 * a name, not a serial.
 */
export function parseSerialQuery(raw: string): number | null {
  const digits = normalizeDigits(raw).replace(/\s+/g, "");
  if (!/^\d+$/.test(digits)) return null;
  const n = Number(digits);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Partial, case-insensitive name search (Bangla or English) over the
 * patients a visitor may look up — today's waiting list plus whoever is
 * currently in the room. Results come back in serial order.
 */
export function findNameMatches(
  candidates: PatientDTO[],
  rawQuery: string,
): PatientDTO[] {
  const q = normalizeName(rawQuery);
  if (!q) return [];
  return candidates
    .filter((p) => normalizeName(p.name).includes(q))
    .sort((a, b) => a.serial - b.serial);
}

/**
 * Mask a phone number for the public page: only the last 4 digits show,
 * rendered in Bengali digits, e.g. "•••• ১২৩৪" — enough for a patient to
 * recognise her own number among same-name matches, without exposing the
 * full number. Returns null when there is no usable number on file.
 */
export function maskPhone(phone: string | null): string | null {
  if (!phone) return null;
  const digits = normalizeDigits(phone).replace(/\D/g, "");
  if (digits.length < 4) return null;
  return `•••• ${bn(digits.slice(-4))}`;
}
