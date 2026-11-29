"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import {
  Breadcrumb,
  CategoryPills,
  SearchPanel,
} from "@/components/list-chrome";
import { StatusBadge } from "@/components/status-badge";
import {
  SampleCards,
  SampleEmpty,
  SampleFormPage,
  SampleNotice,
  SampleTablePage,
} from "@/components/sample-module";
import { PageHeader, PrimaryLink } from "@/components/page-header";
import { formatDate, formatMonth, formatSar, includesQuery } from "@/lib/format";
import { amountOwed, clientName, deskLabel, orderById, ordersWithoutInvoice } from "@/lib/lookups";
import { revenueSeries } from "@/lib/metrics";
import { SERVICE_TYPES } from "@/lib/types";
import { usePortal } from "@/lib/store";

const field = "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink";

export function AskPortalView() {
  const [q, setQ] = useState("");
  const [note, setNote] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!q.trim()) {
      setNote("Enter a short question about the sample books");
      return;
    }
    setNote("Sample desk only — open the matching module from the sidebar to browse demonstration records");
    setQ("");
  }
  return (
    <div className="mx-auto grid max-w-[880px] gap-5">
      <PageHeader
        title="Ask the portal"
        description="Ask a short question about sample jobs, certificates, clients, or billing. Answers stay inside this demonstration workspace."
      />
      <form onSubmit={submit} className="rounded-2xl border border-line bg-card p-5 shadow-sm">
        <label className="grid gap-2 text-sm font-medium text-ink">
          Question
          <textarea
            value={q}
            onChange={(event) => setQ(event.target.value)}
            rows={4}
            className="rounded-xl border border-line px-3 py-2 text-sm"
            placeholder="Example: How many sample certificates are waiting for review?"
          />
        </label>
        <button type="submit" className="mt-4 h-10 rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Ask
        </button>
        {note ? <p className="mt-4 text-sm text-muted">{note}</p> : null}
      </form>
    </div>
  );
}

export function CertificatesFieldReportsView() {
  const { data } = usePortal();
  const rows = data.certificates.map((certificate) => {
    const order = orderById(data, certificate.orderId);
    return { certificate, order };
  });
  return (
    <SampleTablePage
      title="Field reports"
      description="Sample inspection subjects tied to field jobs. Drawn from the certificate register."
      rows={rows}
      rowKey={(row) => row.certificate.id}
      href={(row) => `/certificates/${row.certificate.id}`}
      searchKeys={(row) => [
        row.certificate.number,
        row.certificate.title,
        row.certificate.method,
        clientName(data, row.certificate.clientId),
        row.order?.number ?? "",
      ]}
      columns={[
        { key: "cert", header: "Certificate", cell: (row) => row.certificate.number },
        { key: "job", header: "Job", cell: (row) => row.order?.number ?? "—" },
        { key: "subject", header: "Subject", cell: (row) => row.certificate.title },
        { key: "method", header: "Method", cell: (row) => row.certificate.method },
        { key: "opened", header: "Opened", cell: (row) => formatDate(row.certificate.openedOn) },
      ]}
    />
  );
}

const CERTIFICATE_TYPES = [
  { id: "visual-rack", category: "Inspection", title: "Visual inspection certificate", method: "Visual inspection", used: 4 },
  { id: "structural", category: "Inspection", title: "Structural inspection certificate", method: "Structural visual inspection", used: 2 },
  { id: "hardness", category: "Testing", title: "Hardness test certificate", method: "Hardness test", used: 1 },
  { id: "load-test", category: "Testing", title: "Load test certificate", method: "Load test", used: 2 },
  { id: "leak", category: "Testing", title: "Leak test certificate", method: "Valve leak test", used: 1 },
  { id: "ut", category: "NDT", title: "Ultrasonic examination certificate", method: "Ultrasonic scan", used: 1 },
  { id: "mt", category: "NDT", title: "Magnetic particle certificate", method: "Magnetic particle examination", used: 2 },
  { id: "gauge", category: "Calibration", title: "Process gauge certificate", method: "Comparison against a reference gauge", used: 3 },
  { id: "load-cell", category: "Calibration", title: "Load cell certificate", method: "Load cell calibration", used: 2 },
  { id: "hoist", category: "Lifting Equipment", title: "Lifting gear certificate", method: "Visual examination of lifting gear", used: 3 },
  { id: "receiver", category: "Pressure Equipment", title: "Pressure equipment certificate", method: "Visual inspection", used: 2 },
] as const;

