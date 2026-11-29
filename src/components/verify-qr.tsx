"use client";

import { useEffect, useState } from "react";

export function VerifyQr({ code }: { code: string }) {
  const [svg, setSvg] = useState("");

  useEffect(() => {
    const absolute = `${window.location.origin}/verify/${code}`;
    let cancel = false;
    import("qrcode")
      .then((qr) =>
        qr.toString(absolute, {
          type: "svg",
          margin: 1,
          color: { dark: "#0F2A44", light: "#FFFFFF" },
        }),
      )
      .then((markup) => {
        if (!cancel) setSvg(markup);
      });
    return () => {
      cancel = true;
    };
  }, [code]);

  return (
    <div className="flex flex-wrap items-center gap-4">
      {svg ? (
        <div className="h-[140px] w-[140px] border border-line [&_svg]:h-full [&_svg]:w-full" aria-label={`Verification code ${code}`} dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <div className="h-[140px] w-[140px] border border-line bg-[#f7f9fb]" />
      )}
      <div className="text-sm">
        <p className="font-medium text-navy">{code}</p>
        <a href={`/verify/${code}`} className="mt-1 block break-all text-navy">
          /verify/{code}
        </a>
        <p className="mt-2 text-muted">Sample verification link for this certificate.</p>
      </div>
    </div>
  );
}
