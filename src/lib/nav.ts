import type { IconName } from "@/components/icons";

export type NavLink = {
  id: string;
  href: string;
  label: string;
  icon: IconName;
};

export type NavGroup = {
  id: string;
  label: string;
  badge: number;
  defaultOpen: boolean;
  items: NavLink[];
};

export const topLinks: NavLink[] = [
  { id: "dashboard", href: "/dashboard", label: "Dashboard", icon: "grid" },
  { id: "ask", href: "/ask", label: "Ask the portal", icon: "spark" },
];

export const navGroups: NavGroup[] = [
  {
    id: "orders",
    label: "Orders & Jobs",
    badge: 7,
    defaultOpen: false,
    items: [
      { id: "orders-list", href: "/orders", label: "Orders list", icon: "clipboard" },
      { id: "orders-board", href: "/orders/board", label: "Job board", icon: "grid" },
      { id: "orders-bookings", href: "/orders/bookings", label: "Visit bookings", icon: "book" },
      { id: "orders-offline", href: "/orders/offline", label: "Offline order", icon: "file" },
      { id: "orders-record", href: "/orders/record-inspection", label: "Record inspection", icon: "seal" },
      { id: "orders-notes", href: "/orders/receive-notes", label: "Receive notes", icon: "file" },
      { id: "orders-calendar", href: "/orders/calendar", label: "Inspector calendar", icon: "desks" },
    ],
  },
  {
    id: "certificates",
    label: "Certificates",
    badge: 7,
    defaultOpen: false,
    items: [
      { id: "cert-field", href: "/certificates/field-reports", label: "Field reports", icon: "clipboard" },
      { id: "cert-create", href: "/certificates/create", label: "Create certificate", icon: "file" },
      { id: "cert-review", href: "/certificates/review", label: "Certificate review", icon: "seal" },
      { id: "cert-cards", href: "/certificates", label: "Certificates & cards", icon: "card" },
      { id: "cert-stickers", href: "/certificates/sticker-stock", label: "Sticker stock", icon: "book" },
      { id: "cert-verify", href: "/certificates/verify-lookup", label: "Verify in portal", icon: "search" },
      { id: "cert-checklists", href: "/certificates/checklists", label: "Checklists", icon: "clipboard" },
    ],
  },
  {
    id: "clients",
    label: "Clients",
    badge: 4,
    defaultOpen: false,
    items: [
      { id: "clients-list", href: "/clients", label: "Client list", icon: "building" },
      { id: "clients-messages", href: "/clients/messages", label: "Messages", icon: "file" },
      { id: "clients-feedback", href: "/clients/feedback", label: "Client feedback", icon: "desks" },
      { id: "clients-notices", href: "/clients/notices", label: "Notices to clients", icon: "invoice" },
    ],
  },
  {
    id: "quotes",
    label: "Quotes",
    badge: 8,
    defaultOpen: false,
    items: [
      { id: "quotes-list", href: "/quotes", label: "Quotations", icon: "file" },
      { id: "quotes-followups", href: "/quotes/follow-ups", label: "Quote follow-ups", icon: "clipboard" },
      { id: "quotes-wonlost", href: "/quotes/won-lost", label: "Quotes won and lost", icon: "chart" },
      { id: "quotes-proforma", href: "/quotes/proforma", label: "Proforma invoices", icon: "invoice" },
      { id: "quotes-catalogue", href: "/quotes/catalogue", label: "Service catalogue", icon: "book" },
      { id: "quotes-social", href: "/quotes/social", label: "Social post", icon: "spark" },
      { id: "quotes-timesheets", href: "/quotes/timesheets", label: "Timesheets", icon: "desks" },
      { id: "quotes-visits", href: "/quotes/visits", label: "My visits", icon: "building" },
    ],
  },
  {
    id: "invoices",
    label: "Invoices",
    badge: 3,
    defaultOpen: false,
    items: [
      { id: "invoices-list", href: "/invoices", label: "Invoices", icon: "invoice" },
      { id: "invoices-to", href: "/invoices/to-invoice", label: "To invoice", icon: "clipboard" },
      { id: "invoices-report", href: "/invoices/report", label: "Invoice report", icon: "chart" },
    ],
  },
  {
    id: "payments",
    label: "Payments",
    badge: 9,
    defaultOpen: false,
    items: [
      { id: "pay-confirm", href: "/payments/confirm", label: "Confirm payments", icon: "seal" },
      { id: "pay-record", href: "/payments/new", label: "Record payment", icon: "card" },
      { id: "pay-received", href: "/payments", label: "Payments received", icon: "card" },
      { id: "pay-reminders", href: "/payments/reminders", label: "Payment reminders", icon: "file" },
      { id: "pay-aging", href: "/payments/aging", label: "Who owes us by age", icon: "chart" },
      { id: "pay-cashflow", href: "/payments/cash-flow", label: "Cash-flow forecast", icon: "chart" },
      { id: "pay-methods", href: "/payments/methods", label: "How clients pay", icon: "card" },
      { id: "pay-statements", href: "/payments/statements", label: "Monthly statements", icon: "invoice" },
      { id: "pay-followups", href: "/payments/follow-ups", label: "Auto follow-ups", icon: "clipboard" },
    ],
  },
  {
    id: "team",
    label: "Team",
    badge: 12,
    defaultOpen: false,
    items: [
      { id: "team-inspectors", href: "/team", label: "Inspectors", icon: "desks" },
      { id: "team-employees", href: "/team/employees", label: "Employees", icon: "desks" },
      { id: "team-salary", href: "/team/salary", label: "Record salary", icon: "invoice" },
      { id: "team-todos", href: "/team/todos", label: "To-dos", icon: "clipboard" },
      { id: "team-leave", href: "/team/leave", label: "Leave", icon: "book" },
      { id: "team-attendance", href: "/team/attendance", label: "Attendance", icon: "grid" },
      { id: "team-petty", href: "/team/petty-cash", label: "Petty cash", icon: "card" },
      { id: "team-travel", href: "/team/travel", label: "Travel log", icon: "building" },
      { id: "team-handover", href: "/team/cash-handover", label: "Cash handover", icon: "card" },
      { id: "team-expense-record", href: "/team/record-expense", label: "Record expense", icon: "file" },
      { id: "team-expenses", href: "/team/expenses", label: "Expenses", icon: "invoice" },
      { id: "team-ledgers", href: "/team/ledgers", label: "Employee ledgers", icon: "book" },
    ],
  },
  {
    id: "registers",
    label: "Registers",
    badge: 8,
    defaultOpen: false,
    items: [
      { id: "reg-calibration", href: "/registers", label: "Equipment calibration", icon: "wrench" },
      { id: "reg-qualifications", href: "/registers/qualifications", label: "Inspector qualifications", icon: "seal" },
      { id: "reg-documents", href: "/registers/documents", label: "Company documents", icon: "file" },
      { id: "reg-methods", href: "/registers/methods", label: "Method statements", icon: "book" },
      { id: "reg-master", href: "/registers/master-list", label: "Master document list", icon: "clipboard" },
      { id: "reg-profile", href: "/registers/company-profile", label: "Company profile", icon: "building" },
      { id: "reg-client-eq", href: "/registers/client-equipment", label: "Client equipment", icon: "wrench" },
      { id: "reg-po", href: "/registers/purchase-orders", label: "Client purchase orders", icon: "invoice" },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    badge: 12,
    defaultOpen: false,
    items: [
      { id: "rep-overview", href: "/reports", label: "Overview", icon: "chart" },
      { id: "rep-technical", href: "/reports/technical", label: "Technical reports", icon: "seal" },
      { id: "rep-settled", href: "/reports/settled", label: "Settled breakdown", icon: "card" },
      { id: "rep-renewals", href: "/reports/renewals", label: "Renewal forecast", icon: "book" },
      { id: "rep-demand", href: "/reports/demand", label: "Demand by month", icon: "chart" },
      { id: "rep-inspectors", href: "/reports/inspectors", label: "Inspector performance", icon: "desks" },
      { id: "rep-drifting", href: "/reports/drifting", label: "Clients drifting away", icon: "building" },
      { id: "rep-winback", href: "/reports/win-back", label: "Win-back clients", icon: "spark" },
      { id: "rep-targets", href: "/reports/targets", label: "Targets", icon: "grid" },
      { id: "rep-incentives", href: "/reports/incentives", label: "Staff incentives", icon: "star" },
      { id: "rep-fixing", href: "/reports/needs-fixing", label: "Needs fixing", icon: "wrench" },
      { id: "rep-quality", href: "/reports/data-quality", label: "Data quality by desk", icon: "clipboard" },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    badge: 2,
    defaultOpen: false,
    items: [
      { id: "tools-load", href: "/tools/load-test", label: "Load-test calculator", icon: "chart" },
      { id: "tools-standards", href: "/tools/standards", label: "Standards reference", icon: "book" },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    badge: 6,
    defaultOpen: false,
    items: [
      { id: "set-main", href: "/settings", label: "Settings", icon: "gear" },
      { id: "set-scope", href: "/settings/scope", label: "Scope and exclusions", icon: "file" },
      { id: "set-price", href: "/settings/price-list", label: "Price-list tools", icon: "invoice" },
      { id: "set-import", href: "/settings/import", label: "Import from Excel", icon: "clipboard" },
      { id: "set-regen", href: "/settings/regenerate", label: "Regenerate certificates", icon: "seal" },
      { id: "set-health", href: "/settings/health", label: "System health and backups", icon: "wrench" },
    ],
  },
];

export function linkPath(href: string) {
  return href.split("?")[0];
}

/** Exact match, or dynamic detail under a list root when no sibling route owns the path. */
export function isNavItemActive(pathname: string, href: string, groupItems: NavLink[] = []) {
  const path = linkPath(href);
  if (pathname === path) return true;
  if (!pathname.startsWith(`${path}/`)) return false;
  const siblings = groupItems.map((item) => linkPath(item.href)).filter((item) => item !== path);
  return !siblings.some((sibling) => pathname === sibling || pathname.startsWith(`${sibling}/`));
}

export function groupHasActive(pathname: string, group: NavGroup) {
  return group.items.some((item) => isNavItemActive(pathname, item.href, group.items));
}
