export const SERVICE_TYPES = [
  "Inspection",
  "Testing",
  "Calibration",
  "NDT",
  "Lifting Equipment",
  "Pressure Equipment",
] as const;

export type ServiceType = (typeof SERVICE_TYPES)[number];

export const ORDER_STATUSES = [
  "New",
  "Scheduled",
  "In progress",
  "Completed",
  "On hold",
  "Cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const CERTIFICATE_STATUSES = ["Waiting", "Approved", "Issued"] as const;
export type CertificateStatus = (typeof CERTIFICATE_STATUSES)[number];

export const CERTIFICATE_RESULTS = ["Pending", "Satisfactory", "Unsatisfactory"] as const;
export type CertificateResult = (typeof CERTIFICATE_RESULTS)[number];

export const QUOTE_STATUSES = ["Draft", "Sent", "Accepted", "Declined", "Expired"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const INVOICE_STATUSES = ["Draft", "Pending", "Paid", "Overdue"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const PAYMENT_STATUSES = ["Received", "Pending", "Failed"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ["Bank transfer", "Cheque", "Card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const CLIENT_STATUSES = ["Active", "On hold"] as const;
export type ClientStatus = (typeof CLIENT_STATUSES)[number];

export const DESK_STATUSES = ["Available", "On assignment", "Off duty"] as const;
export type DeskStatus = (typeof DESK_STATUSES)[number];

export const REGISTER_CATEGORIES = [
  "Lifting gear",
  "Pressure equipment",
  "Calibration",
  "NDT",
] as const;
export type RegisterCategory = (typeof REGISTER_CATEGORIES)[number];

export const REGISTER_STATUSES = ["In service", "Due", "Out of service", "Quarantine"] as const;
export type RegisterStatus = (typeof REGISTER_STATUSES)[number];

export type Client = {
  id: string;
  code: string;
  name: string;
  sector: string;
  city: string;
  contactDesk: string;
  email: string;
  phone: string;
  status: ClientStatus;
  notes: string;
};

export type Desk = {
  id: string;
  code: string;
  role: string;
  discipline: ServiceType;
  base: string;
  status: DeskStatus;
};

export type Order = {
  id: string;
  number: string;
  clientId: string;
  serviceType: ServiceType;
  title: string;
  site: string;
  date: string;
  status: OrderStatus;
  inspectorId: string;
  recordIssue: string;
  notes: string;
};

export type Certificate = {
  id: string;
  number: string;
  orderId: string;
  clientId: string;
  title: string;
  status: CertificateStatus;
  result: CertificateResult;
  method: string;
  openedOn: string;
  approvedOn: string;
  issuedOn: string;
  expiryOn: string;
  verificationCode: string;
};

export type Quote = {
  id: string;
  number: string;
  clientId: string;
  serviceType: ServiceType;
  title: string;
  amountSar: number;
  status: QuoteStatus;
  issuedOn: string;
  validUntil: string;
  notes: string;
};

export type Invoice = {
  id: string;
  number: string;
  clientId: string;
  orderId: string;
  quoteId: string;
  description: string;
  amountSar: number;
  status: InvoiceStatus;
  issuedOn: string;
  dueOn: string;
};

export type Payment = {
  id: string;
  number: string;
  invoiceId: string;
  clientId: string;
  amountSar: number;
  status: PaymentStatus;
  method: PaymentMethod;
  paidOn: string;
  reference: string;
  note: string;
};

export type RegisterItem = {
  id: string;
  code: string;
  category: RegisterCategory;
  asset: string;
  location: string;
  status: RegisterStatus;
  lastCheck: string;
  nextDue: string;
  note: string;
};

export type Settings = {
  compactTables: boolean;
  showSampleBanner: boolean;
};

export type PortalData = {
  clients: Client[];
  desks: Desk[];
  orders: Order[];
  certificates: Certificate[];
  quotes: Quote[];
  invoices: Invoice[];
  payments: Payment[];
  registers: RegisterItem[];
};

export type OrderInput = Omit<Order, "id" | "number">;
export type ClientInput = Omit<Client, "id" | "code">;
export type QuoteInput = Omit<Quote, "id" | "number">;
export type InvoiceInput = Omit<Invoice, "id" | "number">;
export type PaymentInput = Omit<Payment, "id" | "number">;
export type DeskInput = Omit<Desk, "id" | "code">;
