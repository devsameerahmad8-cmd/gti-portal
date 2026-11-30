"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { addDays, addYears, riyadhTodayIso, nextCode } from "@/lib/format";
import { ensureFirebaseAuth, getFirebase, isFirebaseConfigured, type FirebaseClients } from "@/lib/firebase";
import { loadBooksFromFirestore, saveBooksToFirestore } from "@/lib/firestore-books";
import { receivedForInvoice } from "@/lib/lookups";
import { buildSeed, DEFAULT_SETTINGS, SEED_DESK_PEOPLE } from "@/lib/seed";
import type {
  AttendanceInput,
  CashHandoverInput,
  CertificateResult,
  ClientInput,
  DeskInput,
  ExpenseInput,
  FeedbackInput,
  FollowUpInput,
  IncentiveInput,
  InspectionInput,
  InvoiceInput,
  InvoiceStatus,
  LeaveInput,
  LeaveStatus,
  MessageInput,
  OrderInput,
  PaymentInput,
  PettyCashInput,
  PortalData,
  QuoteInput,
  RegisterInput,
  RegisterStatus,
  SalaryInput,
  Settings,
  SocialPostInput,
  StickerStockInput,
} from "@/lib/types";

const STORAGE_KEY = "gti-portal-books-v3";

type SavedBooks = {
  version: 3;
  data: PortalData;
  settings: Settings;
};

type PortalContextValue = {
  data: PortalData;
  settings: Settings;
  /** Where the books live: "off" = browser-local only (no Firebase config), "ready" = Firestore. */
  cloud: "off" | "loading" | "ready" | "error";
  updateSettings: (patch: Partial<Settings>) => void;
  resetBooks: () => void;
  addClient: (input: ClientInput) => string;
  updateClient: (id: string, input: ClientInput) => void;
  deleteClient: (id: string) => void;
  addOrder: (input: OrderInput) => string;
  updateOrder: (id: string, input: OrderInput) => void;
  deleteOrder: (id: string) => void;
  convertQuoteToOrder: (quoteId: string) => string | null;
  convertOrderToInvoice: (orderId: string) => string | null;
  addQuote: (input: QuoteInput) => string;
  updateQuote: (id: string, input: QuoteInput) => void;
  deleteQuote: (id: string) => void;
  addInvoice: (input: InvoiceInput) => string;
  updateInvoice: (id: string, input: InvoiceInput) => void;
  deleteInvoice: (id: string) => void;
  addPayment: (input: PaymentInput) => string;
  updatePayment: (id: string, input: PaymentInput) => void;
  updatePaymentStatus: (id: string, status: PaymentInput["status"]) => void;
  voidPayment: (id: string) => void;
  deletePayment: (id: string) => void;
  addDesk: (input: DeskInput) => string;
  updateDesk: (id: string, input: DeskInput) => void;
  deleteDesk: (id: string) => void;
  addInspectionRecord: (input: InspectionInput) => string;
  deleteInspectionRecord: (id: string) => void;
  raiseCertificate: (orderId: string, method?: string) => string | null;
  setCertificateResult: (id: string, result: CertificateResult) => void;
  approveCertificate: (id: string) => void;
  rejectCertificate: (id: string, note: string) => void;
  returnCertificateToWaiting: (id: string) => void;
  deleteCertificate: (id: string) => void;
  issueCertificate: (id: string) => string | null;
  regenerateCertificate: (id: string) => string | null;
  updateRegister: (id: string, input: RegisterInput) => void;
  addRegister: (input: RegisterInput) => string;
  deleteRegister: (id: string) => void;
  updateRegisterStatus: (id: string, status: RegisterStatus) => void;
  updateStickerStock: (id: string, quantity: number) => void;
  addStickerStock: (input: StickerStockInput) => string;
  addAttendance: (input: AttendanceInput) => string;
  addExpense: (input: ExpenseInput) => string;
  deleteExpense: (id: string) => void;
  addSalary: (input: SalaryInput) => string;
  deleteSalary: (id: string) => void;
  addMessage: (input: MessageInput) => string;
  sendMessage: (id: string) => void;
  addFeedback: (input: FeedbackInput) => string;
  reviewFeedback: (id: string) => void;
  addSocialPost: (input: SocialPostInput) => string;
  publishSocialPost: (id: string) => void;
  addFollowUp: (input: FollowUpInput) => string;
  markFollowUpSent: (id: string) => void;
  deleteFollowUp: (id: string) => void;
  addLeave: (input: LeaveInput) => string;
  setLeaveStatus: (id: string, status: LeaveStatus) => void;
  deleteLeave: (id: string) => void;
  addPettyCash: (input: PettyCashInput) => string;
  addCashHandover: (input: CashHandoverInput) => string;
  acceptCashHandover: (id: string) => void;
  addIncentive: (input: IncentiveInput) => string;
  approveIncentive: (id: string) => void;
  deleteIncentive: (id: string) => void;
};

