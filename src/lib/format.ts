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

export const RIYADH_TIME_ZONE = "Asia/Riyadh";
export const VAT_RATE = 0.15;

export function vatSar(netSar: number) {
  return Math.round(netSar * VAT_RATE);
}

export function lineItemsNet(items: { quantity: number; unitPriceSar: number }[]) {
  return items.reduce((sum, item) => sum + item.quantity * item.unitPriceSar, 0);
}

export function monthKey(iso: string) {
  return iso.slice(0, 7);
}

export function monthStart(key: string) {
  return `${key}-01`;
}

export function monthEnd(key: string) {
  const [year, month] = key.split("-").map(Number);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${key}-${String(last).padStart(2, "0")}`;
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string) {
  if (!from || !to) return 0;
  const a = parseIso(from);
  const b = parseIso(to);
  const start = Date.UTC(a.year, a.month - 1, a.day);
  const end = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((end - start) / 86_400_000);
}

export function riyadhTodayIso(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: RIYADH_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function riyadhHour(now = new Date()) {
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: RIYADH_TIME_ZONE,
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
