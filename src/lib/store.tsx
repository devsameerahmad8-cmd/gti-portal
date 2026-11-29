"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { addYears, karachiTodayIso, nextCode } from "@/lib/format";
import { receivedForInvoice } from "@/lib/lookups";
import { buildSeed, DEFAULT_SETTINGS, SAMPLE_TODAY } from "@/lib/seed";
import type {
  CashHandoverInput,
  CertificateResult,
  ClientInput,
  DeskInput,
  ExpenseInput,
  FeedbackInput,
  FollowUpInput,
  IncentiveInput,
  InvoiceInput,
  LeaveInput,
  LeaveStatus,
  MessageInput,
  OrderInput,
  PaymentInput,
  PettyCashInput,
  PortalData,
  QuoteInput,
  RegisterStatus,
  SalaryInput,
  Settings,
  SocialPostInput,
} from "@/lib/types";

const STORAGE_KEY = "gti-portal-books-v2";

type SavedBooks = {
  version: 2;
  data: PortalData;
  settings: Settings;
};

type PortalContextValue = {
  data: PortalData;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  resetBooks: () => void;
  addClient: (input: ClientInput) => string;
  updateClient: (id: string, input: ClientInput) => void;
  addOrder: (input: OrderInput) => string;
  updateOrder: (id: string, input: OrderInput) => void;
  addQuote: (input: QuoteInput) => string;
  updateQuote: (id: string, input: QuoteInput) => void;
  addInvoice: (input: InvoiceInput) => string;
  updateInvoice: (id: string, input: InvoiceInput) => void;
  addPayment: (input: PaymentInput) => string;
  updatePaymentStatus: (id: string, status: PaymentInput["status"]) => void;
  addDesk: (input: DeskInput) => string;
  raiseCertificate: (orderId: string) => string | null;
  setCertificateResult: (id: string, result: CertificateResult) => void;
  approveCertificate: (id: string) => void;
  issueCertificate: (id: string) => string | null;
  regenerateCertificate: (id: string) => string | null;
  updateRegisterStatus: (id: string, status: RegisterStatus) => void;
  addExpense: (input: ExpenseInput) => string;
  addSalary: (input: SalaryInput) => string;
  addMessage: (input: MessageInput) => string;
  sendMessage: (id: string) => void;
  addFeedback: (input: FeedbackInput) => string;
  reviewFeedback: (id: string) => void;
  addSocialPost: (input: SocialPostInput) => string;
  publishSocialPost: (id: string) => void;
  addFollowUp: (input: FollowUpInput) => string;
  markFollowUpSent: (id: string) => void;
  addLeave: (input: LeaveInput) => string;
  setLeaveStatus: (id: string, status: LeaveStatus) => void;
  addPettyCash: (input: PettyCashInput) => string;
  addCashHandover: (input: CashHandoverInput) => string;
  acceptCashHandover: (id: string) => void;
  addIncentive: (input: IncentiveInput) => string;
  approveIncentive: (id: string) => void;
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
  else if (invoice.status === "Paid") status = invoice.dueOn < SAMPLE_TODAY ? "Overdue" : "Pending";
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
    certificates: (raw.certificates ?? []).map((certificate) => ({
      ...certificate,
      version: certificate.version ?? 1,
    })),
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PortalData>(() => buildSeed());
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem("gti-portal-books-v1");
        if (raw) {
          const saved = JSON.parse(raw) as { version?: number; data: PortalData; settings: Settings };
          if ((saved.version === 1 || saved.version === 2) && isPortalData(saved.data)) {
            setData(normalizeData(saved.data));
            setSettings({ ...DEFAULT_SETTINGS, ...saved.settings });
          }
        }
      } catch {
        setData(buildSeed());
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: SavedBooks = { version: 2, data, settings };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [data, settings, hydrated]);

  const api = useMemo<PortalContextValue>(() => {
    return {
      data,
      settings,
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
      addInvoice(input) {
        const id = crypto.randomUUID();
        setData((current) => ({
          ...current,
          invoices: [
            { ...input, id, number: nextCode("GTI-INV", current.invoices.map((invoice) => invoice.number), 6100) },
            ...current.invoices,
          ],
        }));
        return id;
      },
      updateInvoice(id, input) {
        setData((current) => ({
          ...current,
          invoices: current.invoices.map((invoice) => (invoice.id === id ? { ...invoice, ...input } : invoice)),
        }));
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
      raiseCertificate(orderId) {
        const order = data.orders.find((item) => item.id === orderId);
        if (!order || data.certificates.some((certificate) => certificate.orderId === orderId)) return null;
        const id = crypto.randomUUID();
        const number = nextCode(
          "GTI-CRT",
          data.certificates.map((certificate) => certificate.number.replace(/-R\d+$/, "")),
          4100,
        );
        const serial = number.split("-").pop() ?? "0000";
        const openedOn = karachiTodayIso();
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
                clientId: order.clientId,
                title: order.title,
                status: "Waiting",
                result: "Pending",
                method: order.serviceType,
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
              ? { ...certificate, status: "Approved", approvedOn: karachiTodayIso() }
              : certificate,
          ),
        }));
      },
      issueCertificate(id) {
        const certificate = data.certificates.find((item) => item.id === id);
        if (!certificate) return "This certificate is not in the register.";
        if (certificate.status !== "Approved") return "Approve the certificate before it is issued.";
        if (certificate.result === "Pending") return "Set a result before the certificate is issued.";
        const issuedOn = karachiTodayIso();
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
        const openedOn = karachiTodayIso();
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
      updateRegisterStatus(id, status) {
        setData((current) => ({
          ...current,
          registers: current.registers.map((item) => (item.id === id ? { ...item, status } : item)),
        }));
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
            item.id === id ? { ...item, status: "Sent", sentOn: karachiTodayIso() } : item,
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
            item.id === id ? { ...item, status: "Posted", createdOn: item.createdOn || karachiTodayIso() } : item,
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
    };
  }, [data, settings]);

  return <PortalContext.Provider value={api}>{children}</PortalContext.Provider>;
}

export function usePortal() {
  const context = useContext(PortalContext);
  if (!context) throw new Error("usePortal must be used within StoreProvider");
  return context;
}