const PortalContext = createContext<PortalContextValue | null>(null);

function emptyDeskBooks(): Pick<
  PortalData,
  | "expenses"
  | "salaries"
  | "messages"
  | "feedback"
  | "socialPosts"
  | "followUps"
  | "leave"
  | "pettyCash"
  | "cashHandovers"
  | "incentives"
> {
  return {
    expenses: [],
    salaries: [],
    messages: [],
    feedback: [],
    socialPosts: [],
    followUps: [],
    leave: [],
    pettyCash: [],
    cashHandovers: [],
    incentives: [],
  };
}

function settleInvoice(data: PortalData, invoiceId: string): PortalData {
  if (!invoiceId) return data;
  const invoice = data.invoices.find((item) => item.id === invoiceId);
  if (!invoice || invoice.status === "Draft") return data;
  const received = receivedForInvoice(data, invoiceId);
  let status = invoice.status;
  if (received >= invoice.amountSar) status = "Paid";
  else if (invoice.status === "Paid") status = invoice.dueOn < riyadhTodayIso() ? "Overdue" : "Pending";
  if (status === invoice.status) return data;
  return {
    ...data,
    invoices: data.invoices.map((item) => (item.id === invoiceId ? { ...item, status } : item)),
  };
}

function isPortalData(value: unknown): value is PortalData {
  if (!value || typeof value !== "object") return false;
  const record = value as PortalData;
  return (
    Array.isArray(record.clients) &&
    Array.isArray(record.orders) &&
    Array.isArray(record.certificates) &&
    Array.isArray(record.invoices)
  );
}

