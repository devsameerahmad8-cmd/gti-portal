"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { DEMO_ACCESS_CODE, DEMO_DESK_CODE, readSession, writeSession } from "@/lib/session";

export function LoginScreen() {
  const router = useRouter();
  const [desk, setDesk] = useState(DEMO_DESK_CODE);
  const [access, setAccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Sign in · GTI Inspection Portal";
    if (readSession()) router.replace("/dashboard");
  }, [router]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (desk.trim().toLowerCase() === DEMO_DESK_CODE && access.trim().toLowerCase() === DEMO_ACCESS_CODE) {
      writeSession();
      router.replace("/dashboard");
      return;
    }
    setError("Enter the sample desk code and access code shown on this page.");
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-between bg-navy px-8 py-10 text-white sm:px-12">
        <Logo light />
        <div className="max-w-md py-16">
          <p className="text-sm uppercase tracking-[0.2em] text-sand">Gulf Technical Inspection</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight">Inspection portal</h1>
          <p className="mt-4 text-sm leading-6 text-white/75">
            Manager desk for sample orders, certificates, clients, quotes, invoices, and payments. Amounts are in SAR.
          </p>
        </div>
        <p className="text-xs text-white/60">Saudi Arabia · Sample workspace</p>
      </section>
      <section className="flex items-center bg-canvas px-6 py-12 sm:px-12">
        <form onSubmit={submit} className="mx-auto w-full max-w-md rounded-2xl border border-line bg-card p-6 sm:p-8">
          <h2 className="text-2xl font-semibold text-navy">Manager desk</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Sign in to the sample workspace. No live client records are stored here.</p>
          <div className="mt-6 rounded-xl bg-[#f7f9fb] px-4 py-3 text-sm text-ink">
            <p>Sample desk code: {DEMO_DESK_CODE}</p>
            <p className="mt-1">Sample access code: {DEMO_ACCESS_CODE}</p>
          </div>
          <label className="mt-5 grid gap-1 text-sm font-medium text-ink">
            Desk code
            <input value={desk} onChange={(event) => setDesk(event.target.value)} className="h-11 rounded-lg border border-line px-3" autoComplete="username" />
          </label>
          <label className="mt-4 grid gap-1 text-sm font-medium text-ink">
            Access code
            <input value={access} onChange={(event) => setAccess(event.target.value)} type="password" className="h-11 rounded-lg border border-line px-3" autoComplete="current-password" />
          </label>
          {error ? (
            <p role="alert" className="mt-4 text-sm text-rose-800">
              {error}
            </p>
          ) : null}
          <button type="submit" className="mt-6 h-11 w-full rounded-lg bg-navy text-sm font-medium text-white">
            Enter portal
          </button>
        </form>
      </section>
    </div>
  );
}
