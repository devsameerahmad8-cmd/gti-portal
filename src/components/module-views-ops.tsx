"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import {
  SampleCards,
  SampleEmpty,
  SampleFormPage,
  SampleNotice,
  SampleTablePage,
} from "@/components/sample-module";
import { PageHeader, PrimaryLink } from "@/components/page-header";
import { formatDate, formatSar } from "@/lib/format";
import { clientName, deskLabel } from "@/lib/lookups";
import { reportSummaries } from "@/lib/metrics";
import { usePortal } from "@/lib/store";

const field = "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink";

export function TeamEmployeesView() {
  const { data } = usePortal();
  return (
    <SampleTablePage
      title="Employees"
      description="Sample desks treated as the employee register. Desk codes only — no personal names."
      rows={data.desks}
      rowKey={(row) => row.id}
      href={(row) => `/team/${row.id}`}
      searchKeys={(row) => [row.code, row.role, row.discipline, row.base, row.status]}
      columns={[
        { key: "code", header: "Desk", cell: (row) => row.code },
        { key: "role", header: "Role", cell: (row) => row.role },
        { key: "discipline", header: "Discipline", cell: (row) => row.discipline },
        { key: "base", header: "Base", cell: (row) => row.base },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function TeamSalaryView() {
  return (
    <SampleFormPage
      title="Record salary"
      description="Sample payroll note for a desk. Demonstration only — no live payroll posting."
    >
      <SampleNotice>Salary figures are not stored in the GTI sample books. Use desk codes only.</SampleNotice>
      <p className="mt-4 text-sm text-muted">Open the employee register to choose a desk, then keep payroll outside this portal.</p>
      <div className="mt-4">
        <PrimaryLink href="/team/employees">Open employees</PrimaryLink>
      </div>
    </SampleFormPage>
  );
}

export function TeamTodosView() {
  const { data } = usePortal();
  const rows = [
    ...data.orders
      .filter((order) => order.recordIssue)
      .map((order) => ({
        id: `issue-${order.id}`,
        item: `Correct record on ${order.number}`,
        desk: deskLabel(data, order.inspectorId),
        status: "Open sample task",
      })),
    ...data.certificates
      .filter((certificate) => certificate.status === "Waiting")
      .map((certificate) => ({
        id: `cert-${certificate.id}`,
        item: `Review ${certificate.number}`,
        desk: "Review desk",
        status: "Waiting",
      })),
  ];
  return (
    <SampleTablePage
      title="To-dos"
      description="Sample tasks derived from record issues and waiting certificates."
      rows={rows}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.item, row.desk, row.status]}
      emptyTitle="No sample to-dos"
      emptyBody="There are no open record issues or waiting certificates to turn into tasks."
      columns={[
        { key: "item", header: "Task", cell: (row) => row.item },
        { key: "desk", header: "Desk", cell: (row) => row.desk },
        { key: "status", header: "Status", cell: (row) => row.status },
      ]}
    />
  );
}

export function TeamLeaveView() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Leave" description="Sample leave register for inspection desks." />
      <SampleEmpty
        title="No sample leave records"
        body="Leave is not loaded in the GTI sample books. Desk availability still appears on the inspectors page."
      />
    </div>
  );
}

export function TeamAttendanceView() {
  const { data } = usePortal();
  const rows = data.desks.map((desk) => ({
    id: desk.id,
    code: desk.code,
    base: desk.base,
    status: desk.status,
    mark: desk.status === "Off duty" ? "Not marked present" : "Present on sample roster",
  }));
  return (
    <SampleTablePage
      title="Attendance"
      description="Sample attendance marks derived from desk status."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/team/${row.id}`}
      searchKeys={(row) => [row.code, row.base, row.mark, row.status]}
      columns={[
        { key: "code", header: "Desk", cell: (row) => row.code },
        { key: "base", header: "Base", cell: (row) => row.base },
        { key: "status", header: "Desk status", cell: (row) => <StatusBadge value={row.status} /> },
        { key: "mark", header: "Attendance", cell: (row) => row.mark },
      ]}
    />
  );
}

export function TeamPettyCashView() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Petty cash" description="Sample petty-cash book for the manager desk." />
      <SampleEmpty
        title="No sample petty-cash lines"
        body="Petty cash is not part of the loaded sample registers. Payments stay on the payments module."
      />
    </div>
  );
}

export function TeamTravelView() {
  const { data } = usePortal();
  const rows = data.orders.map((order) => ({
    id: order.id,
    number: order.number,
    site: order.site,
    desk: deskLabel(data, order.inspectorId),
    date: order.date,
  }));
  return (
    <SampleTablePage
      title="Travel log"
      description="Sample site travel implied by job locations and assigned desks."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/orders/${row.id}`}
      searchKeys={(row) => [row.number, row.site, row.desk]}
      columns={[
        { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
        { key: "job", header: "Job", cell: (row) => row.number },
        { key: "site", header: "Site", cell: (row) => row.site },
        { key: "desk", header: "Desk", cell: (row) => row.desk },
      ]}
    />
  );
}

