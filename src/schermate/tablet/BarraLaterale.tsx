// Barra laterale del tablet, copiata da Tablet.dc.html (righe 36-62): logo, 5 voci con la bolla che scivola in
// verticale, il pallino dei movimenti da controllare e, in fondo, l'interruttore del tema.
import type { ReactNode } from "react";
import { IconaCalendario, IconaCarta, IconaCasa, IconaElenco, IconaEtichetta, IconaLuna, IconaRegolazioni, IconaSole } from "../icone";
import { NOMI_SEZIONI, SEZIONI, type Sezione } from "../sezioni";
import { stile } from "../stile";

const ICONE: Record<Sezione, ReactNode> = {
  panoramica: <IconaCasa />,
  movimenti: <IconaElenco />,
  mesi: <IconaCalendario />,
  categorie: <IconaEtichetta />,
  altro: <IconaRegolazioni />,
};
const VOCE = "position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; min-height: 64px; padding: 0; border: 0; background: transparent; cursor: pointer; font-size: 12px; ";
const PALLINO = "position: absolute; top: -2px; right: 6px; min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box; border-radius: 9px; background: var(--neg); color: var(--card); font-size: 11px; font-weight: 700; line-height: 18px; text-align: center";

type Props = { aperta: Sezione; daControllare: number; vai: (sezione: Sezione) => void; scuro: boolean; cambiaTema: () => void };

export function BarraLaterale({ aperta, daControllare, vai, scuro, cambiaTema }: Props) {
  const indice = SEZIONI.indexOf(aperta);
  return (
    <nav aria-label="Sezioni" style={stile("position: relative; flex-shrink: 0; width: 88px; display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 24px 0; background: var(--card); border-right: 1px solid var(--line); box-sizing: border-box")}>
      <span aria-hidden="true" style={stile("width: 48px; height: 48px; border-radius: 14px; background: var(--chipOn); color: var(--chipOnInk); display: flex; align-items: center; justify-content: center; margin-bottom: 16px")}>
        <IconaCarta />
      </span>
      <div style={stile("position: relative; display: flex; flex-direction: column; gap: 8px; width: 100%")}>
        <span aria-hidden="true" className="bollaV" style={{ top: `${indice * 72}px` }} />
        {SEZIONI.map((id) => {
          const attiva = id === aperta;
          const pallino = id === "movimenti" && daControllare > 0;
          return (
            <button key={id} type="button" aria-current={attiva ? "page" : undefined} onClick={() => vai(id)} style={stile(VOCE + (attiva ? "color: var(--ink); font-weight: 600" : "color: var(--ink2); font-weight: 500"))}>
              <span style={stile("position: relative; width: 56px; height: 32px; display: flex; align-items: center; justify-content: center")}>
                {ICONE[id]}
                {pallino && <span aria-hidden="true" style={stile(PALLINO)}>{daControllare}</span>}
              </span>
              {NOMI_SEZIONI[id]}
              {pallino && <span className="nascosto">{` (${daControllare} da controllare)`}</span>}
            </button>
          );
        })}
      </div>
      <button type="button" role="switch" aria-checked={scuro} aria-label="Tema scuro" onClick={cambiaTema} style={stile("margin-top: auto; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px 0; border: 0; background: transparent; color: var(--ink2); font-size: 12px; font-weight: 600; cursor: pointer")}>
        <span aria-hidden="true" style={stile("width: 52px; height: 32px; border-radius: 16px; padding: 4px; box-sizing: border-box; display: flex; transition: background .2s; " + (scuro ? "background: var(--chipOn); justify-content: flex-end" : "background: var(--chip); border: 1px solid var(--lineC); justify-content: flex-start"))}>
          <span style={stile("width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; " + (scuro ? "background: var(--chipOnInk); color: var(--chipOn)" : "background: var(--card); color: var(--ink2); box-shadow: 0 1px 2px rgba(15,23,42,.2)"))}>
            {scuro ? <IconaLuna /> : <IconaSole />}
          </span>
        </span>
        {scuro ? "Scuro" : "Chiaro"}
      </button>
    </nav>
  );
}
