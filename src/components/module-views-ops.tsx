"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import {
  SampleCards,
  SampleFormPage,
  SampleNotice,
  SampleTablePage,
} from "@/components/sample-module";
import { PageHeader, PrimaryLink } from "@/components/page-header";
import { formatDate, formatMonth, formatSar, karachiTodayIso } from "@/lib/format";
import { clientName, deskLabel } from "@/lib/lookups";
import { reportSummaries } from "@/lib/metrics";
import { EXPENSE_CATEGORIES, SALARY_STATUSES, type ExpenseCategory, type SalaryStatus } from "@/lib/types";
import { usePortal } from "@/lib/store";

const field = "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink";

const SAMPLE_WORKBOOKS = [
  {
    id: "jobs",
    name: "Sample jobs workbook",
    rows: [
      { colA: "GTI-JOB-IMPORT-1", colB: "Sample Client — North Yard", colC: "Inspection", colD: "Offline bay check" },
      { colA: "GTI-JOB-IMPORT-2", colB: "Sample Client — Gulf Workshop", colC: "Testing", colD: "Coupon hardness set" },
      { colA: "GTI-JOB-IMPORT-3", colB: "Sample Client — Red Dune Plant", colC: "NDT", colD: "Seam scan package" },
    ],
  },
  {
    id: "clients",
    name: "Sample clients workbook",
    rows: [
      { colA: "GTI-C-IMPORT-1", colB: "Sample Client — Coastal Yard", colC: "Jubail", colD: "Active" },
      { colA: "GTI-C-IMPORT-2", colB: "Sample Client — Inland Depot", colC: "Riyadh", colD: "Active" },
    ],
  },
] as const;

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
  const { data, addSalary } = usePortal();
  const [deskId, setDeskId] = useState(data.desks[0]?.id ?? "");
  const [month, setMonth] = useState(karachiTodayIso().slice(0, 7));
  const [amount, setAmount] = useState("12000");
  const [status, setStatus] = useState<SalaryStatus>("Recorded");
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Record salary" description="Sample payroll record for a desk. Demonstration only." />
      <SampleFormPage title="New salary record" description="Desk codes only — no personal names.">
        <form
          className="grid gap-4"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            const amountSar = Number(amount);
            if (!deskId) {
              setError("Choose a sample desk");
              return;
            }
            if (!Number.isFinite(amountSar) || amountSar <= 0) {
              setError("Enter a valid amount greater than zero");
              return;
            }
            if (!month) {
              setError("Choose a month");
              return;
            }
            addSalary({
              deskId,
              month,
              amountSar,
              status,
              note: note.trim() || "Sample salary record",
            });
            setConfirm(`Salary recorded for ${deskLabel(data, deskId)} · ${formatMonth(`${month}-01`)} · ${formatSar(amountSar)}.`);
            setError("");
            setNote("");
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-ink">
              Staff member (desk)
              <select value={deskId} onChange={(event) => setDeskId(event.target.value)} className={field}>
                {data.desks.map((desk) => (
                  <option key={desk.id} value={desk.id}>
                    {desk.code} · {desk.role}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink">
              Month
              <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className={field} />
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink">
              Amount (SAR)
              <input type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} className={field} />
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink">
              Status
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as SalaryStatus)}
                className={field}
              >
                {SALARY_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Note
            <input value={note} onChange={(event) => setNote(event.target.value)} className={field} />
          </label>
          <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
            Save salary record
          </button>
          {error ? <p className="text-sm text-muted">{error}</p> : null}
          {confirm ? <p className="text-sm text-navy">{confirm}</p> : null}
        </form>
      </SampleFormPage>
      <SampleTablePage
        title="Salary records"
        description="Sample salary lines stored in this browser."
        rows={data.salaries}
        rowKey={(row) => row.id}
        searchKeys={(row) => [row.number, deskLabel(data, row.deskId), row.month, row.status]}
        columns={[
          { key: "number", header: "Record", cell: (row) => row.number },
          { key: "desk", header: "Desk", cell: (row) => deskLabel(data, row.deskId) },
          { key: "month", header: "Month", cell: (row) => formatMonth(`${row.month}-01`) },
          { key: "amount", header: "Amount", cell: (row) => formatSar(row.amountSar) },
          { key: "status", header: "Status", cell: (row) => row.status },
        ]}
      />
    </div>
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
  const { data, addLeave, setLeaveStatus } = usePortal();
  const [deskId, setDeskId] = useState(data.desks[0]?.id ?? "");
  const [from, setFrom] = useState(karachiTodayIso());
  const [to, setTo] = useState(karachiTodayIso());
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Leave" description="Sample leave register for inspection desks." />
      <form
        className="grid gap-4 rounded-2xl border border-line bg-card p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          if (!reason.trim()) {
            setConfirm("Add a leave reason");
            return;
          }
          addLeave({ deskId, from, to, reason: reason.trim(), status: "Pending" });
          setReason("");
          setConfirm("Sample leave request added as Pending.");
        }}
      >
        <h2 className="text-sm font-medium text-navy">Request leave</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1 text-sm font-medium text-ink">
            Desk
            <select value={deskId} onChange={(event) => setDeskId(event.target.value)} className={field}>
              {data.desks.map((desk) => (
                <option key={desk.id} value={desk.id}>
                  {desk.code}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            From
            <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className={field} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            To
            <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className={field} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Reason
          <input value={reason} onChange={(event) => setReason(event.target.value)} className={field} />
        </label>
        <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Add leave
        </button>
        {confirm ? <p className="text-sm text-muted">{confirm}</p> : null}
      </form>
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-[#f7f9fb] text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Desk</th>
              <th className="px-4 py-3 font-medium">From</th>
              <th className="px-4 py-3 font-medium">To</th>
              <th className="px-4 py-3 font-medium">Reason</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {data.leave.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className="px-4 py-3">{deskLabel(data, row.deskId)}</td>
                <td className="px-4 py-3 tabular-nums">{formatDate(row.from)}</td>
                <td className="px-4 py-3 tabular-nums">{formatDate(row.to)}</td>
                <td className="px-4 py-3">{row.reason}</td>
                <td className="px-4 py-3">{row.status}</td>
                <td className="px-4 py-3">
                  {row.status === "Pending" ? (
                    <button
                      type="button"
                      className="rounded-lg border border-line px-3 py-1.5 text-sm text-navy"
                      onClick={() => setLeaveStatus(row.id, "Approved")}
                    >
                      Approve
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
  const { data, addPettyCash } = usePortal();
  const [deskId, setDeskId] = useState(data.desks[0]?.id ?? "");
  const [direction, setDirection] = useState<"In" | "Out">("Out");
  const [amount, setAmount] = useState("100");
  const [date, setDate] = useState(karachiTodayIso());
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState("");
  const balance = data.pettyCash.reduce(
    (sum, line) => sum + (line.direction === "In" ? line.amountSar : -line.amountSar),
    0,
  );

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Petty cash" description="Sample petty-cash book for the manager desk." />
      <SampleCards items={[{ label: "Sample float", value: formatSar(balance), hint: "In minus Out" }]} />
      <form
        className="grid gap-4 rounded-2xl border border-line bg-card p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          const amountSar = Number(amount);
          if (!Number.isFinite(amountSar) || amountSar <= 0) {
            setConfirm("Enter a valid amount");
            return;
          }
          addPettyCash({
            deskId,
            direction,
            amountSar,
            date,
            note: note.trim() || "Sample petty-cash line",
          });
          setConfirm(`${direction} ${formatSar(amountSar)} recorded.`);
          setNote("");
        }}
      >
        <h2 className="text-sm font-medium text-navy">Add line</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <label className="grid gap-1 text-sm font-medium text-ink">
            Desk
            <select value={deskId} onChange={(event) => setDeskId(event.target.value)} className={field}>
              {data.desks.map((desk) => (
                <option key={desk.id} value={desk.id}>
                  {desk.code}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Direction
            <select
              value={direction}
              onChange={(event) => setDirection(event.target.value as "In" | "Out")}
              className={field}
            >
              <option value="In">In</option>
              <option value="Out">Out</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Amount
            <input type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} className={field} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Date
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={field} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Note
          <input value={note} onChange={(event) => setNote(event.target.value)} className={field} />
        </label>
        <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Save line
        </button>
        {confirm ? <p className="text-sm text-muted">{confirm}</p> : null}
      </form>
      <SampleTablePage
        title="Petty-cash lines"
        description="Sample float movements."
        rows={data.pettyCash}
        rowKey={(row) => row.id}
        searchKeys={(row) => [row.number, deskLabel(data, row.deskId), row.note, row.direction]}
        columns={[
          { key: "number", header: "Line", cell: (row) => row.number },
          { key: "desk", header: "Desk", cell: (row) => deskLabel(data, row.deskId) },
          { key: "dir", header: "In/Out", cell: (row) => row.direction },
          { key: "amount", header: "Amount", cell: (row) => formatSar(row.amountSar) },
          { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
          { key: "note", header: "Note", cell: (row) => row.note },
        ]}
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
  const { data, addCashHandover, acceptCashHandover } = usePortal();
  const [fromDeskId, setFromDeskId] = useState(data.desks[0]?.id ?? "");
  const [toDeskId, setToDeskId] = useState(data.desks[1]?.id ?? data.desks[0]?.id ?? "");
  const [amount, setAmount] = useState("250");
  const [date, setDate] = useState(karachiTodayIso());
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Cash handover" description="Sample cash handover sheet between desks." />
      <form
        className="grid gap-4 rounded-2xl border border-line bg-card p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          const amountSar = Number(amount);
          if (fromDeskId === toDeskId) {
            setConfirm("Choose two different desks");
            return;
          }
          if (!Number.isFinite(amountSar) || amountSar <= 0) {
            setConfirm("Enter a valid amount");
            return;
          }
          addCashHandover({
            fromDeskId,
            toDeskId,
            amountSar,
            date,
            status: "Pending",
            note: note.trim() || "Sample cash handover",
          });
          setConfirm("Handover slip created as Pending.");
          setNote("");
        }}
      >
        <h2 className="text-sm font-medium text-navy">New handover</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <label className="grid gap-1 text-sm font-medium text-ink">
            From desk
            <select value={fromDeskId} onChange={(event) => setFromDeskId(event.target.value)} className={field}>
              {data.desks.map((desk) => (
                <option key={desk.id} value={desk.id}>
                  {desk.code}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            To desk
            <select value={toDeskId} onChange={(event) => setToDeskId(event.target.value)} className={field}>
              {data.desks.map((desk) => (
                <option key={desk.id} value={desk.id}>
                  {desk.code}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Amount
            <input type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} className={field} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Date
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={field} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Note
          <input value={note} onChange={(event) => setNote(event.target.value)} className={field} />
        </label>
        <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Create handover
        </button>
        {confirm ? <p className="text-sm text-muted">{confirm}</p> : null}
      </form>
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-[#f7f9fb] text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Slip</th>
              <th className="px-4 py-3 font-medium">From</th>
              <th className="px-4 py-3 font-medium">To</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {data.cashHandovers.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className="px-4 py-3">{row.number}</td>
                <td className="px-4 py-3">{deskLabel(data, row.fromDeskId)}</td>
                <td className="px-4 py-3">{deskLabel(data, row.toDeskId)}</td>
                <td className="px-4 py-3 tabular-nums">{formatSar(row.amountSar)}</td>
                <td className="px-4 py-3">{row.status}</td>
                <td className="px-4 py-3">
                  {row.status === "Pending" ? (
                    <button
                      type="button"
                      className="rounded-lg border border-line px-3 py-1.5 text-sm text-navy"
                      onClick={() => acceptCashHandover(row.id)}
                    >
                      Accept
                    </button>
                  ) : (
                    <span className="text-xs text-muted">Accepted</span>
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

export function TeamRecordExpenseView() {
  const { data, addExpense } = usePortal();
  const [deskId, setDeskId] = useState(data.desks[0]?.id ?? "");
  const [category, setCategory] = useState<ExpenseCategory>("Travel");
  const [amount, setAmount] = useState("250");
  const [date, setDate] = useState(karachiTodayIso());
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  return (
    <SampleFormPage title="Record expense" description="Save a sample desk expense into the expenses list.">
      <form
        className="grid gap-4"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          const amountSar = Number(amount);
          if (!deskId) {
            setError("Choose a desk");
            return;
          }
          if (!Number.isFinite(amountSar) || amountSar <= 0) {
            setError("Enter a valid amount greater than zero");
            return;
          }
          if (!date) {
            setError("Choose a date");
            return;
          }
          const id = addExpense({
            deskId,
            category,
            amountSar,
            date,
            note: note.trim() || "Sample expense",
          });
          setConfirm(`Expense saved (${formatSar(amountSar)}). It appears on the Expenses list.`);
          setError("");
          setNote("");
          void id;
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
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1 text-sm font-medium text-ink">
            Amount (SAR)
            <input type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} className={field} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Date
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={field} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as ExpenseCategory)}
              className={field}
            >
              {EXPENSE_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Note
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className={field}
            placeholder="Sample travel or site expense note"
          />
        </label>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="h-10 rounded-lg bg-navy px-4 text-sm font-medium text-white">
            Save expense
          </button>
          <PrimaryLink href="/team/expenses">Open expenses list</PrimaryLink>
        </div>
        {error ? <p className="text-sm text-muted">{error}</p> : null}
        {confirm ? <p className="text-sm text-navy">{confirm}</p> : null}
      </form>
    </SampleFormPage>
  );
}

export function TeamExpensesView() {
  const { data } = usePortal();
  return (
    <SampleTablePage
      title="Expenses"
      description="Sample expense list for inspection desks."
      action={<PrimaryLink href="/team/record-expense">Record expense</PrimaryLink>}
      rows={data.expenses}
      rowKey={(row) => row.id}
      searchKeys={(row) => [row.number, deskLabel(data, row.deskId), row.category, row.note]}
      emptyTitle="No sample expenses listed"
      emptyBody="Use Record expense to add a demonstration line."
      columns={[
        { key: "number", header: "Expense", cell: (row) => row.number },
        { key: "desk", header: "Desk", cell: (row) => deskLabel(data, row.deskId) },
        { key: "category", header: "Category", cell: (row) => row.category },
        { key: "amount", header: "Amount", cell: (row) => formatSar(row.amountSar) },
        { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
        { key: "note", header: "Note", cell: (row) => row.note },
      ]}
    />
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
  const { data, addIncentive, approveIncentive } = usePortal();
  const [deskId, setDeskId] = useState(data.desks[0]?.id ?? "");
  const [month, setMonth] = useState(karachiTodayIso().slice(0, 7));
  const [amount, setAmount] = useState("500");
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title="Staff incentives" description="Sample incentive sheet for inspection desks." />
      <form
        className="grid gap-4 rounded-2xl border border-line bg-card p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          const amountSar = Number(amount);
          if (!Number.isFinite(amountSar) || amountSar <= 0) {
            setConfirm("Enter a valid amount");
            return;
          }
          addIncentive({
            deskId,
            month,
            amountSar,
            reason: reason.trim() || "Sample incentive",
            status: "Proposed",
          });
          setReason("");
          setConfirm("Incentive proposed.");
        }}
      >
        <h2 className="text-sm font-medium text-navy">Propose incentive</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1 text-sm font-medium text-ink">
            Desk
            <select value={deskId} onChange={(event) => setDeskId(event.target.value)} className={field}>
              {data.desks.map((desk) => (
                <option key={desk.id} value={desk.id}>
                  {desk.code}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Month
            <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className={field} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Amount
            <input type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} className={field} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium text-ink">
          Reason
          <input value={reason} onChange={(event) => setReason(event.target.value)} className={field} />
        </label>
        <button type="submit" className="h-10 w-fit rounded-lg bg-navy px-4 text-sm font-medium text-white">
          Propose
        </button>
        {confirm ? <p className="text-sm text-muted">{confirm}</p> : null}
      </form>
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-[#f7f9fb] text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Desk</th>
              <th className="px-4 py-3 font-medium">Month</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Reason</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {data.incentives.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className="px-4 py-3">{deskLabel(data, row.deskId)}</td>
                <td className="px-4 py-3">{formatMonth(`${row.month}-01`)}</td>
                <td className="px-4 py-3 tabular-nums">{formatSar(row.amountSar)}</td>
                <td className="px-4 py-3">{row.reason}</td>
                <td className="px-4 py-3">{row.status}</td>
                <td className="px-4 py-3">
                  {row.status === "Proposed" ? (
                    <button
                      type="button"
                      className="rounded-lg border border-line px-3 py-1.5 text-sm text-navy"
                      onClick={() => approveIncentive(row.id)}
                    >
                      Approve
                    </button>
                  ) : (
                    <span className="text-xs text-muted">Approved</span>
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
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_WORKBOOKS[0].id);
  const [imported, setImported] = useState<ReadonlyArray<{ colA: string; colB: string; colC: string; colD: string }> | null>(null);
  const [message, setMessage] = useState("");
  const selected = useMemo(
    () => SAMPLE_WORKBOOKS.find((book) => book.id === selectedId) ?? SAMPLE_WORKBOOKS[0],
    [selectedId],
  );

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader
        title="Import from Excel"
        description="Pick a built-in sample workbook. Nothing is uploaded to a server."
      />
      <div className="rounded-2xl border border-line bg-card p-5 shadow-sm">
        <SampleNotice>Demonstration import only — rows stay in this browser session view.</SampleNotice>
        <label className="mt-4 grid gap-1 text-sm font-medium text-ink">
          Sample workbook
          <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className={field}>
            {SAMPLE_WORKBOOKS.map((book) => (
              <option key={book.id} value={book.id}>
                {book.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="mt-4 h-10 rounded-lg bg-navy px-4 text-sm font-medium text-white"
          onClick={() => {
            setImported(selected.rows);
            setMessage(`Imported ${selected.rows.length} rows from ${selected.name}.`);
          }}
        >
          Choose sample workbook
        </button>
        {message ? <p className="mt-4 text-sm text-navy">{message}</p> : null}
      </div>
      {imported ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#f7f9fb] text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Name / Client</th>
                <th className="px-4 py-3 font-medium">Type / City</th>
                <th className="px-4 py-3 font-medium">Detail</th>
              </tr>
            </thead>
            <tbody>
              {imported.map((row) => (
                <tr key={row.colA} className="border-t border-line">
                  <td className="px-4 py-3 font-medium text-navy">{row.colA}</td>
                  <td className="px-4 py-3">{row.colB}</td>
                  <td className="px-4 py-3">{row.colC}</td>
                  <td className="px-4 py-3">{row.colD}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export function SettingsRegenerateView() {
  const { data, regenerateCertificate } = usePortal();
  const [note, setNote] = useState("");
  const waiting = data.certificates.filter((certificate) => certificate.status === "Waiting").length;

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader
        title="Regenerate certificates"
        description="Create a new sample certificate version/number and reset it for review."
      />
      <SampleCards
        items={[
          { label: "Certificates", value: String(data.certificates.length) },
          { label: "Waiting", value: String(waiting) },
        ]}
      />
      {note ? <p className="text-sm text-navy">{note}</p> : null}
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-[#f7f9fb] text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Certificate</th>
              <th className="px-4 py-3 font-medium">Client</th>
              <th className="px-4 py-3 font-medium">Version</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Opened</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {data.certificates.map((certificate) => (
              <tr key={certificate.id} className="border-t border-line">
                <td className="px-4 py-3">
                  <Link href={`/certificates/${certificate.id}`} className="font-medium text-navy hover:underline">
                    {certificate.number}
                  </Link>
                </td>
                <td className="px-4 py-3">{clientName(data, certificate.clientId)}</td>
                <td className="px-4 py-3 tabular-nums">v{certificate.version ?? 1}</td>
                <td className="px-4 py-3">
                  <StatusBadge value={certificate.status} />
                </td>
                <td className="px-4 py-3 tabular-nums">{formatDate(certificate.openedOn)}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    className="h-9 rounded-lg bg-navy px-3 text-sm font-medium text-white"
                    onClick={() => {
                      const number = regenerateCertificate(certificate.id);
                      setNote(
                        number
                          ? `Regenerated as ${number}. Status set to Waiting with today's sample date.`
                          : "Could not regenerate that certificate.",
                      );
                    }}
                  >
                    Regenerate
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Link href="/certificates/review" className="text-sm font-medium text-navy hover:underline">
        Open certificate review
      </Link>
    </div>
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