export function TeamCashHandoverView() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Cash handover" description="Sample cash handover sheet between desks." />
      <SampleEmpty
        title="No sample handovers"
        body="Cash handover slips are not loaded in this demonstration. Use payments received for cleared sample receipts."
      />
    </div>
  );
}

export function TeamRecordExpenseView() {
  const { data } = usePortal();
  const [deskId, setDeskId] = useState(data.desks[0]?.id ?? "");
  const [note, setNote] = useState("");
  return (
    <SampleFormPage
      title="Record expense"
      description="Note a sample desk expense. Demonstration only."
    >
      <form
        className="grid gap-4"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          const desk = data.desks.find((item) => item.id === deskId);
          setNote(desk ? `Sample expense noted against ${desk.code}. Not posted outside this browser.` : "Choose a desk");
        }}
      >
        <label className="grid gap-1 text-sm font-medium text-ink">
          Desk
          <select value={deskId} onChange={(event) => setDeskId(event.target.value)} className={field}>
            {data.desks.map((desk) => (
              <option key={desk.id} value={desk.id}>
                {desk.code} · {desk.role}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Note
          <input className={field} placeholder="Sample travel or site expense note" />
        </label>
        <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Save sample note
        </button>
        {note ? <p className="text-sm text-muted">{note}</p> : null}
      </form>
    </SampleFormPage>
  );
}

export function TeamExpensesView() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader
        title="Expenses"
        description="Sample expense list for inspection desks."
        action={<PrimaryLink href="/team/record-expense">Record expense</PrimaryLink>}
      />
      <SampleEmpty
        title="No sample expenses listed"
        body="Expense lines are not stored in the loaded sample books. Use Record expense for a demonstration note."
      />
    </div>
  );
}

export function TeamLedgersView() {
  const { data } = usePortal();
  const rows = data.desks.map((desk) => {
    const jobs = data.orders.filter((order) => order.inspectorId === desk.id);
    return {
      id: desk.id,
      code: desk.code,
      jobs: jobs.length,
      open: jobs.filter((order) => order.status === "In progress" || order.status === "Scheduled").length,
      completed: jobs.filter((order) => order.status === "Completed").length,
    };
  });
  return (
    <SampleTablePage
      title="Employee ledgers"
      description="Sample job counts by desk — activity ledger without personal names."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/team/${row.id}`}
      searchKeys={(row) => [row.code]}
      columns={[
        { key: "code", header: "Desk", cell: (row) => row.code },
        { key: "jobs", header: "Jobs", cell: (row) => String(row.jobs) },
        { key: "open", header: "Open", cell: (row) => String(row.open) },
        { key: "completed", header: "Completed", cell: (row) => String(row.completed) },
      ]}
    />
  );
}

export function RegistersQualificationsView() {
  const { data } = usePortal();
  const rows = data.desks.map((desk) => ({
    id: desk.id,
    code: desk.code,
    discipline: desk.discipline,
    role: desk.role,
    note: `Sample qualification cover for ${desk.discipline}`,
  }));
  return (
    <SampleTablePage
      title="Inspector qualifications"
      description="Sample qualification cover inferred from desk disciplines."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/team/${row.id}`}
      searchKeys={(row) => [row.code, row.discipline, row.role, row.note]}
      columns={[
        { key: "code", header: "Desk", cell: (row) => row.code },
        { key: "role", header: "Role", cell: (row) => row.role },
        { key: "discipline", header: "Discipline", cell: (row) => row.discipline },
        { key: "note", header: "Cover", cell: (row) => row.note },
      ]}
    />
  );
}

