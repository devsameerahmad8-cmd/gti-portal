import type { PortalData } from "@/lib/types";

export function clientById(data: PortalData, id: string) {
  return data.clients.find((client) => client.id === id);
}

export function clientName(data: PortalData, id: string) {
  return clientById(data, id)?.name ?? "Unknown sample client";
}

export function deskById(data: PortalData, id: string) {
  return data.desks.find((desk) => desk.id === id);
}

export function personLabel(data: PortalData, id: string) {
  const desk = deskById(data, id);
  if (!desk) return "Unassigned desk";
  return desk.personName ? `${desk.code} · ${desk.personName}` : `${desk.code} · ${desk.role}`;
}

export function orderById(data: PortalData, id: string) {
  return data.orders.find((order) => order.id === id);
}

export function invoiceById(data: PortalData, id: string) {
  return data.invoices.find((invoice) => invoice.id === id);
}

export function receivedForInvoice(data: PortalData, invoiceId: string) {
  return data.payments
    .filter((payment) => payment.invoiceId === invoiceId && payment.status === "Received")
    .reduce((sum, payment) => sum + payment.amountSar, 0);
}

export function amountOwed(data: PortalData, invoiceId: string) {
  const invoice = invoiceById(data, invoiceId);
  if (!invoice || invoice.status === "Draft" || invoice.status === "Paid") return 0;
  return Math.max(0, invoice.amountSar - receivedForInvoice(data, invoiceId));
}

export function certificatesForClient(data: PortalData, clientId: string) {
  return data.certificates.filter((certificate) => certificate.clientId === clientId).length;
}

export function ordersWithoutInvoice(data: PortalData) {
  const invoiced = new Set(
    data.invoices.filter((invoice) => invoice.orderId && invoice.status !== "Draft").map((invoice) => invoice.orderId),
  );
  return data.orders.filter((order) => order.status === "Completed" && !invoiced.has(order.id));
}
