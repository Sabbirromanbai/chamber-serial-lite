const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

/** Convert Latin digits in a number/string to Bengali digits: 12 -> "১২" */
export function bn(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => BENGALI_DIGITS[Number(d)]);
}

/** Today's date in Dhaka as "YYYY-MM-DD" — the queue's day key. */
export function dhakaToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** A pretty Dhaka date for headers, e.g. "৮ ডিসেম্বর ২০২৬" */
export function dhakaTodayPretty(): string {
  return new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

/** Format an ISO timestamp as a Dhaka clock time with Bengali digits. */
export function formatTime(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}