export function RegistersDocumentsView() {
  const rows = [
    { id: "doc1", name: "Sample quality manual index", kind: "Company document", status: "On file (sample)" },
    { id: "doc2", name: "Sample HSE notice pack", kind: "Company document", status: "On file (sample)" },
    { id: "doc3", name: "Sample calibration procedure index", kind: "Company document", status: "On file (sample)" },
  ];
  return (
    <SampleTablePage
      title="Company documents"
      description="Short clearly marked sample document index — titles only, no external files."
      rows={rows}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.name, row.kind, row.status]}
      columns={[
        { key: "name", header: "Document", cell: (row) => row.name },
        { key: "kind", header: "Kind", cell: (row) => row.kind },
        { key: "status", header: "Status", cell: (row) => row.status },
      ]}
    />
  );
}

export function RegistersMethodsView() {
  const { data } = usePortal();
  const methods = [...new Set(data.certificates.map((certificate) => certificate.method))];
  const rows = methods.map((method) => ({
    id: method,
    method,
    certificates: data.certificates.filter((certificate) => certificate.method === method).length,
  }));
  return (
    <SampleTablePage
      title="Method statements"
      description="Sample inspection methods taken from certificate records."
      rows={rows}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.method]}
      columns={[
        { key: "method", header: "Method", cell: (row) => row.method },
        { key: "count", header: "Sample certificates", cell: (row) => String(row.certificates) },
      ]}
    />
  );
}

export function RegistersMasterListView() {
  const { data } = usePortal();
  const rows = [
    ...data.registers.map((item) => ({ id: item.id, code: item.code, title: item.asset, kind: "Equipment register" })),
    ...data.certificates.map((item) => ({ id: item.id, code: item.number, title: item.title, kind: "Certificate" })),
  ];
  return (
    <SampleTablePage
      title="Master document list"
      description="Combined sample index of equipment register rows and certificates."
      rows={rows}
      rowKey={(row) => `${row.kind}-${row.id}`}
      searchKeys={(row) => [row.code, row.title, row.kind]}
      columns={[
        { key: "code", header: "Code", cell: (row) => row.code },
        { key: "title", header: "Title", cell: (row) => row.title },
        { key: "kind", header: "Kind", cell: (row) => row.kind },
      ]}
    />
  );
}

