import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  clipboard: (
    <>
      <rect x="6" y="4.5" width="12" height="16" rx="2" />
      <path d="M9 4.5h6v2.2H9z" />
      <path d="M8.5 11h7M8.5 14.5h7" />
    </>
  ),
  seal: (
    <>
      <circle cx="12" cy="11" r="6.5" />
      <path d="M9.2 16.8 8 21l4-1.8L16 21l-1.2-4.2" />
    </>
  ),
  building: (
    <>
      <path d="M4.5 20.5h15" />
      <path d="M6.5 20.5V6.5h7v14" />
      <path d="M13.5 10.5h4v10" />
      <path d="M8.5 9h2M8.5 12.5h2M8.5 16h2" />
    </>
  ),
  file: (
    <>
      <path d="M7 3.5h7l4 4V20.5H7z" />
      <path d="M14 3.5v4h4" />
      <path d="M9.5 12h5M9.5 15.5h5" />
    </>
  ),
  invoice: (
    <>
      <path d="M7 3.5h10v17l-2-1.2-2 1.2-2-1.2-2 1.2-2-1.2V3.5z" />
      <path d="M9.5 8h5M9.5 11.5h5" />
    </>
  ),
  card: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2" />
      <path d="M3.5 10h17" />
      <path d="M7 14.5h4" />
    </>
  ),
  desks: (
    <>
      <circle cx="8" cy="9" r="2" />
      <circle cx="16" cy="9" r="2" />
      <path d="M4.5 18c.6-2 2-3 3.5-3s2.9 1 3.5 3" />
      <path d="M12.5 18c.6-2 2-3 3.5-3s2.9 1 3.5 3" />
    </>
  ),
  book: (
    <>
      <path d="M5 5.5h6.2A2.8 2.8 0 0 1 14 8.3V19H7.2A2.2 2.2 0 0 0 5 21.2V5.5z" />
      <path d="M19 5.5h-6.2A2.8 2.8 0 0 0 10 8.3V19h6.8A2.2 2.2 0 0 1 19 21.2V5.5z" />
    </>
  ),
  chart: (
    <>
      <path d="M4.5 19.5h15" />
      <path d="M7 16V10" />
      <path d="M12 16V6.5" />
      <path d="M17 16v-3.5" />
    </>
  ),
  wrench: (
    <>
      <path d="M14.5 6.2a3.2 3.2 0 0 0-4.3 4.1L5 15.5 8.5 19l5.2-5.2a3.2 3.2 0 0 0 4.1-4.3L15.2 12l-1.2-2 2.5-2.5z" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 4.5v2M12 17.5v2M4.5 12h2M17.5 12h2M6.4 6.4l1.4 1.4M16.2 16.2l1.4 1.4M17.6 6.4l-1.4 1.4M7.8 16.2l-1.4 1.4" />
    </>
  ),
  menu: (
    <>
      <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12M18 6 6 18" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="5.5" />
      <path d="M15.5 15.5 20 20" />
    </>
  ),
  chevron: (
    <>
      <path d="M8 10l4 4 4-4" />
    </>
  ),
  star: (
    <>
      <path d="M12 4.5 13.9 9.3l5.1.4-3.9 3.3 1.2 5-4.3-2.6-4.3 2.6 1.2-5-3.9-3.3 5.1-.4L12 4.5z" />
    </>
  ),
  panelLeft: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <path d="M9 4.5v15" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6.2 6.2l2.8 2.8M15 15l2.8 2.8M17.8 6.2 15 9M9 15l-2.8 2.8" />
    </>
  ),
};

export function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      {paths[name]}
    </svg>
  );
}

export type IconName = keyof typeof paths;
