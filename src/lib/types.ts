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

export const CERTIFICATE_STATUSES = ["Waiting", "Approved", "Issued", "Rejected"] as const;
export type CertificateStatus = (typeof CERTIFICATE_STATUSES)[number];

export const CERTIFICATE_RESULTS = ["Pending", "Satisfactory", "Unsatisfactory"] as const;
export type CertificateResult = (typeof CERTIFICATE_RESULTS)[number];

export const QUOTE_STATUSES = ["Draft", "Sent", "Accepted", "Declined", "Expired"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const INVOICE_STATUSES = ["Draft", "Pending", "Paid", "Overdue"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const PAYMENT_STATUSES = ["Received", "Pending", "Failed", "Void"] as const;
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

export type LineItem = {
  id: string;
  description: string;
  quantity: number;
  unitPriceSar: number;
};

export type Client = {
  id: string;
  code: string;
  name: string;
  sector: string;
  city: string;
  contactDesk: string;
  contactPerson: string;
  address: string;
  vatNumber: string;
  crNumber: string;
  creditLimitSar: number;
  paymentTermsDays: number;
  ownerDeskId: string;
  email: string;
  phone: string;
  status: ClientStatus;
  notes: string;
};

export type DeskQualification = {
  id: string;
  name: string;
  expiresOn: string;
};

export type Desk = {
  id: string;
  code: string;
  role: string;
  discipline: ServiceType;
  base: string;
  status: DeskStatus;
  personName: string;
  phone: string;
  iqama: string;
  qualifications: DeskQualification[];
};

export type Order = {
  id: string;
  number: string;
  clientId: string;
  quoteId: string;
  serviceType: ServiceType;
  title: string;
  site: string;
  date: string;
  status: OrderStatus;
  inspectorId: string;
  recordIssue: string;
  notes: string;
};

export type InspectionRecord = {
  id: string;
  orderId: string;
  clientId: string;
  deskId: string;
  date: string;
  result: CertificateResult;
  readings: string;
  measurements: string;
  photos: string[];
  signature: string;
  notes: string;
};

export type StickerStockItem = {
  id: string;
  item: string;
  unit: string;
  quantity: number;
  reorderPoint: number;
};

export type AttendanceRecord = {
  id: string;
  deskId: string;
  date: string;
  status: "Present" | "Absent" | "Leave" | "Off duty";
};

export type Certificate = {
  id: string;
  number: string;
  orderId: string;
  inspectionId: string;
  clientId: string;
  title: string;
  status: CertificateStatus;
  result: CertificateResult;
  rejectionNote: string;
  method: string;
  openedOn: string;
  approvedOn: string;
  issuedOn: string;
  expiryOn: string;
  verificationCode: string;
  version: number;
};

export const EXPENSE_CATEGORIES = [
  "Travel",
  "Site supplies",
  "Meals",
  "Tools",
  "Other",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const SALARY_STATUSES = ["Draft", "Recorded", "Paid"] as const;
export type SalaryStatus = (typeof SALARY_STATUSES)[number];

export const LEAVE_STATUSES = ["Pending", "Approved", "Declined"] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export const MESSAGE_STATUSES = ["Draft", "Sent"] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export type Expense = {
  id: string;
  number: string;
  deskId: string;
  category: ExpenseCategory;
  amountSar: number;
  date: string;
  note: string;
};

export type SalaryRecord = {
  id: string;
  number: string;
  deskId: string;
  month: string;
  amountSar: number;
  status: SalaryStatus;
  note: string;
};

export type DeskMessage = {
  id: string;
  clientId: string;
  subject: string;
  body: string;
  status: MessageStatus;
  sentOn: string;
};

export type ClientFeedback = {
  id: string;
  clientId: string;
  rating: number;
  comment: string;
  recordedOn: string;
  status: "New" | "Reviewed";
};

export type SocialPost = {
  id: string;
  title: string;
  body: string;
  status: "Draft" | "Posted";
  createdOn: string;
};

export type AutoFollowUp = {
  id: string;
  invoiceId: string;
  clientId: string;
  nextOn: string;
  channel: "Email" | "Phone" | "Portal note";
  status: "Scheduled" | "Sent" | "Paused";
  note: string;
};

export type LeaveRecord = {
  id: string;
  deskId: string;
  from: string;
  to: string;
  reason: string;
  status: LeaveStatus;
};

export type PettyCashLine = {
  id: string;
  number: string;
  deskId: string;
  direction: "In" | "Out";
  amountSar: number;
  date: string;
  note: string;
};

export type CashHandover = {
  id: string;
  number: string;
  fromDeskId: string;
  toDeskId: string;
  amountSar: number;
  date: string;
  status: "Pending" | "Accepted";
  note: string;
};

export type StaffIncentive = {
  id: string;
  deskId: string;
  month: string;
  amountSar: number;
  reason: string;
  status: "Proposed" | "Approved";
};

export type Quote = {
  id: string;
  number: string;
  clientId: string;
  serviceType: ServiceType;
  title: string;
  amountSar: number;
  lineItems: LineItem[];
  vatNumber: string;
  zatcaUuid: string;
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
  lineItems: LineItem[];
  vatNumber: string;
  zatcaUuid: string;
  sentStatus: "Not sent" | "Sent (sample)";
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
  inspectionRecords: InspectionRecord[];
  stickerStock: StickerStockItem[];
  attendance: AttendanceRecord[];
  quotes: Quote[];
  invoices: Invoice[];
  payments: Payment[];
  registers: RegisterItem[];
  expenses: Expense[];
  salaries: SalaryRecord[];
  messages: DeskMessage[];
  feedback: ClientFeedback[];
  socialPosts: SocialPost[];
  followUps: AutoFollowUp[];
  leave: LeaveRecord[];
  pettyCash: PettyCashLine[];
  cashHandovers: CashHandover[];
  incentives: StaffIncentive[];
};

export type OrderInput = Omit<Order, "id" | "number">;
export type InspectionInput = Omit<InspectionRecord, "id">;
export type StickerStockInput = Omit<StickerStockItem, "id">;
export type AttendanceInput = Omit<AttendanceRecord, "id">;
export type RegisterInput = Omit<RegisterItem, "id" | "code">;
export type ClientInput = Omit<Client, "id" | "code">;
export type QuoteInput = Omit<Quote, "id" | "number">;
export type InvoiceInput = Omit<Invoice, "id" | "number">;
export type PaymentInput = Omit<Payment, "id" | "number">;
export type DeskInput = Omit<Desk, "id" | "code">;
export type ExpenseInput = Omit<Expense, "id" | "number">;
export type SalaryInput = Omit<SalaryRecord, "id" | "number">;
export type MessageInput = Omit<DeskMessage, "id">;
export type FeedbackInput = Omit<ClientFeedback, "id">;
export type SocialPostInput = Omit<SocialPost, "id">;
export type FollowUpInput = Omit<AutoFollowUp, "id">;
export type LeaveInput = Omit<LeaveRecord, "id">;
export type PettyCashInput = Omit<PettyCashLine, "id" | "number">;
export type CashHandoverInput = Omit<CashHandover, "id" | "number">;
export type IncentiveInput = Omit<StaffIncentive, "id">;