function normalizeData(raw: PortalData): PortalData {
  const extras = emptyDeskBooks();
  return {
    ...extras,
    ...raw,
    expenses: raw.expenses ?? extras.expenses,
    salaries: raw.salaries ?? extras.salaries,
    messages: raw.messages ?? extras.messages,
    feedback: raw.feedback ?? extras.feedback,
    socialPosts: raw.socialPosts ?? extras.socialPosts,
    followUps: raw.followUps ?? extras.followUps,
    leave: raw.leave ?? extras.leave,
    pettyCash: raw.pettyCash ?? extras.pettyCash,
    cashHandovers: raw.cashHandovers ?? extras.cashHandovers,
    incentives: raw.incentives ?? extras.incentives,
    inspectionRecords: raw.inspectionRecords ?? [],
    stickerStock: raw.stickerStock ?? [],
    attendance: raw.attendance ?? [],
    clients: (raw.clients ?? []).map((client) => ({
      ...client,
      contactPerson: client.contactPerson ?? "",
      address: client.address ?? "",
      vatNumber: client.vatNumber ?? "",
      crNumber: client.crNumber ?? "",
      creditLimitSar: client.creditLimitSar ?? 0,
      paymentTermsDays: client.paymentTermsDays ?? 30,
      ownerDeskId: client.ownerDeskId ?? "",
    })),
    desks: (raw.desks ?? []).map((desk) => {
      // Backfill the sample person for the six seed desks when a book saved
      // before person data existed has none. Only fills fields that are
      // empty, so a name, phone, Iqama or qualification list the user has
      // set is never overwritten.
      const seedPerson = SEED_DESK_PEOPLE[desk.id];
      const hasPerson = Boolean(desk.personName);
      const qualifications = desk.qualifications ?? [];
      return {
        ...desk,
        personName: desk.personName ?? "",
        phone: desk.phone ?? "",
        iqama: desk.iqama ?? "",
        qualifications,
        ...(hasPerson
          ? {}
          : {
              personName: seedPerson?.personName ?? "",
              phone: desk.phone || seedPerson?.phone || "",
              iqama: desk.iqama || seedPerson?.iqama || "",
              qualifications: qualifications.length > 0 ? qualifications : seedPerson?.qualifications ?? [],
            }),
      };
    }),
    orders: (raw.orders ?? []).map((order) => ({ ...order, quoteId: order.quoteId ?? "" })),
    certificates: (raw.certificates ?? []).map((certificate) => ({
      ...certificate,
      version: certificate.version ?? 1,
      inspectionId: certificate.inspectionId ?? "",
      rejectionNote: certificate.rejectionNote ?? "",
    })),
    quotes: (raw.quotes ?? []).map((quote) => ({
      ...quote,
      lineItems: quote.lineItems ?? [],
      vatNumber: quote.vatNumber ?? "",
      zatcaUuid: quote.zatcaUuid ?? "",
    })),
    invoices: (raw.invoices ?? []).map((invoice) => ({
      ...invoice,
      lineItems: invoice.lineItems ?? [],
      vatNumber: invoice.vatNumber ?? "",
      zatcaUuid: invoice.zatcaUuid ?? "",
      sentStatus: invoice.sentStatus ?? "Not sent",
    })),
  };
}

