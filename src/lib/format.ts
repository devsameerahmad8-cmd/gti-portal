const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function parseIso(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month, day };
}

export function formatDate(iso: string) {
  if (!iso) return "—";
  const { year, month, day } = parseIso(iso);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function formatLong(iso: string) {
  if (!iso) return "—";
  const { year, month, day } = parseIso(iso);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return `${WEEKDAYS[utc.getUTCDay()]}, ${day} ${MONTHS_LONG[month - 1]} ${year}`;
}

export function formatMonth(iso: string) {
  const { year, month } = parseIso(iso);
  return `${MONTHS[month - 1]} ${year}`;
}

export function formatDay(iso: string) {
  const { month, day } = parseIso(iso);
  return `${day} ${MONTHS[month - 1]}`;
}

export function addDays(iso: string, days: number) {
  const { year, month, day } = parseIso(iso);
  const utc = new Date(Date.UTC(year, month - 1, day));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

export function addYears(iso: string, years: number) {
  const { year, month, day } = parseIso(iso);
  return `${year + years}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatSar(amount: number) {
  const formatted = new Intl.NumberFormat("en-GB", {
    maximumFractionDigits: 0,
  }).format(amount);
  return `SAR ${formatted}`;
}

export function karachiTodayIso(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function karachiHour(now = new Date()) {
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Karachi",
      hour: "numeric",
      hourCycle: "h23",
    }).format(now),
  );
}

export function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function inDateRange(iso: string, from: string, to: string) {
  if (!iso) return false;
  if (from && iso < from) return false;
  if (to && iso > to) return false;
  return true;
}

export function includesQuery(query: string, values: string[]) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return values.some((value) => value.toLowerCase().includes(needle));
}

export function nextCode(prefix: string, numbers: string[], floor: number) {
  const max = numbers.reduce((highest, number) => {
    const value = Number(number.split("-").pop());
    return Number.isFinite(value) ? Math.max(highest, value) : highest;
  }, floor);
  return `${prefix}-${max + 1}`;
}
