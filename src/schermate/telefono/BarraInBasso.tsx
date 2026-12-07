// Barra in basso del telefono, copiata dal mockup: 5 voci, la bolla che scivola sulla voce aperta
// (e si allunga mentre si sposta), il pallino rosso dei movimenti da controllare.
import { useEffect, useRef } from "react";
import { IconaCalendario, IconaCasa, IconaElenco, IconaEtichetta, IconaRegolazioni } from "../icone";
import type { Sezione } from "../sezioni";
import { stile } from "../stile";

export type { Sezione } from "../sezioni";

const VOCI: { id: Sezione; nome: string; icona: (p: object) => React.ReactNode }[] = [
  { id: "panoramica", nome: "Panoramica", icona: IconaCasa },
  { id: "movimenti", nome: "Movimenti", icona: IconaElenco },
  { id: "mesi", nome: "Mesi", icona: IconaCalendario },
  { id: "categorie", nome: "Categorie", icona: IconaEtichetta },
  { id: "altro", nome: "Altro", icona: IconaRegolazioni },
];

const NAV = "position: relative; flex-shrink: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); background: var(--card); border-top: 1px solid var(--line); padding: 8px 4px 16px";
const VOCE = "display: flex; flex-direction: column; align-items: center; gap: 4px; position: relative; z-index: 1; text-decoration: none; font-size: 12px; min-height: 56px; padding: 0; border: 0; background: transparent; cursor: pointer; font-family: inherit";
const ICONA = "position: relative; width: 56px; height: 32px; display: flex; align-items: center; justify-content: center";
const PALLINO = "position: absolute; top: -2px; right: 6px; min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box; border-radius: 9px; background: var(--neg); color: var(--card); font-size: 11px; font-weight: 700; line-height: 18px; text-align: center";
const NASCOSTO = "position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)";

type Props = { aperta: Sezione; daControllare: number; vai: (sezione: Sezione) => void };

export function BarraInBasso({ aperta, daControllare, vai }: Props) {
  const indice = VOCI.findIndex((v) => v.id === aperta);
  const bolla = useRef<HTMLSpanElement>(null);
  const prima = useRef(indice);
  useEffect(() => {
    // quando cambia la sezione la bolla scivola (transizione CSS) e si allunga, come nel mockup
    if (prima.current !== indice && bolla.current?.animate && !matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      bolla.current.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(1.35)", offset: 0.35 }, { transform: "scaleX(1)" }], { duration: 450, easing: "ease-out" });
    }
    prima.current = indice;
  }, [indice]);

  return (
    <nav aria-label="Sezioni" style={stile(NAV)}>
      <span ref={bolla} aria-hidden="true" className="bolla" style={{ left: `calc(4px + (100% - 8px) / 5 * ${indice} + ((100% - 8px) / 5 - 56px) / 2)` }} />
      {VOCI.map((v) => {
        const attiva = v.id === aperta;
        const Icona = v.icona;
        return (
          <button
            key={v.id}
            type="button"
            aria-current={attiva ? "page" : undefined}
            onClick={() => vai(v.id)}
            style={{ ...stile(VOCE), color: attiva ? "var(--ink)" : "var(--ink2)", fontWeight: attiva ? 600 : 500 }}
          >
            <span style={stile(ICONA)}>
              <Icona />
              {v.id === "movimenti" && daControllare > 0 && <span aria-hidden="true" style={stile(PALLINO)}>{daControllare}</span>}
            </span>
            {v.nome}
            {v.id === "movimenti" && daControllare > 0 && <span style={stile(NASCOSTO)}>{`(${daControllare} da controllare)`}</span>}
          </button>
        );
      })}
    </nav>
  );
}