/** An invoice may only read Paid when receipts actually cover it. */
function coerceInvoiceStatus(
  data: PortalData,
  input: { status: InvoiceStatus; amountSar: number; dueOn: string },
  invoiceId: string,
): InvoiceStatus {
  if (input.status !== "Paid") return input.status;
  const received = receivedForInvoice(data, invoiceId);
  if (received >= input.amountSar) return "Paid";
  return input.dueOn < riyadhTodayIso() ? "Overdue" : "Pending";
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PortalData>(() => buildSeed());
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [cloud, setCloud] = useState<"off" | "loading" | "ready" | "error">("off");
  const cloudRef = useRef<FirebaseClients | null>(null);
  // JSON of the books as last written to Firestore — the write-through
  // effect skips a save when nothing changed (avoids a loop on load).
  const lastSavedRef = useRef("");

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      void (async () => {
        // Browser-local books, if any — the fallback, and the migration
        // source the first time Firebase is switched on.
        let localData: PortalData | null = null;
        let localSettings: Settings = DEFAULT_SETTINGS;
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem("gti-portal-books-v1");
          if (raw) {
            const saved = JSON.parse(raw) as { version?: number; data: PortalData; settings: Settings };
            if ((saved.version === 1 || saved.version === 2 || saved.version === 3) && isPortalData(saved.data)) {
              localData = normalizeData(saved.data);
              localSettings = { ...DEFAULT_SETTINGS, ...saved.settings };
            }
          }
        } catch {
          localData = null;
        }

        if (isFirebaseConfigured()) {
          setCloud("loading");
          try {
            const fb = getFirebase();
            if (!fb) throw new Error("Firebase config missing");
            cloudRef.current = fb;
            // Anonymous sign-in satisfies the auth-only Firestore rules.
            await ensureFirebaseAuth(fb.auth);
            const cloudBooks = await loadBooksFromFirestore(fb.db);
            if (cancelled) return;
            if (cloudBooks.seeded && cloudBooks.data) {
              const nextData = normalizeData(cloudBooks.data);
              const nextSettings = { ...DEFAULT_SETTINGS, ...(cloudBooks.settings ?? {}) };
              lastSavedRef.current = JSON.stringify({ data: nextData, settings: nextSettings });
              setData(nextData);
              setSettings(nextSettings);
            } else if (localData) {
              // First run with Firebase: migrate this browser's books.
              lastSavedRef.current = JSON.stringify({ data: localData, settings: localSettings });
              setData(localData);
              setSettings(localSettings);
              await saveBooksToFirestore(fb.db, localData, localSettings);
            } else {
              // First run anywhere: seed the sample books into Firestore.
              const seed = buildSeed();
              lastSavedRef.current = JSON.stringify({ data: seed, settings: DEFAULT_SETTINGS });
              setData(seed);
              setSettings(DEFAULT_SETTINGS);
              await saveBooksToFirestore(fb.db, seed, DEFAULT_SETTINGS);
            }
            if (cancelled) return;
            setCloud("ready");
          } catch (error) {
            // Never break the portal because the cloud is unreachable or
            // the rules reject the session — fall back to local books.
            console.error("GTI portal: Firestore unavailable, using browser-local books.", error);
            cloudRef.current = null;
            if (localData) {
              setData(localData);
              setSettings(localSettings);
            }
            if (!cancelled) setCloud("error");
          }
        } else if (localData) {
          setData(localData);
          setSettings(localSettings);
        }
        if (!cancelled) setHydrated(true);
      })();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: SavedBooks = { version: 3, data, settings };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [data, settings, hydrated]);

  // Write-through to Firestore (debounced) once the cloud is ready.
  useEffect(() => {
    if (!hydrated || cloud !== "ready" || !cloudRef.current) return;
    const payload = JSON.stringify({ data, settings });
    if (payload === lastSavedRef.current) return;
    const timer = window.setTimeout(() => {
      const fb = cloudRef.current;
      if (!fb) return;
      lastSavedRef.current = payload;
      void saveBooksToFirestore(fb.db, data, settings).catch((error) => {
        console.error("GTI portal: failed to save books to Firestore.", error);
        lastSavedRef.current = "";
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [data, settings, hydrated, cloud]);

  const api = useMemo<PortalContextValue>(() => {
    return {
      data,
      settings,
      cloud,
      updateSettings(patch) {
        setSettings((current) => ({ ...current, ...patch }));
      },
      resetBooks() {
        setData(buildSeed());
        setSettings(DEFAULT_SETTINGS);
      },
      addClient(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          clients: [
            { ...input, id, code: nextCode("GTI-C", current.clients.map((client) => client.code), 1000) },
            ...current.clients,
          ],
        }));
        return id;
      },
      updateClient(id, input) {
        setData((current) => ({
          ...current,
          clients: current.clients.map((client) => (client.id === id ? { ...client, ...input } : client)),
        }));
      },
      deleteClient(id) {
        setData((current) => ({ ...current, clients: current.clients.filter((client) => client.id !== id) }));
      },
      addOrder(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          orders: [
            { ...input, id, number: nextCode("GTI-JOB", current.orders.map((order) => order.number), 3100) },
            ...current.orders,
          ],
        }));
        return id;
      },
      updateOrder(id, input) {
        setData((current) => ({
          ...current,
          orders: current.orders.map((order) => (order.id === id ? { ...order, ...input } : order)),
        }));
      },
      deleteOrder(id) {
        setData((current) => ({ ...current, orders: current.orders.filter((order) => order.id !== id) }));
      },
      convertQuoteToOrder(quoteId) {
        const quote = data.quotes.find((item) => item.id === quoteId);
        if (!quote || quote.status !== "Accepted") return null;
        if (data.orders.some((order) => order.quoteId === quoteId)) {
          return data.orders.find((order) => order.quoteId === quoteId)?.id ?? null;
        }
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          orders: [
            {
              id,
              number: nextCode("GTI-JOB", current.orders.map((order) => order.number), 3100),
              clientId: quote.clientId,
              quoteId: quote.id,
              serviceType: quote.serviceType,
              title: quote.title,
              site: "Sample site — to confirm",
              date: riyadhTodayIso(),
              status: "New",
              inspectorId:
                current.desks.find((desk) => desk.discipline === quote.serviceType)?.id ?? current.desks[0]?.id ?? "",
              recordIssue: "",
              notes: `Converted from accepted quote ${quote.number}.`,
            },
            ...current.orders,
          ],
        }));
        return id;
      },
      convertOrderToInvoice(orderId) {
        const order = data.orders.find((item) => item.id === orderId);
        if (!order || order.status !== "Completed") return null;
        if (data.invoices.some((invoice) => invoice.orderId === orderId && invoice.status !== "Draft")) {
          return data.invoices.find((invoice) => invoice.orderId === orderId)?.id ?? null;
        }
        const quote = order.quoteId ? data.quotes.find((item) => item.id === order.quoteId) : undefined;
        const id = crypto.randomUUID();
        const today = riyadhTodayIso();
        setData((current) => ({
          ...current,
          invoices: [
            {
              id,
              number: nextCode("GTI-INV", current.invoices.map((invoice) => invoice.number), 6100),
              clientId: order.clientId,
              orderId: order.id,
              quoteId: order.quoteId,
              description: order.title,
              amountSar: quote?.amountSar ?? 0,
              lineItems: quote?.lineItems ?? [],
              vatNumber: "300000000000003",
              zatcaUuid: crypto.randomUUID(),
              sentStatus: "Not sent",
              status: "Draft",
              issuedOn: today,
              dueOn: addDays(today, 14),
            },
            ...current.invoices,
          ],
        }));
        return id;
      },
      addQuote(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          quotes: [
            { ...input, id, number: nextCode("GTI-QT", current.quotes.map((quote) => quote.number), 5100) },
            ...current.quotes,
          ],
        }));
        return id;
      },
      updateQuote(id, input) {
        setData((current) => ({
          ...current,
          quotes: current.quotes.map((quote) => (quote.id === id ? { ...quote, ...input } : quote)),
        }));
      },
      deleteQuote(id) {
        setData((current) => ({ ...current, quotes: current.quotes.filter((quote) => quote.id !== id) }));
      },
      addInvoice(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          invoices: [
            {
              ...input,
              id,
              number: nextCode("GTI-INV", current.invoices.map((invoice) => invoice.number), 6100),
              status: coerceInvoiceStatus(current, input, id),
            },
            ...current.invoices,
          ],
        }));
        return id;
      },
      updateInvoice(id, input) {
        setData((current) => ({
          ...current,
          invoices: current.invoices.map((invoice) =>
            invoice.id === id
              ? { ...invoice, ...input, status: coerceInvoiceStatus(current, input, id) }
              : invoice,
          ),
        }));
      },
      deleteInvoice(id) {
        setData((current) => ({ ...current, invoices: current.invoices.filter((invoice) => invoice.id !== id) }));
      },
      addPayment(input) {
        const id = crypto.randomUUID();
        setData((current) => {
          const next: PortalData = {
            ...current,
            payments: [
              { ...input, id, number: nextCode("GTI-PAY", current.payments.map((payment) => payment.number), 7100) },
              ...current.payments,
            ],
          };
          return settleInvoice(next, input.invoiceId);
        });
        return id;
      },
      updatePaymentStatus(id, status) {
        setData((current) => {
          const payment = current.payments.find((item) => item.id === id);
          if (!payment) return current;
          const next: PortalData = {
            ...current,
            payments: current.payments.map((item) => (item.id === id ? { ...item, status } : item)),
          };
          return settleInvoice(next, payment.invoiceId);
        });
      },
      updatePayment(id, input) {
        setData((current) => {
          const payment = current.payments.find((item) => item.id === id);
          if (!payment) return current;
          const next: PortalData = {
            ...current,
            payments: current.payments.map((item) => (item.id === id ? { ...item, ...input } : item)),
          };
          return settleInvoice(next, input.invoiceId);
        });
      },
      voidPayment(id) {
        setData((current) => {
          const payment = current.payments.find((item) => item.id === id);
          if (!payment || payment.status === "Void") return current;
          const next: PortalData = {
            ...current,
            payments: current.payments.map((item) => (item.id === id ? { ...item, status: "Void" as const } : item)),
          };
          return settleInvoice(next, payment.invoiceId);
        });
      },
      deletePayment(id) {
        setData((current) => {
          const payment = current.payments.find((item) => item.id === id);
          const next: PortalData = {
            ...current,
            payments: current.payments.filter((item) => item.id !== id),
          };
          return payment ? settleInvoice(next, payment.invoiceId) : next;
        });
      },
      addDesk(input) {
        const id = crypto.randomUUID();
        const max = data.desks.reduce((highest, desk) => {
          const value = Number(desk.code.split("-").pop());
          return Number.isFinite(value) ? Math.max(highest, value) : highest;
        }, 0);
        const code = `GTI-D-${String(max + 1).padStart(2, "0")}`;
        setData((current) => {
          if (current.desks.some((desk) => desk.id === id)) return current;
          return { ...current, desks: [...current.desks, { ...input, id, code }] };
        });
        return id;
      },
      updateDesk(id, input) {
        setData((current) => ({
          ...current,
          desks: current.desks.map((desk) => (desk.id === id ? { ...desk, ...input } : desk)),
        }));
      },
      deleteDesk(id) {
        setData((current) => ({ ...current, desks: current.desks.filter((desk) => desk.id !== id) }));
      },
      addInspectionRecord(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          inspectionRecords: [{ ...input, id }, ...current.inspectionRecords],
        }));
        return id;
      },
      deleteInspectionRecord(id) {
        setData((current) => ({
          ...current,
          inspectionRecords: current.inspectionRecords.filter((record) => record.id !== id),
        }));
      },
      raiseCertificate(orderId, method) {
        const order = data.orders.find((item) => item.id === orderId);
        if (!order || data.certificates.some((certificate) => certificate.orderId === orderId)) return null;
        const id = crypto.randomUUID();
        const number = nextCode(
          "GTI-CRT",
          data.certificates.map((certificate) => certificate.number.replace(/-R\d+$/, "")),
          4100,
        );
        const serial = number.split("-").pop() ?? "0000";
        const openedOn = riyadhTodayIso();
        const inspection = [...data.inspectionRecords]
          .filter((record) => record.orderId === orderId)
          .sort((a, b) => b.date.localeCompare(a.date))[0];
        setData((current) => {
          if (current.certificates.some((certificate) => certificate.id === id || certificate.orderId === orderId)) {
            return current;
          }
          return {
            ...current,
            certificates: [
              {
                id,
                number,
                orderId,
                inspectionId: inspection?.id ?? "",
                clientId: order.clientId,
                title: order.title,
                status: "Waiting",
                result: inspection && inspection.result !== "Pending" ? inspection.result : "Pending",
                rejectionNote: "",
                method: method ?? order.serviceType,
                openedOn,
                approvedOn: "",
                issuedOn: "",
                expiryOn: "",
                verificationCode: `GTI-V-${serial}`,
                version: 1,
              },
              ...current.certificates,
            ],
          };
        });
        return id;
      },
      setCertificateResult(id, result) {
        setData((current) => ({
          ...current,
          certificates: current.certificates.map((certificate) =>
            certificate.id === id ? { ...certificate, result } : certificate,
          ),
        }));
      },
      approveCertificate(id) {
        setData((current) => ({
          ...current,
          certificates: current.certificates.map((certificate) =>
            certificate.id === id && certificate.status === "Waiting"
              ? { ...certificate, status: "Approved", approvedOn: riyadhTodayIso() }
              : certificate,
          ),
        }));
      },
      rejectCertificate(id, note) {
        setData((current) => ({
          ...current,
          certificates: current.certificates.map((certificate) =>
            certificate.id === id && certificate.status === "Waiting"
              ? { ...certificate, status: "Rejected", rejectionNote: note }
              : certificate,
          ),
        }));
      },
      returnCertificateToWaiting(id) {
        setData((current) => ({
          ...current,
          certificates: current.certificates.map((certificate) =>
            certificate.id === id && certificate.status === "Rejected"
              ? { ...certificate, status: "Waiting", result: "Pending", rejectionNote: "", openedOn: riyadhTodayIso() }
              : certificate,
          ),
        }));
      },
      deleteCertificate(id) {
        setData((current) => ({
          ...current,
          certificates: current.certificates.filter((certificate) => certificate.id !== id),
        }));
      },
      issueCertificate(id) {
        const certificate = data.certificates.find((item) => item.id === id);
        if (!certificate) return "This certificate is not in the register.";
        if (certificate.status !== "Approved") return "Approve the certificate before it is issued.";
        if (certificate.result === "Pending") return "Set a result before the certificate is issued.";
        const issuedOn = riyadhTodayIso();
        setData((current) => ({
          ...current,
          certificates: current.certificates.map((item) =>
            item.id === id && item.status === "Approved"
              ? { ...item, status: "Issued", issuedOn, expiryOn: addYears(issuedOn, 1) }
              : item,
          ),
        }));
        return null;
      },
      regenerateCertificate(id) {
        const certificate = data.certificates.find((item) => item.id === id);
        if (!certificate) return null;
        const version = (certificate.version ?? 1) + 1;
        const base = certificate.number.replace(/-R\d+$/, "");
        const number = `${base}-R${version}`;
        const serial = base.split("-").pop() ?? "0000";
        const openedOn = riyadhTodayIso();
        setData((current) => ({
          ...current,
          certificates: current.certificates.map((item) =>
            item.id === id
              ? {
                  ...item,
                  number,
                  version,
                  status: "Waiting",
                  result: "Pending",
                  rejectionNote: "",
                  openedOn,
                  approvedOn: "",
                  issuedOn: "",
                  expiryOn: "",
                  verificationCode: `GTI-V-${serial}R${version}`,
                }
              : item,
          ),
        }));
        return number;
      },
      updateRegister(id, input) {
        setData((current) => ({
          ...current,
          registers: current.registers.map((item) => (item.id === id ? { ...item, ...input } : item)),
        }));
      },
      addRegister(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          registers: [
            { ...input, id, code: nextCode("GTI-RG", current.registers.map((item) => item.code), 500) },
            ...current.registers,
          ],
        }));
        return id;
      },
      deleteRegister(id) {
        setData((current) => ({ ...current, registers: current.registers.filter((item) => item.id !== id) }));
      },
      updateRegisterStatus(id, status) {
        setData((current) => ({
          ...current,
          registers: current.registers.map((item) => (item.id === id ? { ...item, status } : item)),
        }));
      },
      updateStickerStock(id, quantity) {
        setData((current) => ({
          ...current,
          stickerStock: current.stickerStock.map((item) =>
            item.id === id ? { ...item, quantity: Math.max(0, quantity) } : item,
          ),
        }));
      },
      addStickerStock(input) {
        const id = crypto.randomUUID();
        setData((current) => ({ ...current, stickerStock: [{ ...input, id }, ...current.stickerStock] }));
        return id;
      },
      addAttendance(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          attendance: [
            { ...input, id },
            ...current.attendance.filter((record) => !(record.deskId === input.deskId && record.date === input.date)),
          ],
        }));
        return id;
      },
      addExpense(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          expenses: [
            { ...input, id, number: nextCode("GTI-EXP", current.expenses.map((item) => item.number), 8100) },
            ...current.expenses,
          ],
        }));
        return id;
      },
      deleteExpense(id) {
        setData((current) => ({ ...current, expenses: current.expenses.filter((item) => item.id !== id) }));
      },
      addSalary(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          salaries: [
            { ...input, id, number: nextCode("GTI-SAL", current.salaries.map((item) => item.number), 9100) },
            ...current.salaries,
          ],
        }));
        return id;
      },
      deleteSalary(id) {
        setData((current) => ({ ...current, salaries: current.salaries.filter((item) => item.id !== id) }));
      },
      addMessage(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          messages: [{ ...input, id }, ...current.messages],
        }));
        return id;
      },
      sendMessage(id) {
        setData((current) => ({
          ...current,
          messages: current.messages.map((item) =>
            item.id === id ? { ...item, status: "Sent", sentOn: riyadhTodayIso() } : item,
          ),
        }));
      },
      addFeedback(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          feedback: [{ ...input, id }, ...current.feedback],
        }));
        return id;
      },
      reviewFeedback(id) {
        setData((current) => ({
          ...current,
          feedback: current.feedback.map((item) => (item.id === id ? { ...item, status: "Reviewed" } : item)),
        }));
      },
      addSocialPost(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          socialPosts: [{ ...input, id }, ...current.socialPosts],
        }));
        return id;
      },
      publishSocialPost(id) {
        setData((current) => ({
          ...current,
          socialPosts: current.socialPosts.map((item) =>
            item.id === id ? { ...item, status: "Posted", createdOn: item.createdOn || riyadhTodayIso() } : item,
          ),
        }));
      },
      addFollowUp(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          followUps: [{ ...input, id }, ...current.followUps],
        }));
        return id;
      },
      markFollowUpSent(id) {
        setData((current) => ({
          ...current,
          followUps: current.followUps.map((item) => (item.id === id ? { ...item, status: "Sent" } : item)),
        }));
      },
      deleteFollowUp(id) {
        setData((current) => ({ ...current, followUps: current.followUps.filter((item) => item.id !== id) }));
      },
      addLeave(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          leave: [{ ...input, id }, ...current.leave],
        }));
        return id;
      },
      setLeaveStatus(id, status) {
        setData((current) => ({
          ...current,
          leave: current.leave.map((item) => (item.id === id ? { ...item, status } : item)),
        }));
      },
      deleteLeave(id) {
        setData((current) => ({ ...current, leave: current.leave.filter((item) => item.id !== id) }));
      },
      addPettyCash(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          pettyCash: [
            { ...input, id, number: nextCode("GTI-PC", current.pettyCash.map((item) => item.number), 2100) },
            ...current.pettyCash,
          ],
        }));
        return id;
      },
      addCashHandover(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          cashHandovers: [
            {
              ...input,
              id,
              number: nextCode("GTI-CH", current.cashHandovers.map((item) => item.number), 3100),
            },
            ...current.cashHandovers,
          ],
        }));
        return id;
      },
      acceptCashHandover(id) {
        setData((current) => ({
          ...current,
          cashHandovers: current.cashHandovers.map((item) =>
            item.id === id ? { ...item, status: "Accepted" } : item,
          ),
        }));
      },
      addIncentive(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          incentives: [{ ...input, id }, ...current.incentives],
        }));
        return id;
      },
      approveIncentive(id) {
        setData((current) => ({
          ...current,
          incentives: current.incentives.map((item) =>
            item.id === id ? { ...item, status: "Approved" } : item,
          ),
        }));
      },
      deleteIncentive(id) {
        setData((current) => ({ ...current, incentives: current.incentives.filter((item) => item.id !== id) }));
      },
    };
  }, [data, settings, cloud]);

  return <PortalContext.Provider value={api}>{children}</PortalContext.Provider>;
}

export function usePortal() {
  const context = useContext(PortalContext);
  if (!context) throw new Error("usePortal must be used within StoreProvider");
  return context;
}
