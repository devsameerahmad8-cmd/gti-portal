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
  SampleFormPage,
  SampleNotice,
  SampleTablePage,
} from "@/components/sample-module";
import { PageHeader, PrimaryLink } from "@/components/page-header";
import { answerPortalQuestion } from "@/lib/ask";
import {
  addDays,
  formatDate,
  formatLong,
  formatMonth,
  formatSar,
  includesQuery,
  karachiTodayIso,
} from "@/lib/format";
import { amountOwed, clientName, deskLabel, orderById, ordersWithoutInvoice } from "@/lib/lookups";
import { revenueSeries } from "@/lib/metrics";
import { SERVICE_TYPES } from "@/lib/types";
import { usePortal } from "@/lib/store";

const field = "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink";

export function AskPortalView() {
  const { data } = usePortal();
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [answer, setAnswer] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const question = q.trim();
    if (!question) {
      setAsked("");
      setAnswer("Enter a short question about the sample books");
      return;
    }
    setAsked(question);
    setAnswer(answerPortalQuestion(data, question));
  }

  return (
    <div className="mx-auto grid max-w-[880px] gap-5">
      <PageHeader
        title="Ask the portal"
        description="Ask a short question about sample jobs, certificates, clients, or billing. Answers are looked up from this demonstration workspace."
      />
      <form onSubmit={submit} className="rounded-2xl border border-line bg-card p-5 shadow-sm">
        <label className="grid gap-2 text-sm font-medium text-ink">
          Question
          <textarea
            value={q}
            onChange={(event) => setQ(event.target.value)}
            rows={4}
            className="rounded-xl border border-line px-3 py-2 text-sm"
            placeholder="Example: How many orders? Pending payments? GTI-PAY-7106?"
          />
        </label>
        <button type="submit" className="mt-4 h-10 rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Ask
        </button>
        {asked ? (
          <div className="mt-5 rounded-xl border border-line bg-[#f7f9fb] px-4 py-3">
            <p className="text-xs font-medium text-muted">Your question</p>
            <p className="mt-1 text-sm text-ink">{asked}</p>
            <p className="mt-4 text-xs font-medium text-muted">Answer from sample books</p>
            <p className="mt-1 text-sm leading-6 text-navy">{answer}</p>
          </div>
        ) : answer ? (
          <p className="mt-4 text-sm text-muted">{answer}</p>
        ) : null}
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
  const { data, addOrder } = usePortal();
  const [clientQuery, setClientQuery] = useState("");
  const [clientId, setClientId] = useState(data.clients[0]?.id ?? "");
  const [serviceType, setServiceType] = useState<(typeof SERVICE_TYPES)[number]>("Inspection");
  const [services, setServices] = useState("Visual inspection");
  const [site, setSite] = useState("Sample site (offline)");
  const [captureNote, setCaptureNote] = useState("");
  const [savedId, setSavedId] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  const clients = data.clients.filter((client) =>
    includesQuery(clientQuery, [client.name, client.code, client.city]),
  );
  const savedOrder = data.orders.find((order) => order.id === savedId);

  return (
    <SampleFormPage
      title="Offline order"
      description="Capture a sample order noted while offline. Saved as a draft job in this demonstration workspace."
    >
      <SampleNotice>Draft jobs appear on the orders list with status New until scheduled.</SampleNotice>
      <form
        className="mt-4 grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!clientId) {
            setError("Choose a sample client");
            return;
          }
          if (!services.trim()) {
            setError("Add at least one service note");
            return;
          }
          const id = addOrder({
            clientId,
            serviceType,
            title: services.trim(),
            site: site.trim() || "Sample site (offline)",
            date: karachiTodayIso(),
            status: "New",
            inspectorId: data.desks.find((desk) => desk.discipline === serviceType)?.id ?? data.desks[0]?.id ?? "",
            recordIssue: "",
            notes: `Offline capture${captureNote.trim() ? `: ${captureNote.trim()}` : "."}`,
          });
          setSavedId(id);
          setConfirm("Draft sample order saved to the orders list.");
          setError("");
          setCaptureNote("");
        }}
      >
        <label className="grid gap-1 text-sm font-medium text-ink">
          Client search
          <input
            value={clientQuery}
            onChange={(event) => setClientQuery(event.target.value)}
            className={field}
            placeholder="Search sample clients"
          />
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Client
          <select value={clientId} onChange={(event) => setClientId(event.target.value)} className={field}>
            {(clientQuery.trim() ? clients : data.clients).map((client) => (
              <option key={client.id} value={client.id}>
                {client.code} · {client.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Order type
          <select
            value={serviceType}
            onChange={(event) => setServiceType(event.target.value as (typeof SERVICE_TYPES)[number])}
            className={field}
          >
            {SERVICE_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Services
          <input value={services} onChange={(event) => setServices(event.target.value)} className={field} />
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Site
          <input value={site} onChange={(event) => setSite(event.target.value)} className={field} />
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Note
          <input
            value={captureNote}
            onChange={(event) => setCaptureNote(event.target.value)}
            className={field}
            placeholder="Optional offline note"
          />
        </label>
        <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Save draft order
        </button>
        {error ? <p className="text-sm text-muted">{error}</p> : null}
        {confirm ? (
          <p className="text-sm text-navy">
            {confirm}
            {savedOrder ? ` ${savedOrder.number}.` : ""}{" "}
            <Link href={savedId ? `/orders/${savedId}` : "/orders"} className="font-medium hover:underline">
              Open order
            </Link>{" "}
            ·{" "}
            <Link href="/orders" className="font-medium hover:underline">
              Orders list
            </Link>
          </p>
        ) : null}
      </form>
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

function startOfWeekMonday(iso: string) {
  const { year, month, day } = (() => {
    const [y, m, d] = iso.split("-").map(Number);
    return { year: y, month: m, day: d };
  })();
  const utc = new Date(Date.UTC(year, month - 1, day));
  const weekday = utc.getUTCDay(); // 0 Sun .. 6 Sat
  const delta = weekday === 0 ? -6 : 1 - weekday;
  utc.setUTCDate(utc.getUTCDate() + delta);
  return utc.toISOString().slice(0, 10);
}

export function OrdersCalendarView() {
  const { data } = usePortal();
  const today = karachiTodayIso();
  const [weekStart, setWeekStart] = useState(() => startOfWeekMonday(today));
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const weekLabel = `${formatDate(days[0])} – ${formatDate(days[6])}`;
  const currentWeek = startOfWeekMonday(today);

  return (
    <div className="mx-auto grid max-w-[1600px] gap-5">
      <PageHeader
        title="Inspector calendar"
        description="Week grid of sample jobs by desk and day."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="h-10 rounded-lg border border-line px-3 text-sm font-medium text-navy"
              onClick={() => setWeekStart(addDays(weekStart, -7))}
            >
              Previous week
            </button>
            <button
              type="button"
              className="h-10 rounded-lg border border-line px-3 text-sm font-medium text-navy"
              onClick={() => setWeekStart(currentWeek)}
            >
              This week
            </button>
            <button
              type="button"
              className="h-10 rounded-lg border border-line px-3 text-sm font-medium text-navy"
              onClick={() => setWeekStart(addDays(weekStart, 7))}
            >
              Next week
            </button>
          </div>
        }
      />
      <p className="text-sm text-muted">
        Week of <span className="font-medium text-ink">{weekLabel}</span>
        {weekStart === currentWeek ? " · current week" : ""}
      </p>
      <div className="overflow-x-auto rounded-2xl border border-line bg-card shadow-sm">
        <table className="w-full min-w-[960px] border-collapse text-left text-sm">
          <thead className="bg-[#f7f9fb] text-xs text-muted">
            <tr>
              <th className="sticky left-0 z-10 bg-[#f7f9fb] px-3 py-3 font-medium">Desk</th>
              {days.map((day) => (
                <th key={day} className="px-3 py-3 font-medium">
                  <span className="block">{formatLong(day).split(",")[0]}</span>
                  <span className="mt-0.5 block tabular-nums text-ink">{formatDate(day)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.desks.map((desk) => (
              <tr key={desk.id} className="border-t border-line align-top">
                <th className="sticky left-0 z-10 bg-card px-3 py-3 text-left text-sm font-medium text-navy">
                  {desk.code}
                  <span className="mt-1 block text-xs font-normal text-muted">{desk.discipline}</span>
                </th>
                {days.map((day) => {
                  const jobs = data.orders.filter(
                    (order) => order.inspectorId === desk.id && order.date === day,
                  );
                  return (
                    <td key={day} className="px-2 py-2">
                      <ul className="grid min-h-16 gap-1">
                        {jobs.map((order) => (
                          <li key={order.id}>
                            <Link
                              href={`/orders/${order.id}`}
                              className="block rounded-lg border border-line bg-[#fbfcfd] px-2 py-1.5 hover:border-navy/30"
                            >
                              <span className="block text-xs font-medium text-navy">{order.number}</span>
                              <span className="mt-0.5 block truncate text-[11px] text-muted">{order.site}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClientsMessagesView() {
  const { data, addMessage, sendMessage } = usePortal();
  const [clientId, setClientId] = useState(data.clients[0]?.id ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [note, setNote] = useState("");

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Messages" description="Sample client message tray for the manager desk." />
      <form
        className="grid gap-4 rounded-2xl border border-line bg-card p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          if (!subject.trim() || !body.trim()) {
            setNote("Add a subject and message body");
            return;
          }
          const id = addMessage({
            clientId,
            subject: subject.trim(),
            body: body.trim(),
            status: "Draft",
            sentOn: "",
          });
          sendMessage(id);
          setSubject("");
          setBody("");
          setNote("Sample message marked Sent.");
        }}
      >
        <h2 className="text-sm font-medium text-navy">Compose</h2>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Client
          <select value={clientId} onChange={(event) => setClientId(event.target.value)} className={field}>
            {data.clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Subject
          <input value={subject} onChange={(event) => setSubject(event.target.value)} className={field} />
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Message
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            className="rounded-lg border border-line px-3 py-2 text-sm"
          />
        </label>
        <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Send sample message
        </button>
        {note ? <p className="text-sm text-muted">{note}</p> : null}
      </form>
      <SampleTablePage
        title="Message log"
        description="Sample messages held in this browser store."
        rows={data.messages}
        rowKey={(row) => row.id}
        searchKeys={(row) => [row.subject, row.body, clientName(data, row.clientId), row.status]}
        columns={[
          { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
          { key: "subject", header: "Subject", cell: (row) => row.subject },
          { key: "status", header: "Status", cell: (row) => row.status },
          { key: "sent", header: "Sent", cell: (row) => formatDate(row.sentOn) },
        ]}
      />
    </div>
  );
}

export function ClientsFeedbackView() {
  const { data, addFeedback, reviewFeedback } = usePortal();
  const [clientId, setClientId] = useState(data.clients[0]?.id ?? "");
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [note, setNote] = useState("");

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Client feedback" description="Sample feedback register for demonstration only." />
      <form
        className="grid gap-4 rounded-2xl border border-line bg-card p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          if (!comment.trim()) {
            setNote("Add a short feedback comment");
            return;
          }
          addFeedback({
            clientId,
            rating: Math.min(5, Math.max(1, Number(rating) || 1)),
            comment: comment.trim(),
            recordedOn: karachiTodayIso(),
            status: "New",
          });
          setComment("");
          setNote("Sample feedback recorded.");
        }}
      >
        <h2 className="text-sm font-medium text-navy">Add feedback</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium text-ink">
            Client
            <select value={clientId} onChange={(event) => setClientId(event.target.value)} className={field}>
              {data.clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Rating (1–5)
            <input type="number" min="1" max="5" value={rating} onChange={(event) => setRating(event.target.value)} className={field} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Comment
          <input value={comment} onChange={(event) => setComment(event.target.value)} className={field} />
        </label>
        <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Save feedback
        </button>
        {note ? <p className="text-sm text-muted">{note}</p> : null}
      </form>
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-[#f7f9fb] text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Client</th>
              <th className="px-4 py-3 font-medium">Rating</th>
              <th className="px-4 py-3 font-medium">Comment</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {data.feedback.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className="px-4 py-3">{clientName(data, row.clientId)}</td>
                <td className="px-4 py-3 tabular-nums">{row.rating}</td>
                <td className="px-4 py-3">{row.comment}</td>
                <td className="px-4 py-3">{row.status}</td>
                <td className="px-4 py-3">
                  {row.status === "New" ? (
                    <button
                      type="button"
                      className="rounded-lg border border-line px-3 py-1.5 text-sm text-navy"
                      onClick={() => reviewFeedback(row.id)}
                    >
                      Mark reviewed
                    </button>
                  ) : (
                    <span className="text-xs text-muted">Done</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
  const { data, addSocialPost, publishSocialPost } = usePortal();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [note, setNote] = useState("");

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Social post" description="Sample desk helper for inspection service posts." />
      <form
        className="grid gap-4 rounded-2xl border border-line bg-card p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          if (!title.trim() || !body.trim()) {
            setNote("Add a title and post body");
            return;
          }
          addSocialPost({
            title: title.trim(),
            body: body.trim(),
            status: "Draft",
            createdOn: karachiTodayIso(),
          });
          setTitle("");
          setBody("");
          setNote("Sample draft post saved.");
        }}
      >
        <h2 className="text-sm font-medium text-navy">New draft</h2>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} className={field} />
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Body
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            className="rounded-lg border border-line px-3 py-2 text-sm"
          />
        </label>
        <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Save draft
        </button>
        {note ? <p className="text-sm text-muted">{note}</p> : null}
      </form>
      <div className="grid gap-3">
        {data.socialPosts.map((post) => (
          <article key={post.id} className="rounded-2xl border border-line bg-card p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium text-navy">{post.title}</h3>
                <p className="mt-2 text-sm text-ink">{post.body}</p>
                <p className="mt-3 text-xs text-muted">
                  {post.status} · {formatDate(post.createdOn)}
                </p>
              </div>
              {post.status === "Draft" ? (
                <button
                  type="button"
                  className="h-9 rounded-lg bg-navy px-3 text-sm font-medium text-white"
                  onClick={() => {
                    publishSocialPost(post.id);
                    setNote(`Posted “${post.title}” in the sample desk.`);
                  }}
                >
                  Post draft
                </button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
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
  const { data, updatePaymentStatus } = usePortal();
  const rows = data.payments.filter((payment) => payment.status === "Pending");
  const [note, setNote] = useState("");

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader
        title="Confirm payments"
        description="Sample payment lodgements still pending confirmation."
      />
      <SampleCards
        items={[
          {
            label: "Pending",
            value: String(rows.length),
            hint: rows.length ? "Awaiting confirm action" : "None waiting",
          },
        ]}
      />
      {note ? <p className="text-sm text-navy">{note}</p> : null}
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-card px-6 py-14 text-center text-sm text-muted">
          No pending sample payments.
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#f7f9fb] text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Method</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((payment) => (
                <tr key={payment.id} className="border-t border-line">
                  <td className="px-4 py-3">
                    <Link href={`/payments/${payment.id}`} className="font-medium text-navy hover:underline">
                      {payment.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{clientName(data, payment.clientId)}</td>
                  <td className="px-4 py-3 tabular-nums">{formatSar(payment.amountSar)}</td>
                  <td className="px-4 py-3">{payment.method}</td>
                  <td className="px-4 py-3">
                    <StatusBadge value={payment.status} />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="h-9 rounded-lg bg-navy px-3 text-sm font-medium text-white"
                      onClick={() => {
                        updatePaymentStatus(payment.id, "Received");
                        setNote(`${payment.number} confirmed as Received · ${formatSar(payment.amountSar)}.`);
                      }}
                    >
                      Confirm
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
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
  const { data, addFollowUp, markFollowUpSent } = usePortal();
  const openInvoices = data.invoices.filter(
    (invoice) => invoice.status === "Pending" || invoice.status === "Overdue",
  );
  const [invoiceId, setInvoiceId] = useState(openInvoices[0]?.id ?? "");
  const [channel, setChannel] = useState<"Email" | "Phone" | "Portal note">("Email");
  const [nextOn, setNextOn] = useState(karachiTodayIso());
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Auto follow-ups" description="Sample schedule for payment follow-up reminders." />
      <form
        className="grid gap-4 rounded-2xl border border-line bg-card p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          const invoice = data.invoices.find((item) => item.id === invoiceId);
          if (!invoice) {
            setConfirm("Choose an open sample invoice");
            return;
          }
          addFollowUp({
            invoiceId: invoice.id,
            clientId: invoice.clientId,
            nextOn,
            channel,
            status: "Scheduled",
            note: note.trim() || `Sample follow-up for ${invoice.number}`,
          });
          setNote("");
          setConfirm(`Follow-up scheduled for ${invoice.number}.`);
        }}
      >
        <h2 className="text-sm font-medium text-navy">Schedule follow-up</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1 text-sm font-medium text-ink">
            Invoice
            <select value={invoiceId} onChange={(event) => setInvoiceId(event.target.value)} className={field}>
              {openInvoices.map((invoice) => (
                <option key={invoice.id} value={invoice.id}>
                  {invoice.number} · {clientName(data, invoice.clientId)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Channel
            <select
              value={channel}
              onChange={(event) => setChannel(event.target.value as "Email" | "Phone" | "Portal note")}
              className={field}
            >
              <option value="Email">Email</option>
              <option value="Phone">Phone</option>
              <option value="Portal note">Portal note</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Next on
            <input type="date" value={nextOn} onChange={(event) => setNextOn(event.target.value)} className={field} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Note
          <input value={note} onChange={(event) => setNote(event.target.value)} className={field} />
        </label>
        <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Schedule
        </button>
        {confirm ? <p className="text-sm text-muted">{confirm}</p> : null}
      </form>
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-[#f7f9fb] text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Client</th>
              <th className="px-4 py-3 font-medium">Invoice</th>
              <th className="px-4 py-3 font-medium">Next on</th>
              <th className="px-4 py-3 font-medium">Channel</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {data.followUps.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className="px-4 py-3">{clientName(data, row.clientId)}</td>
                <td className="px-4 py-3">
                  <Link href={`/invoices/${row.invoiceId}`} className="text-navy hover:underline">
                    {data.invoices.find((invoice) => invoice.id === row.invoiceId)?.number ?? row.invoiceId}
                  </Link>
                </td>
                <td className="px-4 py-3 tabular-nums">{formatDate(row.nextOn)}</td>
                <td className="px-4 py-3">{row.channel}</td>
                <td className="px-4 py-3">{row.status}</td>
                <td className="px-4 py-3">
                  {row.status === "Scheduled" ? (
                    <button
                      type="button"
                      className="rounded-lg border border-line px-3 py-1.5 text-sm text-navy"
                      onClick={() => markFollowUpSent(row.id)}
                    >
                      Mark sent
                    </button>
                  ) : (
                    <span className="text-xs text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
