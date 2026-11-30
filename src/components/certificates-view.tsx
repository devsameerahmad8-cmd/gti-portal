"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { DetailFrame, FactGrid, MissingRecord, PageHeader, Panel, PrimaryLink } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useListFilters } from "@/components/use-list-filters";
import { VerifyQr } from "@/components/verify-qr";
import { ShieldMark } from "@/components/logo";
import { formatDate, inDateRange, includesQuery, riyadhTodayIso } from "@/lib/format";
import { clientName, orderById } from "@/lib/lookups";
import { usePortal } from "@/lib/store";
import { CERTIFICATE_RESULTS, CERTIFICATE_STATUSES, type CertificateResult } from "@/lib/types";

export function CertificatesList() {
  const { data } = usePortal();
  const filters = useListFilters();
  const [selected, setSelected] = useState<string[]>([]);
  const rows = useMemo(() => {
    return data.certificates
      .filter((certificate) => {
        if (filters.status !== "All" && certificate.status !== filters.status) return false;
        if (!inDateRange(certificate.openedOn, filters.from, filters.to)) return false;
        const order = orderById(data, certificate.orderId);
        return includesQuery(filters.search, [certificate.number, certificate.title, certificate.verificationCode, certificate.method, clientName(data, certificate.clientId), order?.number ?? ""]);
      })
      .sort((a, b) => {
        if (filters.sort === "date-asc") return a.openedOn.localeCompare(b.openedOn);
        if (filters.sort === "name-asc") return clientName(data, a.clientId).localeCompare(clientName(data, b.clientId));
        if (filters.sort === "status") return a.status.localeCompare(b.status);
        return b.openedOn.localeCompare(a.openedOn) || b.number.localeCompare(a.number);
      });
  }, [data, filters]);

  const selectedCerts = rows.filter((certificate) => selected.includes(certificate.id));
  return (
    <div className="grid gap-5">
      <div className="grid gap-5 print:hidden">
        <PageHeader title="Certificates" description="Review, approve, and issue sample certificates. Issued records carry a verification link." />
        <FilterBar
          {...filters}
          onSearch={filters.setSearch}
          onStatus={filters.setStatus}
          onFrom={filters.setFrom}
          onTo={filters.setTo}
          onSort={filters.setSort}
          searchPlaceholder="Search certificate, client, or code"
          statuses={["All", ...CERTIFICATE_STATUSES]}
          sorts={[
            { value: "date-desc", label: "Newest opened" },
            { value: "date-asc", label: "Oldest opened" },
            { value: "name-asc", label: "Client name" },
            { value: "status", label: "Status" },
          ]}
          countLabel={`${rows.length} certificates`}
        />
        <div className="rounded-2xl border border-line bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium text-navy">Bulk print</h2>
              <p className="mt-1 text-xs text-muted">Tick certificates below, then print them together.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="h-9 rounded-lg border border-line px-3 text-sm"
                onClick={() => setSelected(rows.map((certificate) => certificate.id))}
              >
                Select all
              </button>
              <button
                type="button"
                className="h-9 rounded-lg border border-line px-3 text-sm"
                onClick={() => setSelected([])}
              >
                Clear
              </button>
              <button
                type="button"
                className="h-9 rounded-lg bg-navy px-3 text-sm font-medium text-white disabled:opacity-40"
                disabled={selectedCerts.length === 0}
                onClick={() => window.print()}
              >
                Print selected ({selectedCerts.length})
              </button>
            </div>
          </div>
          <div className="mt-3 flex max-h-40 flex-wrap gap-2 overflow-y-auto">
            {rows.map((certificate) => (
              <label key={certificate.id} className="flex items-center gap-2 rounded-lg border border-line px-2 py-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={selected.includes(certificate.id)}
                  onChange={(event) =>
                    setSelected((current) =>
                      event.target.checked
                        ? [...current, certificate.id]
                        : current.filter((id) => id !== certificate.id),
                    )
                  }
                />
                {certificate.number}
              </label>
            ))}
          </div>
        </div>
        <DataTable
          caption="Certificates"
          rows={rows}
          rowKey={(certificate) => certificate.id}
          href={(certificate) => `/certificates/${certificate.id}`}
          empty="No certificates match these filters."
          columns={[
            { key: "number", header: "Certificate", cell: (certificate) => certificate.number },
            { key: "client", header: "Client", cell: (certificate) => clientName(data, certificate.clientId) },
            { key: "title", header: "Subject", cell: (certificate) => certificate.title },
            { key: "date", header: "Opened", cell: (certificate) => formatDate(certificate.openedOn) },
            { key: "status", header: "Status", cell: (certificate) => <StatusBadge value={certificate.status} /> },
          ]}
        />
      </div>
      <div className="hidden print:block">
        <h1 className="text-xl font-semibold">GTI — Bulk certificate print (sample)</h1>
        <p className="mt-1 text-sm">Printed {formatDate(riyadhTodayIso())} · {selectedCerts.length} certificates</p>
        {selectedCerts.map((certificate) => (
          <section key={certificate.id} className="mt-6 border-t border-black pt-4">
            <h2 className="text-base font-semibold">{certificate.number} — {certificate.title}</h2>
            <p className="mt-1 text-sm">Client: {clientName(data, certificate.clientId)}</p>
            <p className="text-sm">Method: {certificate.method}</p>
            <p className="text-sm">Result: {certificate.result} · Status: {certificate.status}</p>
            <p className="text-sm">Opened: {formatDate(certificate.openedOn)} · Approved: {formatDate(certificate.approvedOn)} · Issued: {formatDate(certificate.issuedOn)} · Expiry: {formatDate(certificate.expiryOn)}</p>
            <p className="text-sm">Verification code: {certificate.verificationCode}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

export function CertificateDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, approveCertificate, issueCertificate, rejectCertificate, returnCertificateToWaiting, deleteCertificate, setCertificateResult } = usePortal();
  const certificate = data.certificates.find((item) => item.id === params.id);
  const [message, setMessage] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  if (!certificate) return <MissingRecord href="/certificates" label="Back to certificates" />;
  const order = orderById(data, certificate.orderId);
  const inspection = data.inspectionRecords.find((record) => record.id === certificate.inspectionId)
    ?? data.inspectionRecords.find((record) => record.orderId === certificate.orderId);

  return (
    <DetailFrame
      backHref="/certificates"
      backLabel="Certificates"
      kicker={certificate.number}
      title={certificate.title}
      badge={<StatusBadge value={certificate.status} />}
      actions={
        <span className="flex flex-wrap gap-2">
          <PrimaryLink href={`/certificates/${certificate.id}/pdf`}>PDF view</PrimaryLink>
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm text-rose-800"
            onClick={() => {
              deleteCertificate(certificate.id);
              router.push("/certificates");
            }}
          >
            Delete certificate
          </button>
        </span>
      }
    >
      <FactGrid
        items={[
          { label: "Client", value: <Link href={`/clients/${certificate.clientId}`} className="text-navy">{clientName(data, certificate.clientId)}</Link> },
          { label: "Job", value: order ? <Link href={`/orders/${order.id}`} className="text-navy">{order.number}</Link> : "—" },
          { label: "Service", value: order?.serviceType ?? "—" },
          { label: "Method", value: certificate.method },
          { label: "Opened", value: formatDate(certificate.openedOn) },
          { label: "Approved", value: formatDate(certificate.approvedOn) },
          { label: "Issued", value: formatDate(certificate.issuedOn) },
          { label: "Expiry", value: formatDate(certificate.expiryOn) },
        ]}
      />
      <Panel title="Status flow">
        <p className="text-sm text-muted">Waiting, then approved, then issued.</p>
        <label className="mt-4 grid max-w-xs gap-1 text-sm font-medium">
          Result
          <select
            value={certificate.result}
            onChange={(event) => setCertificateResult(certificate.id, event.target.value as CertificateResult)}
            className="h-10 rounded-lg border border-line px-3"
            disabled={certificate.status === "Issued"}
          >
            {CERTIFICATE_RESULTS.map((result) => (
              <option key={result}>{result}</option>
            ))}
          </select>
        </label>
        <div className="mt-4 flex flex-wrap gap-3">
          {certificate.status === "Waiting" ? (
            <>
              <button type="button" className="rounded-lg bg-navy px-4 py-2 text-sm text-white" onClick={() => approveCertificate(certificate.id)}>
                Approve certificate
              </button>
              <button
                type="button"
                className="rounded-lg border border-line bg-card px-4 py-2 text-sm text-rose-800"
                onClick={() => setRejecting(true)}
              >
                Reject / return to inspector
              </button>
            </>
          ) : null}
          {certificate.status === "Rejected" ? (
            <button
              type="button"
              className="rounded-lg bg-navy px-4 py-2 text-sm text-white"
              onClick={() => {
                returnCertificateToWaiting(certificate.id);
                setMessage("Certificate returned to Waiting for review.");
              }}
            >
              Return to Waiting
            </button>
          ) : null}
          {certificate.status === "Approved" ? (
            <button
              type="button"
              className="rounded-lg bg-navy px-4 py-2 text-sm text-white"
              onClick={() => setMessage(issueCertificate(certificate.id) ?? "")}
            >
              Issue certificate
            </button>
          ) : null}
          {certificate.status === "Issued" ? <StatusBadge value="Issued" /> : null}
        </div>
        {certificate.status === "Rejected" && certificate.rejectionNote ? (
          <p className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-950">
            Rejected: {certificate.rejectionNote}
          </p>
        ) : null}
        {rejecting ? (
          <span className="mt-4 grid max-w-md gap-2">
            <input
              value={rejectNote}
              onChange={(event) => setRejectNote(event.target.value)}
              placeholder="Reason for rejection"
              className="h-10 rounded-lg border border-line px-3 text-sm"
            />
            <span className="flex gap-2">
              <button
                type="button"
                className="rounded-lg bg-rose-800 px-4 py-2 text-sm text-white"
                onClick={() => {
                  rejectCertificate(certificate.id, rejectNote.trim() || "Returned by manager review.");
                  setRejecting(false);
                  setMessage("Certificate rejected and returned to the inspector.");
                }}
              >
                Confirm reject
              </button>
              <button type="button" className="rounded-lg border border-line px-4 py-2 text-sm" onClick={() => setRejecting(false)}>
                Cancel
              </button>
            </span>
          </span>
        ) : null}
        {message ? <p className="mt-3 text-sm text-rose-800">{message}</p> : null}
      </Panel>
      {inspection ? (
        <Panel title="Inspection record">
          <p className="text-sm leading-6 text-ink">
            Result <strong>{inspection.result}</strong> · {formatDate(inspection.date)}
          </p>
          <p className="mt-2 text-sm text-muted">Readings: {inspection.readings || "—"}</p>
          <p className="mt-1 text-sm text-muted">Measurements: {inspection.measurements || "—"}</p>
          <p className="mt-1 text-sm text-muted">
            Photos: {inspection.photos.length ? inspection.photos.join(", ") : "None"} · Signed by {inspection.signature || "not signed"}
          </p>
        </Panel>
      ) : null}
      <Panel title="Verification">
        {certificate.status === "Issued" ? (
          <VerifyQr code={certificate.verificationCode} />
        ) : (
          <p className="text-sm text-muted">The verification link is published when the certificate is issued. Code reserved: {certificate.verificationCode}</p>
        )}
      </Panel>
    </DetailFrame>
  );
}

export function CertificatePdf() {
  const params = useParams<{ id: string }>();
  const { data } = usePortal();
  const certificate = data.certificates.find((item) => item.id === params.id);
  if (!certificate) return <MissingRecord href="/certificates" label="Back to certificates" />;
  const order = orderById(data, certificate.orderId);

  return (
    <div className="grid gap-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href={`/certificates/${certificate.id}`} className="text-sm font-medium text-navy">
          Back to certificate
        </Link>
        <button type="button" onClick={() => window.print()} className="rounded-lg bg-navy px-4 py-2 text-sm text-white">
          Print / Save as PDF
        </button>
      </div>
      <article className="mx-auto w-full max-w-3xl border border-line bg-white px-6 py-8 sm:px-10">
        <header className="flex items-center justify-between gap-4 border-b border-navy pb-5">
          <div className="flex items-center gap-3 text-navy">
            <ShieldMark />
            <div>
              <p className="text-sm font-semibold tracking-[0.16em]">GULF TECHNICAL INSPECTION</p>
              <p className="text-xs text-muted">Inspection certificate · Sample document</p>
            </div>
          </div>
          <StatusBadge value={certificate.status} />
        </header>
        <h1 className="mt-6 text-2xl font-semibold text-navy">{certificate.title}</h1>
        <p className="mt-1 font-mono text-sm text-muted">{certificate.number}</p>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            ["Client", clientName(data, certificate.clientId)],
            ["Job", order?.number ?? "—"],
            ["Service", order?.serviceType ?? "—"],
            ["Method", certificate.method],
            ["Result", certificate.result],
            ["Opened", formatDate(certificate.openedOn)],
            ["Approved", formatDate(certificate.approvedOn)],
            ["Issued", formatDate(certificate.issuedOn)],
            ["Expiry", formatDate(certificate.expiryOn)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs uppercase tracking-[0.14em] text-muted">{label}</dt>
              <dd className="mt-1 text-sm text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 border-t border-line pt-6">
          {certificate.status === "Issued" ? <VerifyQr code={certificate.verificationCode} /> : <p className="text-sm text-muted">This sample certificate is not issued yet, so the public verification page stays closed.</p>}
        </div>
        <p className="mt-8 text-xs leading-5 text-muted">Sample certificate for the GTI portal demonstration. It is not a legal inspection document.</p>
      </article>
    </div>
  );
}

export function VerifyScreen() {
  const params = useParams<{ code: string }>();
  const { data } = usePortal();
  const code = decodeURIComponent(params.code ?? "");
  const certificate = data.certificates.find((item) => item.verificationCode.toLowerCase() === code.toLowerCase());
  const order = certificate ? orderById(data, certificate.orderId) : undefined;

  return (
    <div className="min-h-screen bg-canvas px-4 py-10">
      <div className="mx-auto max-w-xl rounded-2xl border border-line bg-card p-6 sm:p-8">
        <div className="flex items-center gap-3 text-navy">
          <ShieldMark />
          <div>
            <p className="text-sm font-semibold tracking-[0.16em]">GTI</p>
            <p className="text-xs text-muted">Certificate verification</p>
          </div>
        </div>
        {!certificate || certificate.status !== "Issued" ? (
          <p className="mt-8 text-sm leading-6 text-ink">No issued sample certificate matches this code.</p>
        ) : certificate.result === "Unsatisfactory" ? (
          <div className="mt-8 grid gap-4">
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-950">
              Result: Unsatisfactory — this inspection did not pass. Do not treat this certificate as a pass.
            </p>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">Sample record</p>
              <h1 className="mt-1 text-2xl font-semibold text-navy">{certificate.number}</h1>
            </div>
            <FactGrid
              items={[
                { label: "Status", value: certificate.status },
                { label: "Client", value: clientName(data, certificate.clientId) },
                { label: "Subject", value: certificate.title },
                { label: "Service", value: order?.serviceType ?? "—" },
                { label: "Result", value: certificate.result },
                { label: "Issued", value: formatDate(certificate.issuedOn) },
              ]}
            />
            <p className="text-sm leading-6 text-muted">This page confirms a sample certificate in the GTI portal. It is not a legal verification.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">Sample record</p>
              <h1 className="mt-1 text-2xl font-semibold text-navy">{certificate.number}</h1>
            </div>
            <FactGrid
              items={[
                { label: "Status", value: certificate.status },
                { label: "Client", value: clientName(data, certificate.clientId) },
                { label: "Subject", value: certificate.title },
                { label: "Service", value: order?.serviceType ?? "—" },
                { label: "Result", value: certificate.result },
                { label: "Issued", value: formatDate(certificate.issuedOn) },
              ]}
            />
            <p className="text-sm leading-6 text-muted">This page confirms a sample certificate in the GTI portal. It is not a legal verification.</p>
          </div>
        )}
      </div>
    </div>
  );
}
