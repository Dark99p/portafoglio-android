// Fila orizzontale di pillole: col dito scorre da sola; col mouse (prova sul PC) si trascina o si usa la rotellina,
// come nel mockup. Dopo un trascinamento il clic non sceglie la pillola sotto il cursore.
import { useRef, type CSSProperties, type ReactNode } from "react";

type Props = { etichetta: string; style: CSSProperties; children: ReactNode };

export function RigaScorrevole({ etichetta, style, children }: Props) {
  const presa = useRef<{ x: number; s: number } | null>(null);
  const trascinato = useRef(false);
  return (
    <div
      className="riga"
      role="group"
      aria-label={etichetta}
      style={style}
      onWheel={(e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY;
      }}
      onMouseDown={(e) => {
        presa.current = { x: e.clientX, s: e.currentTarget.scrollLeft };
        trascinato.current = false;
      }}
      onMouseMove={(e) => {
        if (!presa.current) return;
        const d = e.clientX - presa.current.x;
        if (Math.abs(d) > 4) trascinato.current = true;
        e.currentTarget.scrollLeft = presa.current.s - d;
      }}
      onMouseUp={() => {
        presa.current = null;
      }}
      onMouseLeave={() => {
        presa.current = null;
      }}
      onClickCapture={(e) => {
        if (trascinato.current) {
          e.stopPropagation();
          trascinato.current = false;
        }
      }}
    >
      {children}
    </div>
  );
}