export function CertificatesCreateView() {
  const { data, raiseCertificate } = usePortal();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedType, setSelectedType] = useState<string>(CERTIFICATE_TYPES[0].id);
  const [orderId, setOrderId] = useState("");
  const [note, setNote] = useState("");

  const filteredTypes = CERTIFICATE_TYPES.filter((type) => {
    if (category !== "All" && type.category !== category) return false;
    return includesQuery(query, [type.title, type.method, type.category]);
  });
  const categoryCounts = SERVICE_TYPES.map((service) => ({
    id: service,
    label: service,
    count: CERTIFICATE_TYPES.filter((type) => type.category === service).length,
  }));
  const mostUsed = [...CERTIFICATE_TYPES].sort((a, b) => b.used - a.used).slice(0, 4);
  const candidates = data.orders.filter((order) => {
    const type = CERTIFICATE_TYPES.find((item) => item.id === selectedType);
    if (!type) return false;
    if (data.certificates.some((certificate) => certificate.orderId === order.id)) return false;
    return order.serviceType === type.category;
  });

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <Breadcrumb
        items={[
          { label: "Certificates", href: "/certificates" },
          { label: "Create certificate" },
        ]}
      />
      <PageHeader
        title="What are you certifying?"
        description="Choose a GTI sample certificate type, then prepare a shell against a matching sample job."
        action={
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm font-medium text-navy"
            onClick={() => setNote("Generate multiple is a sample desk action only. Select types below one at a time.")}
          >
            Generate multiple
          </button>
        }
      />

      <SearchPanel value={query} onChange={setQuery} placeholder="Search certificate types" onSubmit={() => undefined}>
        <div className="w-full basis-full pt-1">
          <CategoryPills
            categories={[{ id: "All", label: "All", count: CERTIFICATE_TYPES.length }, ...categoryCounts]}
            active={category}
            onChange={setCategory}
          />
        </div>
      </SearchPanel>

      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-line bg-card p-4 shadow-sm">
          <h2 className="text-sm font-medium text-navy">Categories</h2>
          <ul className="mt-3 grid gap-1">
            {categoryCounts.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className={
                    category === item.id
                      ? "flex w-full items-center justify-between rounded-lg bg-navy px-3 py-2 text-sm text-white"
                      : "flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-ink hover:bg-[#f7f9fb]"
                  }
                >
                  <span>{item.label}</span>
                  <span className="tabular-nums opacity-70">{item.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="grid gap-5">
          <section>
            <h2 className="text-sm font-medium text-navy">Most used</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {mostUsed.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => {
                    setSelectedType(type.id);
                    setCategory(type.category);
                  }}
                  className={
                    selectedType === type.id
                      ? "rounded-2xl border border-navy bg-[#e7eef5] p-4 text-left shadow-sm"
                      : "rounded-2xl border border-line bg-card p-4 text-left shadow-sm hover:border-navy/25"
                  }
                >
                  <p className="text-sm font-medium text-navy">{type.title}</p>
                  <p className="mt-2 text-xs text-muted">{type.category}</p>
                  <p className="mt-3 text-xs tabular-nums text-muted">Used {type.used} times in sample books</p>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-medium text-navy">
              {category === "All" ? "All certificate types" : category}
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {filteredTypes.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setSelectedType(type.id)}
                  className={
                    selectedType === type.id
                      ? "rounded-2xl border border-navy bg-card p-4 text-left shadow-sm ring-1 ring-navy/20"
                      : "rounded-2xl border border-line bg-card p-4 text-left shadow-sm hover:border-navy/25"
                  }
                >
                  <p className="text-sm font-medium text-navy">{type.title}</p>
                  <p className="mt-2 text-xs text-muted">{type.method}</p>
                </button>
              ))}
              {filteredTypes.length === 0 ? (
                <p className="text-sm text-muted">No sample certificate types match that search.</p>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-card p-5 shadow-sm">
            <h2 className="text-sm font-medium text-navy">Prepare against a sample job</h2>
            <SampleNotice>
              Demonstration form only. It writes into this browser sample store when a certificate can be raised.
            </SampleNotice>
            <form
              className="mt-4 grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!orderId) {
                  setNote("Choose a sample job that matches this certificate type");
                  return;
                }
                const created = raiseCertificate(orderId);
                setNote(
                  created
                    ? `Sample certificate prepared. Open review to continue.`
                    : "That sample job already has a certificate, or it cannot raise one yet.",
                );
              }}
            >
              <label className="grid gap-1 text-sm font-medium text-ink">
                Sample job
                <select value={orderId} onChange={(event) => setOrderId(event.target.value)} className={field}>
                  <option value="">Choose a job</option>
                  {candidates.map((order) => (
                    <option key={order.id} value={order.id}>
                      {order.number} · {order.title}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
                Prepare sample certificate
              </button>
              {note ? <p className="text-sm text-muted">{note}</p> : null}
              {note.includes("prepared") ? (
                <Link href="/certificates/review" className="text-sm font-medium text-navy hover:underline">
                  Open certificate review
                </Link>
              ) : null}
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}

export function CertificatesReviewView() {
  const { data } = usePortal();
  const rows = data.certificates.filter((certificate) => certificate.status === "Waiting");
  return (
    <SampleTablePage
      title="Certificate review"
      description="Sample certificates waiting for review before approval or issue."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/certificates/${row.id}`}
      searchKeys={(row) => [row.number, row.title, clientName(data, row.clientId)]}
      emptyTitle="No certificates waiting"
      emptyBody="There are no Waiting sample certificates in the current books."
      columns={[
        { key: "number", header: "Certificate", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "title", header: "Subject", cell: (row) => row.title },
        { key: "opened", header: "Opened", cell: (row) => formatDate(row.openedOn) },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function CertificatesStickerStockView() {
  const { data } = usePortal();
  const rows = data.certificates
    .filter((certificate) => certificate.status === "Issued" || certificate.status === "Approved")
    .map((certificate) => ({
      id: certificate.id,
      number: certificate.number,
      title: certificate.title,
      status: certificate.status,
      code: certificate.verificationCode,
      pack: certificate.status === "Issued" ? "Card printed (sample)" : "Sticker reserved (sample)",
    }));
  return (
    <SampleTablePage
      title="Sticker stock"
      description="Sample pack status for approved and issued certificates. Not a live warehouse count."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/certificates/${row.id}`}
      searchKeys={(row) => [row.number, row.title, row.code, row.pack]}
      columns={[
        { key: "number", header: "Certificate", cell: (row) => row.number },
        { key: "title", header: "Subject", cell: (row) => row.title },
        { key: "pack", header: "Pack", cell: (row) => row.pack },
        { key: "code", header: "Verification code", cell: (row) => row.code },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function CertificatesVerifyLookupView() {
  const { data } = usePortal();
  const [code, setCode] = useState("GTI-V-4107");
  const certificate = useMemo(
    () => data.certificates.find((item) => item.verificationCode.toLowerCase() === code.trim().toLowerCase()),
    [code, data.certificates],
  );
  return (
    <SampleFormPage
      title="Verify in portal"
      description="Look up whether a sample verification code exists in this portal."
    >
      <label className="grid gap-1 text-sm font-medium text-ink">
        Verification code
        <input value={code} onChange={(event) => setCode(event.target.value)} className={field} />
      </label>
      <div className="mt-4 text-sm">
        {!certificate ? (
          <p className="text-muted">No sample certificate uses that code.</p>
        ) : (
          <p>
            <Link href={`/certificates/${certificate.id}`} className="font-medium text-navy hover:underline">
              {certificate.number}
            </Link>{" "}
            <StatusBadge value={certificate.status} />
            <span className="mt-2 block text-muted">{certificate.title}</span>
            {certificate.status === "Issued" ? (
              <Link href={`/verify/${encodeURIComponent(certificate.verificationCode)}`} className="mt-3 inline-block text-navy hover:underline">
                Open public sample verification page
              </Link>
            ) : null}
          </p>
        )}
      </div>
    </SampleFormPage>
  );
}

export function CertificatesChecklistsView() {
  const { data } = usePortal();
  const rows = SERVICE_TYPES.map((service) => {
    const jobs = data.orders.filter((order) => order.serviceType === service);
    const openIssues = jobs.filter((order) => order.recordIssue).length;
    return {
      id: service,
      service,
      jobs: jobs.length,
      openIssues,
      checklist: openIssues > 0 ? "Site sheet checks outstanding" : "Sample checklist clear",
    };
  });
  return (
    <SampleTablePage
      title="Checklists"
      description="Sample checklist posture by service type, derived from jobs and record issues in the books."
      rows={rows}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.service, row.checklist]}
      columns={[
        { key: "service", header: "Service", cell: (row) => row.service },
        { key: "jobs", header: "Sample jobs", cell: (row) => String(row.jobs) },
        { key: "issues", header: "Record issues", cell: (row) => String(row.openIssues) },
        { key: "checklist", header: "Checklist", cell: (row) => row.checklist },
      ]}
    />
  );
}

export function OrdersBoardView() {
  const { data, updateOrder } = usePortal();
  const columns = ["New", "Scheduled", "In progress", "Completed", "On hold", "Cancelled"] as const;
  const [dragging, setDragging] = useState<string | null>(null);

  function owedForOrder(orderId: string, clientId: string) {
    return data.invoices
      .filter((invoice) => invoice.orderId === orderId || (!invoice.orderId && invoice.clientId === clientId))
      .reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
  }

  return (
    <div className="mx-auto grid max-w-[1600px] gap-5">
      <Breadcrumb items={[{ label: "Orders list", href: "/orders" }, { label: "Job board" }]} />
      <PageHeader
        title="Job board"
        description="Drag sample jobs between status columns. Amounts and certificates come from the GTI sample books."
        action={<PrimaryLink href="/orders">Orders list</PrimaryLink>}
      />
      <div className="grid gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {columns.map((status) => {
          const jobs = data.orders.filter((order) => order.status === status);
          return (
            <section
              key={status}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (!dragging) return;
                const order = data.orders.find((item) => item.id === dragging);
                if (!order || order.status === status) return;
                updateOrder(order.id, {
                  clientId: order.clientId,
                  serviceType: order.serviceType,
                  title: order.title,
                  site: order.site,
                  date: order.date,
                  status,
                  inspectorId: order.inspectorId,
                  recordIssue: order.recordIssue,
                  notes: order.notes,
                });
                setDragging(null);
              }}
              className="min-h-72 rounded-2xl border border-line bg-card p-3 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 px-1 py-1">
                <h2 className="text-sm font-medium text-navy">{status}</h2>
                <span className="rounded-md bg-[#f7f9fb] px-1.5 py-0.5 text-xs tabular-nums text-muted">{jobs.length}</span>
              </div>
              <ul className="mt-2 grid gap-2">
                {jobs.map((order) => {
                  const certs = data.certificates.filter((certificate) => certificate.orderId === order.id).length;
                  const owed = owedForOrder(order.id, order.clientId);
                  return (
                    <li key={order.id}>
                      <article
                        draggable
                        onDragStart={() => setDragging(order.id)}
                        onDragEnd={() => setDragging(null)}
                        className="cursor-grab rounded-xl border border-line bg-[#fbfcfd] px-3 py-3 active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link href={`/orders/${order.id}`} className="text-sm font-medium text-navy hover:underline">
                            {order.number}
                          </Link>
                          <StatusBadge value={order.status} />
                        </div>
                        <p className="mt-1 truncate text-xs text-ink">{clientName(data, order.clientId)}</p>
                        <p className="mt-2 text-xs text-muted">{order.serviceType}</p>
                        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                          <span className="tabular-nums">{certs} certs</span>
                          <span className="tabular-nums">{formatSar(owed)} owed</span>
                        </div>
                      </article>
                    </li>
                  );
                })}
                {jobs.length === 0 ? <li className="px-2 py-8 text-center text-xs text-muted">Drop a sample job here</li> : null}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function OrdersBookingsView() {
  const { data } = usePortal();
  const rows = data.orders.filter((order) => order.status === "Scheduled" || order.status === "New");
  return (
    <SampleTablePage
      title="Visit bookings"
      description="Sample jobs still to be attended or newly opened."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/orders/${row.id}`}
      searchKeys={(row) => [row.number, row.title, row.site, clientName(data, row.clientId)]}
      columns={[
        { key: "number", header: "Job", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "site", header: "Site", cell: (row) => row.site },
        { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
        { key: "desk", header: "Desk", cell: (row) => deskLabel(data, row.inspectorId) },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function OrdersOfflineView() {
  return (
    <SampleFormPage
      title="Offline order"
      description="Capture a sample order noted while offline. Saved only in this demonstration workspace."
    >
      <SampleNotice>Use New order for a full sample booking. This page is a short offline capture sheet.</SampleNotice>
      <div className="mt-4 flex flex-wrap gap-3">
        <PrimaryLink href="/orders/new">Open new sample order</PrimaryLink>
        <Link href="/orders" className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-medium text-navy">
          Back to orders list
        </Link>
      </div>
    </SampleFormPage>
  );
}

export function OrdersRecordInspectionView() {
  const { data } = usePortal();
  const rows = data.orders.filter((order) => order.status === "In progress" || order.status === "Completed");
  return (
    <SampleTablePage
      title="Record inspection"
      description="Sample jobs where field work is open or complete and a record may need entry."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/orders/${row.id}`}
      searchKeys={(row) => [row.number, row.title, row.recordIssue, clientName(data, row.clientId)]}
      columns={[
        { key: "number", header: "Job", cell: (row) => row.number },
        { key: "service", header: "Service", cell: (row) => row.serviceType },
        { key: "issue", header: "Record note", cell: (row) => row.recordIssue || "No issue flagged" },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function OrdersReceiveNotesView() {
  const { data } = usePortal();
  const rows = data.orders.filter((order) => order.notes.trim().length > 0);
  return (
    <SampleTablePage
      title="Receive notes"
      description="Notes attached to sample jobs in the books."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/orders/${row.id}`}
      searchKeys={(row) => [row.number, row.notes, clientName(data, row.clientId)]}
      columns={[
        { key: "number", header: "Job", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "notes", header: "Note", cell: (row) => row.notes },
        { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
      ]}
    />
  );
}

export function OrdersCalendarView() {
  const { data } = usePortal();
  const rows = [...data.orders].sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number));
  return (
    <SampleTablePage
      title="Inspector calendar"
      description="Sample jobs ordered by date with assigned desks."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/orders/${row.id}`}
      searchKeys={(row) => [row.number, deskLabel(data, row.inspectorId), row.site]}
      columns={[
        { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
        { key: "number", header: "Job", cell: (row) => row.number },
        { key: "desk", header: "Desk", cell: (row) => deskLabel(data, row.inspectorId) },
        { key: "site", header: "Site", cell: (row) => row.site },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function ClientsMessagesView() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Messages" description="Sample client message tray for the manager desk." />
      <SampleEmpty
        title="No sample messages"
        body="This demonstration workspace does not store client message threads. Use the client list for account records."
      />
    </div>
  );
}

export function ClientsFeedbackView() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Client feedback" description="Sample feedback register for demonstration only." />
      <SampleEmpty
        title="No sample feedback entries"
        body="No feedback forms are loaded in the GTI sample books. Client accounts remain on the client list."
      />
    </div>
  );
}

export function ClientsNoticesView() {
  const { data } = usePortal();
  const rows = data.clients
    .filter((client) => client.status === "On hold" || client.notes.length > 0)
    .map((client) => ({
      id: client.id,
      name: client.name,
      status: client.status,
      notice: client.status === "On hold" ? "Account on hold in the sample books" : client.notes,
    }));
  return (
    <SampleTablePage
      title="Notices to clients"
      description="Notices derived from sample client status and account notes."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/clients/${row.id}`}
      searchKeys={(row) => [row.name, row.notice, row.status]}
      columns={[
        { key: "name", header: "Client", cell: (row) => row.name },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
        { key: "notice", header: "Notice", cell: (row) => row.notice },
      ]}
    />
  );
}

export function QuotesFollowUpsView() {
  const { data } = usePortal();
  const rows = data.quotes.filter((quote) => quote.status === "Sent");
  return (
    <SampleTablePage
      title="Quote follow-ups"
      description="Sample quotations still awaiting a client response."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/quotes/${row.id}`}
      searchKeys={(row) => [row.number, row.title, clientName(data, row.clientId)]}
      columns={[
        { key: "number", header: "Quote", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "amount", header: "Amount", cell: (row) => formatSar(row.amountSar) },
        { key: "valid", header: "Valid until", cell: (row) => formatDate(row.validUntil) },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function QuotesWonLostView() {
  const { data } = usePortal();
  const rows = data.quotes.filter((quote) => quote.status === "Accepted" || quote.status === "Declined" || quote.status === "Expired");
  return (
    <SampleTablePage
      title="Quotes won and lost"
      description="Accepted, declined, and expired sample quotations."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/quotes/${row.id}`}
      searchKeys={(row) => [row.number, row.title, row.status, clientName(data, row.clientId)]}
      columns={[
        { key: "number", header: "Quote", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "amount", header: "Amount", cell: (row) => formatSar(row.amountSar) },
        { key: "status", header: "Outcome", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function QuotesProformaView() {
  const { data } = usePortal();
  const rows = data.quotes.filter((quote) => quote.status === "Accepted");
  return (
    <SampleTablePage
      title="Proforma invoices"
      description="Sample accepted quotes treated as proforma billing shells."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/quotes/${row.id}`}
      searchKeys={(row) => [row.number, row.title, clientName(data, row.clientId)]}
      columns={[
        { key: "number", header: "Quote", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "service", header: "Service", cell: (row) => row.serviceType },
        { key: "amount", header: "Amount", cell: (row) => formatSar(row.amountSar) },
      ]}
    />
  );
}

export function QuotesCatalogueView() {
  const { data } = usePortal();
  const rows = SERVICE_TYPES.map((service) => {
    const quotes = data.quotes.filter((quote) => quote.serviceType === service);
    const avg = quotes.length ? Math.round(quotes.reduce((sum, quote) => sum + quote.amountSar, 0) / quotes.length) : 0;
    return { id: service, service, quotes: quotes.length, avg };
  });
  return (
    <SampleTablePage
      title="Service catalogue"
      description="Sample service types with quotation counts and average quoted amounts from the books."
      rows={rows}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.service]}
      columns={[
        { key: "service", header: "Service", cell: (row) => row.service },
        { key: "quotes", header: "Sample quotes", cell: (row) => String(row.quotes) },
        { key: "avg", header: "Average quote", cell: (row) => (row.quotes ? formatSar(row.avg) : "—") },
      ]}
    />
  );
}

export function QuotesSocialView() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Social post" description="Sample desk helper for inspection service posts." />
      <SampleEmpty
        title="No sample social posts"
        body="This portal does not publish social content. The sample books stay inside the manager desk."
      />
    </div>
  );
}

export function QuotesTimesheetsView() {
  const { data } = usePortal();
  const rows = data.orders.map((order) => ({
    id: order.id,
    number: order.number,
    desk: deskLabel(data, order.inspectorId),
    date: order.date,
    service: order.serviceType,
    entry: order.status === "Completed" ? "Sample day closed" : "Sample day open",
  }));
  return (
    <SampleTablePage
      title="Timesheets"
      description="Sample attendance against jobs — desk codes only, no personal names."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/orders/${row.id}`}
      searchKeys={(row) => [row.number, row.desk, row.service, row.entry]}
      columns={[
        { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
        { key: "job", header: "Job", cell: (row) => row.number },
        { key: "desk", header: "Desk", cell: (row) => row.desk },
        { key: "service", header: "Service", cell: (row) => row.service },
        { key: "entry", header: "Entry", cell: (row) => row.entry },
      ]}
    />
  );
}

export function QuotesVisitsView() {
  const { data } = usePortal();
  const rows = data.orders.filter((order) => order.status === "Scheduled" || order.status === "In progress" || order.status === "Completed");
  return (
    <SampleTablePage
      title="My visits"
      description="Sample site visits linked to scheduled, in-progress, and completed jobs."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/orders/${row.id}`}
      searchKeys={(row) => [row.number, row.site, deskLabel(data, row.inspectorId)]}
      columns={[
        { key: "number", header: "Job", cell: (row) => row.number },
        { key: "site", header: "Site", cell: (row) => row.site },
        { key: "desk", header: "Desk", cell: (row) => deskLabel(data, row.inspectorId) },
        { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function InvoicesToInvoiceView() {
  const { data } = usePortal();
  const rows = ordersWithoutInvoice(data);
  return (
    <SampleTablePage
      title="To invoice"
      description="Completed sample jobs that are not yet covered by a non-draft invoice."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/orders/${row.id}`}
      searchKeys={(row) => [row.number, row.title, clientName(data, row.clientId)]}
      emptyTitle="Nothing waiting to invoice"
      emptyBody="Every completed sample job is already tied to an invoice, or none are waiting."
      action={<PrimaryLink href="/invoices/new">New invoice</PrimaryLink>}
      columns={[
        { key: "number", header: "Job", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "service", header: "Service", cell: (row) => row.serviceType },
        { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
      ]}
    />
  );
}

export function InvoicesReportView() {
  const { data } = usePortal();
  const byStatus = ["Draft", "Pending", "Paid", "Overdue"].map((status) => {
    const list = data.invoices.filter((invoice) => invoice.status === status);
    return {
      label: status,
      value: String(list.length),
      hint: formatSar(list.reduce((sum, invoice) => sum + invoice.amountSar, 0)),
    };
  });
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Invoice report" description="Counts and totals from the sample invoice book." />
      <SampleCards items={byStatus} />
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#f7f9fb] text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Issued</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.invoices.map((invoice) => (
                <tr key={invoice.id} className="border-t border-line">
                  <td className="px-4 py-3">
                    <Link href={`/invoices/${invoice.id}`} className="font-medium text-navy hover:underline">
                      {invoice.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{clientName(data, invoice.clientId)}</td>
                  <td className="px-4 py-3 tabular-nums">{formatSar(invoice.amountSar)}</td>
                  <td className="px-4 py-3 tabular-nums">{formatDate(invoice.issuedOn)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge value={invoice.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function PaymentsConfirmView() {
  const { data } = usePortal();
  const rows = data.payments.filter((payment) => payment.status === "Pending");
  return (
    <SampleTablePage
      title="Confirm payments"
      description="Sample payment lodgements still pending confirmation."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/payments/${row.id}`}
      searchKeys={(row) => [row.number, row.reference, clientName(data, row.clientId)]}
      emptyTitle="No pending sample payments"
      emptyBody="There are no Pending payment rows in the sample books."
      columns={[
        { key: "number", header: "Payment", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "amount", header: "Amount", cell: (row) => formatSar(row.amountSar) },
        { key: "method", header: "Method", cell: (row) => row.method },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function PaymentsRemindersView() {
  const { data } = usePortal();
  const rows = data.invoices.filter((invoice) => invoice.status === "Overdue" || invoice.status === "Pending");
  return (
    <SampleTablePage
      title="Payment reminders"
      description="Sample invoices that still carry an open balance."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/invoices/${row.id}`}
      searchKeys={(row) => [row.number, clientName(data, row.clientId), row.description]}
      columns={[
        { key: "number", header: "Invoice", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "due", header: "Due", cell: (row) => formatDate(row.dueOn) },
        { key: "owed", header: "Still owed", cell: (row) => formatSar(amountOwed(data, row.id)) },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function PaymentsAgingView() {
  const { data } = usePortal();
  const rows = data.clients
    .map((client) => {
      const open = data.invoices.filter((invoice) => invoice.clientId === client.id && amountOwed(data, invoice.id) > 0);
      const amount = open.reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
      const oldest = open.map((invoice) => invoice.dueOn).sort()[0] ?? "";
      return { id: client.id, name: client.name, amount, oldest, count: open.length };
    })
    .filter((row) => row.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  return (
    <SampleTablePage
      title="Who owes us by age"
      description="Open sample balances with the oldest due date on each account."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/clients/${row.id}`}
      searchKeys={(row) => [row.name]}
      columns={[
        { key: "name", header: "Client", cell: (row) => row.name },
        { key: "amount", header: "Open balance", cell: (row) => formatSar(row.amount) },
        { key: "oldest", header: "Oldest due", cell: (row) => formatDate(row.oldest) },
        { key: "count", header: "Open invoices", cell: (row) => String(row.count) },
      ]}
    />
  );
}

export function PaymentsCashFlowView() {
  const { data } = usePortal();
  const points = revenueSeries(data, "Monthly");
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Cash-flow forecast" description="Sample billed amounts by month from issued invoices (drafts excluded)." />
      <SampleCards
        items={points.map((point) => ({
          label: point.label,
          value: formatSar(point.amount),
          hint: "Sample billed total",
        }))}
      />
    </div>
  );
}

export function PaymentsMethodsView() {
  const { data } = usePortal();
  const methods = ["Bank transfer", "Cheque", "Card"] as const;
  const rows = methods.map((method) => {
    const list = data.payments.filter((payment) => payment.method === method && payment.status === "Received");
    return {
      id: method,
      method,
      count: list.length,
      amount: list.reduce((sum, payment) => sum + payment.amountSar, 0),
    };
  });
  return (
    <SampleTablePage
      title="How clients pay"
      description="Received sample payments grouped by method."
      rows={rows}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.method]}
      columns={[
        { key: "method", header: "Method", cell: (row) => row.method },
        { key: "count", header: "Receipts", cell: (row) => String(row.count) },
        { key: "amount", header: "Amount", cell: (row) => formatSar(row.amount) },
      ]}
    />
  );
}

export function PaymentsStatementsView() {
  const { data } = usePortal();
  const months = [...new Set(data.payments.filter((payment) => payment.status === "Received").map((payment) => payment.paidOn.slice(0, 7)))].sort();
  const rows = months.map((month) => {
    const list = data.payments.filter((payment) => payment.status === "Received" && payment.paidOn.startsWith(month));
    return {
      id: month,
      month: formatMonth(`${month}-01`),
      count: list.length,
      amount: list.reduce((sum, payment) => sum + payment.amountSar, 0),
    };
  });
  return (
    <SampleTablePage
      title="Monthly statements"
      description="Received sample payments rolled up by month."
      rows={rows}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.month]}
      columns={[
        { key: "month", header: "Month", cell: (row) => row.month },
        { key: "count", header: "Receipts", cell: (row) => String(row.count) },
        { key: "amount", header: "Received", cell: (row) => formatSar(row.amount) },
      ]}
    />
  );
}

export function PaymentsFollowUpsView() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Auto follow-ups" description="Sample schedule for payment follow-up reminders." />
      <SampleEmpty
        title="No automatic follow-ups configured"
        body="This demonstration portal does not send live reminders. Use Payment reminders for open sample balances."
      />
    </div>
  );
}