export function RegistersCompanyProfileView() {
  return (
    <SampleFormPage
      title="Company profile"
      description="Gulf Technical Inspection sample profile for this demonstration portal."
    >
      <dl className="grid gap-4 sm:grid-cols-2">
        {[
          ["Organisation", "Gulf Technical Inspection"],
          ["Portal", "GTI Inspection Portal"],
          ["Workspace", "Sample manager desk"],
          ["Currency", "SAR"],
          ["Brand colour", "#0F2A44"],
          ["Data", "Demonstration records only"],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-medium text-muted">{label}</dt>
            <dd className="mt-1 text-sm text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </SampleFormPage>
  );
}

export function RegistersClientEquipmentView() {
  const { data } = usePortal();
  return (
    <SampleTablePage
      title="Client equipment"
      description="Sample equipment rows from the register, shown with locations."
      rows={data.registers}
      rowKey={(row) => row.id}
      href={(row) => `/registers/${row.id}`}
      searchKeys={(row) => [row.code, row.asset, row.location, row.category]}
      columns={[
        { key: "code", header: "Code", cell: (row) => row.code },
        { key: "asset", header: "Asset", cell: (row) => row.asset },
        { key: "location", header: "Location", cell: (row) => row.location },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function RegistersPurchaseOrdersView() {
  const { data } = usePortal();
  const rows = data.quotes
    .filter((quote) => quote.status === "Accepted")
    .map((quote) => ({
      id: quote.id,
      number: quote.number,
      client: clientName(data, quote.clientId),
      title: quote.title,
      amount: quote.amountSar,
    }));
  return (
    <SampleTablePage
      title="Client purchase orders"
      description="Sample accepted quotes standing in as client purchase references."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/quotes/${row.id}`}
      searchKeys={(row) => [row.number, row.client, row.title]}
      emptyTitle="No sample purchase references"
      emptyBody="There are no accepted sample quotes to treat as purchase-order references."
      columns={[
        { key: "number", header: "Reference", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => row.client },
        { key: "title", header: "Title", cell: (row) => row.title },
        { key: "amount", header: "Amount", cell: (row) => formatSar(row.amount) },
      ]}
    />
  );
}

export function ReportsTechnicalView() {
  const { data } = usePortal();
  return (
    <SampleTablePage
      title="Technical reports"
      description="Sample certificates as technical report outputs."
      rows={data.certificates}
      rowKey={(row) => row.id}
      href={(row) => `/certificates/${row.id}`}
      searchKeys={(row) => [row.number, row.title, row.method, row.result]}
      columns={[
        { key: "number", header: "Certificate", cell: (row) => row.number },
        { key: "title", header: "Subject", cell: (row) => row.title },
        { key: "method", header: "Method", cell: (row) => row.method },
        { key: "result", header: "Result", cell: (row) => row.result },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function ReportsSettledView() {
  const { data } = usePortal();
  const rows = data.invoices.filter((invoice) => invoice.status === "Paid");
  return (
    <SampleTablePage
      title="Settled breakdown"
      description="Paid sample invoices that make up settled billing."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/invoices/${row.id}`}
      searchKeys={(row) => [row.number, row.description, clientName(data, row.clientId)]}
      columns={[
        { key: "number", header: "Invoice", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "amount", header: "Amount", cell: (row) => formatSar(row.amountSar) },
        { key: "issued", header: "Issued", cell: (row) => formatDate(row.issuedOn) },
      ]}
    />
  );
}

export function ReportsRenewalsView() {
  const { data } = usePortal();
  const rows = data.certificates.filter((certificate) => certificate.expiryOn);
  return (
    <SampleTablePage
      title="Renewal forecast"
      description="Issued sample certificates that carry an expiry date."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/certificates/${row.id}`}
      searchKeys={(row) => [row.number, row.title, clientName(data, row.clientId)]}
      emptyTitle="No expiry dates on file"
      emptyBody="No issued sample certificates with expiry dates are available for renewal forecast."
      columns={[
        { key: "number", header: "Certificate", cell: (row) => row.number },
        { key: "client", header: "Client", cell: (row) => clientName(data, row.clientId) },
        { key: "issued", header: "Issued", cell: (row) => formatDate(row.issuedOn) },
        { key: "expiry", header: "Expiry", cell: (row) => formatDate(row.expiryOn) },
      ]}
    />
  );
}

export function ReportsDemandView() {
  const { data } = usePortal();
  const months = [...new Set(data.orders.map((order) => order.date.slice(0, 7)))].sort();
  const rows = months.map((month) => ({
    id: month,
    month,
    jobs: data.orders.filter((order) => order.date.startsWith(month)).length,
  }));
  return (
    <SampleTablePage
      title="Demand by month"
      description="Sample job counts grouped by month."
      rows={rows}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.month]}
      columns={[
        { key: "month", header: "Month", cell: (row) => row.month },
        { key: "jobs", header: "Jobs", cell: (row) => String(row.jobs) },
      ]}
    />
  );
}

export function ReportsInspectorsView() {
  const { data } = usePortal();
  const rows = data.desks.map((desk) => {
    const jobs = data.orders.filter((order) => order.inspectorId === desk.id);
    return {
      id: desk.id,
      code: desk.code,
      jobs: jobs.length,
      completed: jobs.filter((order) => order.status === "Completed").length,
      issues: jobs.filter((order) => order.recordIssue).length,
    };
  });
  return (
    <SampleTablePage
      title="Inspector performance"
      description="Sample job throughput by desk code."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/team/${row.id}`}
      searchKeys={(row) => [row.code]}
      columns={[
        { key: "code", header: "Desk", cell: (row) => row.code },
        { key: "jobs", header: "Jobs", cell: (row) => String(row.jobs) },
        { key: "completed", header: "Completed", cell: (row) => String(row.completed) },
        { key: "issues", header: "Record issues", cell: (row) => String(row.issues) },
      ]}
    />
  );
}

export function ReportsDriftingView() {
  const { data } = usePortal();
  const rows = data.clients
    .map((client) => {
      const latest = data.orders
        .filter((order) => order.clientId === client.id)
        .map((order) => order.date)
        .sort()
        .at(-1);
      return { id: client.id, name: client.name, latest: latest ?? "", status: client.status };
    })
    .filter((row) => !row.latest || row.latest < "2026-11-01" || row.status === "On hold");
  return (
    <SampleTablePage
      title="Clients drifting away"
      description="Sample accounts on hold or without a November 2026 job."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/clients/${row.id}`}
      searchKeys={(row) => [row.name, row.status]}
      columns={[
        { key: "name", header: "Client", cell: (row) => row.name },
        { key: "latest", header: "Latest job", cell: (row) => (row.latest ? formatDate(row.latest) : "None") },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function ReportsWinBackView() {
  const { data } = usePortal();
  const rows = data.clients.filter((client) => client.status === "On hold");
  return (
    <SampleTablePage
      title="Win-back clients"
      description="Sample accounts currently on hold."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/clients/${row.id}`}
      searchKeys={(row) => [row.name, row.notes]}
      emptyTitle="No on-hold sample accounts"
      emptyBody="There are no On hold clients in the sample books."
      columns={[
        { key: "name", header: "Client", cell: (row) => row.name },
        { key: "city", header: "City", cell: (row) => row.city },
        { key: "notes", header: "Notes", cell: (row) => row.notes },
      ]}
    />
  );
}

export function ReportsTargetsView() {
  const { data } = usePortal();
  const completed = data.orders.filter((order) => order.status === "Completed").length;
  const billed = data.invoices.filter((invoice) => invoice.status !== "Draft").reduce((sum, invoice) => sum + invoice.amountSar, 0);
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Targets" description="Sample progress against simple demonstration targets." />
      <SampleCards
        items={[
          { label: "Completed jobs", value: String(completed), hint: "Against a sample target of 10" },
          { label: "Billed total", value: formatSar(billed), hint: "Against a sample target of SAR 100,000" },
          { label: "Waiting certificates", value: String(data.certificates.filter((certificate) => certificate.status === "Waiting").length), hint: "Lower is better" },
        ]}
      />
    </div>
  );
}

export function ReportsIncentivesView() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Staff incentives" description="Sample incentive sheet for inspection desks." />
      <SampleEmpty
        title="No sample incentive lines"
        body="Incentive schemes are not loaded in the GTI sample books. Use inspector performance for desk activity."
      />
    </div>
  );
}

