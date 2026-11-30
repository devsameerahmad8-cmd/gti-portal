import { SERVICE_TYPES, type ServiceType } from "@/lib/types";

/**
 * CSV import helpers.
 *
 * Header matching is deliberately tolerant: surrounding whitespace, letter
 * case, spaces/underscores/hyphens and a leading byte-order mark are all
 * ignored, and common aliases are accepted — so "Service Type",
 * "service_type", "serviceType" and "SERVICETYPE" all match the
 * `serviceType` column. (A previous version lower-cased the header row and
 * then compared it against the mixed-case name "serviceType", so the orders
 * import always failed with "Missing columns: serviceType" even when the
 * header was present.)
 */

/** Strip a UTF-8 byte-order mark (Excel-saved CSVs often start with one). */
export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** Quote-aware CSV parser. Trims each field; strips a leading BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const source = stripBom(text);
  const pushField = () => {
    row.push(field.trim());
    field = "";
  };
  const pushRow = () => {
    pushField();
    if (row.some((cell) => cell !== "")) rows.push(row);
    row = [];
  };
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      pushField();
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i++;
      pushRow();
    } else {
      field += char;
    }
  }
  if (field !== "" || row.length > 0) pushRow();
  return rows;
}

/**
 * Canonical form of a header cell: BOM stripped, trimmed, lower-cased, and
 * spaces/underscores/hyphens removed — "Service Type" becomes "servicetype".
 */
export function normalizeHeaderCell(cell: string): string {
  return stripBom(cell).trim().toLowerCase().replace(/[\s_-]+/g, "");
}

/** Canonical aliases accepted for each expected column. */
export const HEADER_ALIASES: Record<string, string[]> = {
  title: ["title", "jobtitle", "ordertitle", "job", "order"],
  client: ["client", "clientname", "customer", "company"],
  serviceType: ["servicetype", "service", "inspectiontype", "servicecategory", "typeofservice"],
  date: ["date", "jobdate", "orderdate", "scheduledate", "inspectiondate"],
  site: ["site", "location", "worksite", "jobsite", "place"],
  name: ["name", "clientname", "company", "client"],
  sector: ["sector", "industry", "business"],
  city: ["city", "town"],
  email: ["email", "emailaddress", "mail"],
  phone: ["phone", "telephone", "mobile", "contactnumber", "phonenumber"],
};

/**
 * Map each expected column name to its position in the header row, using
 * tolerant matching. Names with no matching header are absent from the map.
 */
export function buildHeaderIndex(headers: string[], expected: string[]): Map<string, number> {
  const canonical = headers.map((cell) => normalizeHeaderCell(cell));
  const index = new Map<string, number>();
  for (const name of expected) {
    const accepted = new Set([normalizeHeaderCell(name), ...(HEADER_ALIASES[name] ?? [])]);
    const at = canonical.findIndex((cell) => accepted.has(cell));
    if (at >= 0) index.set(name, at);
  }
  return index;
}

/** Expected column names with no matching header. */
export function missingColumns(headers: string[], expected: string[]): string[] {
  const index = buildHeaderIndex(headers, expected);
  return expected.filter((name) => !index.has(name));
}

/** Cell value for an expected column, "" when the column is absent. */
export function importCell(cells: string[], index: Map<string, number>, name: string): string {
  const at = index.get(name);
  return at === undefined ? "" : cells[at] ?? "";
}

/** Match a service value to a known service type, ignoring case/whitespace. */
export function matchServiceType(value: string): ServiceType | undefined {
  const wanted = value.trim().toLowerCase();
  if (!wanted) return undefined;
  return (SERVICE_TYPES as readonly string[]).find(
    (item) => item.toLowerCase() === wanted,
  ) as ServiceType | undefined;
}
