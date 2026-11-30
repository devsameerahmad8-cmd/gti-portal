import { formatDate, formatSar } from "@/lib/format";
import { amountOwed, clientName, personLabel } from "@/lib/lookups";
import type { PortalData } from "@/lib/types";

function findByCode(data: PortalData, token: string) {
  const needle = token.toUpperCase();
  const order = data.orders.find(
    (item) => item.number.toUpperCase() === needle || item.id.toUpperCase() === needle,
  );
  if (order) {
    return `Order ${order.number}: ${order.title} for ${clientName(data, order.clientId)}. Status ${order.status}, site ${order.site}, date ${formatDate(order.date)}, desk ${personLabel(data, order.inspectorId)}.`;
  }
  const certificate = data.certificates.find(
    (item) =>
      item.number.toUpperCase() === needle ||
      item.verificationCode.toUpperCase() === needle ||
      item.id.toUpperCase() === needle,
  );
  if (certificate) {
    return `Certificate ${certificate.number} (v${certificate.version}): ${certificate.title} for ${clientName(data, certificate.clientId)}. Status ${certificate.status}, result ${certificate.result}, opened ${formatDate(certificate.openedOn)}.`;
  }
  const invoice = data.invoices.find(
    (item) => item.number.toUpperCase() === needle || item.id.toUpperCase() === needle,
  );
  if (invoice) {
    return `Invoice ${invoice.number}: ${invoice.description} for ${clientName(data, invoice.clientId)}. Amount ${formatSar(invoice.amountSar)}, status ${invoice.status}, still owed ${formatSar(amountOwed(data, invoice.id))}.`;
  }
  const payment = data.payments.find(
    (item) => item.number.toUpperCase() === needle || item.id.toUpperCase() === needle,
  );
  if (payment) {
    return `Payment ${payment.number}: ${formatSar(payment.amountSar)} from ${clientName(data, payment.clientId)}. Status ${payment.status}, method ${payment.method}, reference ${payment.reference}.`;
  }
  const client = data.clients.find(
    (item) =>
      item.code.toUpperCase() === needle ||
      item.id.toUpperCase() === needle ||
      item.name.toUpperCase() === needle,
  );
  if (client) {
    const jobs = data.orders.filter((order) => order.clientId === client.id).length;
    const balance = data.invoices
      .filter((invoice) => invoice.clientId === client.id)
      .reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
    return `Client ${client.code} — ${client.name} (${client.city}). Status ${client.status}. Sample jobs: ${jobs}. Open balance: ${formatSar(balance)}.`;
  }
  return null;
}

/** Answer a short question from the in-browser sample books. No external AI. */
export function answerPortalQuestion(data: PortalData, question: string): string {
  const raw = question.trim();
  if (!raw) return "Enter a short question about sample orders, certificates, invoices, payments, or clients.";

  const q = raw.toLowerCase();
  const codeMatch = raw.match(/\b(GTI-[A-Z]+-\d+(?:-R\d+)?|GTI-V-\d+|c\d+|o\d+|crt\d+|inv\d+|pay\d+)\b/i);
  if (codeMatch) {
    const found = findByCode(data, codeMatch[1]);
    if (found) return found;
  }

  const pendingPayments = data.payments.filter((payment) => payment.status === "Pending");
  if (
    q.includes("pending payment") ||
    (q.includes("pending") && q.includes("payment")) ||
    q.includes("confirm payment")
  ) {
    if (pendingPayments.length === 0) return "There are no pending sample payments.";
    const lines = pendingPayments.map(
      (payment) =>
        `${payment.number} · ${formatSar(payment.amountSar)} · ${clientName(data, payment.clientId)}`,
    );
    return `${pendingPayments.length} pending sample payment${pendingPayments.length === 1 ? "" : "s"}: ${lines.join("; ")}.`;
  }

  if (
    (q.includes("how many") && q.includes("order")) ||
    q.includes("number of order") ||
    q === "orders" ||
    q.includes("total order")
  ) {
    const byStatus = [...new Set(data.orders.map((order) => order.status))]
      .map((status) => `${status}: ${data.orders.filter((order) => order.status === status).length}`)
      .join("; ");
    return `There are ${data.orders.length} sample orders. By status — ${byStatus}.`;
  }

  if (q.includes("certificate") || q.includes("cert ")) {
    const waiting = data.certificates.filter((certificate) => certificate.status === "Waiting").length;
    const issued = data.certificates.filter((certificate) => certificate.status === "Issued").length;
    const approved = data.certificates.filter((certificate) => certificate.status === "Approved").length;
    return `There are ${data.certificates.length} sample certificates (${waiting} waiting, ${approved} approved, ${issued} issued).`;
  }

  if (q.includes("invoice") || q.includes("billing") || q.includes("owed") || q.includes("outstanding")) {
    const pending = data.invoices.filter((invoice) => invoice.status === "Pending" || invoice.status === "Overdue");
    const owed = pending.reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
    return `${pending.length} open sample invoices carry ${formatSar(owed)} still owed (${data.invoices.filter((invoice) => invoice.status === "Overdue").length} overdue).`;
  }

  if (q.includes("client") || q.includes("customer") || q.includes("account")) {
    const active = data.clients.filter((client) => client.status === "Active").length;
    const hold = data.clients.filter((client) => client.status === "On hold").length;
    return `There are ${data.clients.length} sample clients (${active} active, ${hold} on hold). Ask with a client code such as GTI-C-1001 for a lookup.`;
  }

  if (q.includes("quote")) {
    const sent = data.quotes.filter((quote) => quote.status === "Sent").length;
    return `There are ${data.quotes.length} sample quotes (${sent} awaiting response).`;
  }

  if (q.includes("payment") || q.includes("received")) {
    const received = data.payments.filter((payment) => payment.status === "Received");
    const total = received.reduce((sum, payment) => sum + payment.amountSar, 0);
    return `${received.length} sample payments are marked Received, totalling ${formatSar(total)}. ${pendingPayments.length} remain pending.`;
  }

  if (q.includes("desk") || q.includes("inspector") || q.includes("team") || q.includes("staff")) {
    return `There are ${data.desks.length} sample desks. ${data.desks.filter((desk) => desk.status === "Available").length} available, ${data.desks.filter((desk) => desk.status === "On assignment").length} on assignment.`;
  }

  // Soft name/title search across books
  const hits: string[] = [];
  for (const client of data.clients) {
    if (client.name.toLowerCase().includes(q) || client.code.toLowerCase().includes(q)) {
      hits.push(`Client ${client.code} — ${client.name}`);
    }
  }
  for (const order of data.orders) {
    if (
      order.number.toLowerCase().includes(q) ||
      order.title.toLowerCase().includes(q) ||
      order.site.toLowerCase().includes(q)
    ) {
      hits.push(`Order ${order.number} · ${order.status}`);
    }
  }
  for (const certificate of data.certificates) {
    if (certificate.number.toLowerCase().includes(q) || certificate.title.toLowerCase().includes(q)) {
      hits.push(`Certificate ${certificate.number} · ${certificate.status}`);
    }
  }
  if (hits.length) {
    return `Matches in the sample books: ${hits.slice(0, 6).join("; ")}${hits.length > 6 ? ` (+${hits.length - 6} more)` : ""}.`;
  }

  return `No direct match in the sample books for “${raw}”. Try asking how many orders, pending payments, certificates, or look up a code such as GTI-JOB-3101 or GTI-PAY-7106.`;
}
