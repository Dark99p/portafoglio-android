// Le icone del mockup (tratto, 24×24), uguali in tutte le schermate.
import type { ReactNode } from "react";

type Props = { misura?: number; spessore?: number; style?: React.CSSProperties };

function Icona({ misura = 22, spessore = 2, style, children }: Props & { children: ReactNode }) {
  return (
    <svg aria-hidden="true" width={misura} height={misura} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={spessore} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {children}
    </svg>
  );
}

export const IconaCasa = (p: Props) => (
  <Icona {...p}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></Icona>
);
export const IconaElenco = (p: Props) => (
  <Icona {...p}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></Icona>
);
export const IconaCalendario = (p: Props) => (
  <Icona {...p}><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></Icona>
);
export const IconaEtichetta = (p: Props) => (
  <Icona {...p}><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.5" /></Icona>
);
export const IconaRegolazioni = (p: Props) => (
  <Icona {...p}><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" /></Icona>
);
export const IconaIndietro = (p: Props) => (
  <Icona {...p}><path d="m15 18-6-6 6-6" /></Icona>
);
export const IconaAvanti = (p: Props) => (
  <Icona {...p}><path d="m9 18 6-6-6-6" /></Icona>
);
export const IconaGiu = (p: Props) => (
  <Icona misura={16} spessore={2.2} style={{ flexShrink: 0 }} {...p}><path d="m6 9 6 6 6-6" /></Icona>
);
export const IconaSpunta = (p: Props) => (
  <Icona misura={20} spessore={2.4} {...p}><path d="M20 6 9 17l-5-5" /></Icona>
);
export const IconaCerca = (p: Props) => (
  <Icona misura={18} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Icona>
);
export const IconaAttenzione = (p: Props) => (
  <Icona misura={20} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 8v5" /><path d="M12 16h.01" /></Icona>
);
export const IconaMatita = (p: Props) => (
  <Icona misura={18} {...p}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></Icona>
);
export const IconaPortafoglio = (p: Props) => (
  <Icona misura={32} {...p}><rect x="2" y="6" width="20" height="14" rx="2" /><path d="M2 10h20" /><path d="M16 15h2" /><path d="M6 6V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1" /></Icona>
);
export const IconaOcchio = (p: Props) => (
  <Icona misura={20} {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></Icona>
);
export const IconaOcchioChiuso = (p: Props) => (
  <Icona misura={20} {...p}>
    <path d="M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-3 4.2" /><path d="M6.6 6.6C3.8 8.4 2 12 2 12s3.5 8 10 8a9.7 9.7 0 0 0 5.4-1.6" />
    <path d="M14.1 14.1a3 3 0 1 1-4.2-4.2" /><path d="m2 2 20 20" />
  </Icona>
);
export const IconaImpronta = (p: Props) => (
  <Icona misura={40} spessore={1.8} {...p}>
    <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" /><path d="M14 13.12c0 2.38 0 6.38-1 8.88" /><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
    <path d="M2 12a10 10 0 0 1 18-6" /><path d="M2 16h.01" /><path d="M21.8 16c.2-2 .131-5.354 0-6" /><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
    <path d="M8.65 22c.21-.66.45-1.32.57-2" /><path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
  </Icona>
);
// icone del tablet (Tablet.dc.html)
export const IconaCarta = (p: Props) => (
  <Icona misura={24} {...p}><rect x="2" y="6" width="20" height="14" rx="2" /><path d="M2 10h20" /><path d="M16 15h2" /></Icona>
);
export const IconaLuna = (p: Props) => (
  <Icona misura={14} spessore={2.2} {...p}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></Icona>
);
export const IconaSole = (p: Props) => (
  <Icona misura={14} spessore={2.2} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Icona>
);
export const IconaSpuntaTendina = (p: Props) => (
  <Icona misura={18} spessore={2.4} {...p}><path d="m5 12 5 5 9-10" /></Icona>
);