export function ReportsNeedsFixingView() {
  const { data } = usePortal();
  const rows = data.orders.filter((order) => order.recordIssue);
  return (
    <SampleTablePage
      title="Needs fixing"
      description="Sample jobs with a record issue flagged."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/orders/${row.id}`}
      searchKeys={(row) => [row.number, row.recordIssue, clientName(data, row.clientId)]}
      columns={[
        { key: "number", header: "Job", cell: (row) => row.number },
        { key: "issue", header: "Issue", cell: (row) => row.recordIssue },
        { key: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      ]}
    />
  );
}

export function ReportsDataQualityView() {
  const { data } = usePortal();
  const rows = data.desks.map((desk) => {
    const jobs = data.orders.filter((order) => order.inspectorId === desk.id);
    const issues = jobs.filter((order) => order.recordIssue).length;
    return {
      id: desk.id,
      code: desk.code,
      jobs: jobs.length,
      issues,
      rate: jobs.length ? `${Math.round((issues / jobs.length) * 100)}%` : "—",
    };
  });
  return (
    <SampleTablePage
      title="Data quality by desk"
      description="Share of sample jobs with record issues, by desk code."
      rows={rows}
      rowKey={(row) => row.id}
      href={(row) => `/team/${row.id}`}
      searchKeys={(row) => [row.code]}
      columns={[
        { key: "code", header: "Desk", cell: (row) => row.code },
        { key: "jobs", header: "Jobs", cell: (row) => String(row.jobs) },
        { key: "issues", header: "Issues", cell: (row) => String(row.issues) },
        { key: "rate", header: "Issue rate", cell: (row) => row.rate },
      ]}
    />
  );
}

export function ToolsLoadTestView() {
  const [load, setLoad] = useState("2500");
  const [factor, setFactor] = useState("1.25");
  const applied = (Number(load) || 0) * (Number(factor) || 0);
  return (
    <SampleFormPage
      title="Load-test calculator"
      description="Sample worksheet for proof-load planning. Not a certified calculation."
    >
      <SampleNotice>Demonstration calculator only. Do not use these figures for live lifting work.</SampleNotice>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium text-ink">
          Working load (kg)
          <input type="number" min="0" value={load} onChange={(event) => setLoad(event.target.value)} className={field} />
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Proof factor
          <input type="number" min="0" step="0.01" value={factor} onChange={(event) => setFactor(event.target.value)} className={field} />
        </label>
      </div>
      <p className="mt-6 text-sm text-muted">Sample proof load</p>
      <p className="mt-1 text-3xl font-medium tabular-nums text-navy">{applied.toLocaleString("en-GB")} kg</p>
    </SampleFormPage>
  );
}

export function ToolsStandardsView() {
  const rows = [
    { id: "s1", code: "GTI-STD-INS", title: "Sample visual inspection method note", discipline: "Inspection" },
    { id: "s2", code: "GTI-STD-NDT", title: "Sample magnetic particle method note", discipline: "NDT" },
    { id: "s3", code: "GTI-STD-CAL", title: "Sample gauge comparison method note", discipline: "Calibration" },
    { id: "s4", code: "GTI-STD-LFT", title: "Sample lifting examination method note", discipline: "Lifting Equipment" },
    { id: "s5", code: "GTI-STD-PRS", title: "Sample pressure equipment method note", discipline: "Pressure Equipment" },
  ];
  return (
    <SampleTablePage
      title="Standards reference"
      description="Short GTI sample method notes for desk reference. Not external standards text."
      rows={rows}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.code, row.title, row.discipline]}
      columns={[
        { key: "code", header: "Code", cell: (row) => row.code },
        { key: "title", header: "Title", cell: (row) => row.title },
        { key: "discipline", header: "Discipline", cell: (row) => row.discipline },
      ]}
    />
  );
}

export function SettingsScopeView() {
  return (
    <SampleFormPage
      title="Scope and exclusions"
      description="Sample wording for what this demonstration portal covers."
    >
      <ul className="grid gap-3 text-sm leading-6 text-ink">
        <li>Includes sample orders, certificates, clients, quotes, invoices, payments, desks, and registers.</li>
        <li>Excludes live client data, payroll posting, and external message delivery.</li>
        <li>Amounts are in SAR and belong to the demonstration books only.</li>
      </ul>
    </SampleFormPage>
  );
}

export function SettingsPriceListView() {
  const { data } = usePortal();
  const rows = [...new Set(data.quotes.map((quote) => quote.serviceType))].map((service) => {
    const list = data.quotes.filter((quote) => quote.serviceType === service);
    const avg = Math.round(list.reduce((sum, quote) => sum + quote.amountSar, 0) / list.length);
    return { id: service, service, avg, count: list.length };
  });
  return (
    <SampleTablePage
      title="Price-list tools"
      description="Average sample quote amounts by service type."
      rows={rows}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.service]}
      columns={[
        { key: "service", header: "Service", cell: (row) => row.service },
        { key: "avg", header: "Average quote", cell: (row) => formatSar(row.avg) },
        { key: "count", header: "Quotes", cell: (row) => String(row.count) },
      ]}
    />
  );
}

export function SettingsImportView() {
  return (
    <SampleFormPage
      title="Import from Excel"
      description="Sample import tray. This demonstration does not read spreadsheet files."
    >
      <SampleNotice>Keep using the in-browser sample books. File import is shown for layout only.</SampleNotice>
      <button type="button" className="mt-4 h-10 rounded-lg border border-line px-4 text-sm font-medium text-navy" disabled>
        Choose sample workbook
      </button>
    </SampleFormPage>
  );
}

export function SettingsRegenerateView() {
  const { data } = usePortal();
  const waiting = data.certificates.filter((certificate) => certificate.status === "Waiting").length;
  return (
    <SampleFormPage
      title="Regenerate certificates"
      description="Sample maintenance action for certificate shells in this browser store."
    >
      <p className="text-sm text-muted">{waiting} sample certificates are waiting for review.</p>
      <Link href="/certificates/review" className="mt-4 inline-flex h-10 items-center rounded-lg bg-navy px-4 text-sm font-medium text-white">
        Open certificate review
      </Link>
    </SampleFormPage>
  );
}

export function SettingsHealthView() {
  const { data } = usePortal();
  const summary = reportSummaries(data);
  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="System health and backups" description="Sample health snapshot for the demonstration books held in this browser." />
      <SampleCards
        items={[
          { label: "Orders", value: String(data.orders.length) },
          { label: "Certificates", value: String(data.certificates.length) },
          { label: "Invoices", value: String(data.invoices.length) },
          { label: "Order statuses", value: String(summary.orders.length), hint: "Distinct sample statuses" },
        ]}
      />
      <SampleNotice>Backups are local to this browser sample store. Clearing site data resets the books.</SampleNotice>
    </div>
  );
}
