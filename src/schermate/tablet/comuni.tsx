// Pezzi del tablet copiati da Tablet.dc.html: pillole, segmenti, la tendina con la spunta e il foglio grande.
import type { ReactNode } from "react";
import { IconaSpuntaTendina } from "../icone";
import { stile } from "../stile";

/** pillola dei conti e delle categorie (chip del mockup) */
export const chip = (attivo: boolean) =>
  "display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px; border-radius: 20px; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; " +
  (attivo ? "border: 1px solid var(--chipOn); background: var(--chipOn); color: var(--chipOnInk)" : "border: 1px solid var(--lineC); background: var(--card); color: var(--ink2)");

/** pillola dei filtri con la freccia (pillola del mockup) */
export const pillola = (attiva: boolean) =>
  "display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 12px 0 16px; border-radius: 20px; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; " +
  (attiva ? "border: 1px solid var(--chipOn); background: var(--chipOn); color: var(--chipOnInk)" : "border: 1px solid var(--lineC); background: var(--card); color: var(--ink)");

/** voce di un segmento (Tutti/Entrate/Uscite, Blocca dopo, Formato) */
export const segmento = (attivo: boolean) =>
  "min-height: 36px; padding: 0 12px; border: 0; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; " +
  (attivo ? "background: var(--card); color: var(--ink); box-shadow: 0 1px 2px rgba(15,23,42,.12)" : "background: transparent; color: var(--ink2)");

export const CARTA = "background: var(--card); border: 1px solid var(--line); border-radius: 16px;";

type VoceTendina = { valore: string; nome: string; colore?: string | null };
type PropsTendina = { titolo: string; voci: VoceTendina[]; scelta: string; scegli: (valore: string) => void; chiudi: () => void; versoAlto?: boolean; larghezza: string };

/** Menu a tendina dell'app: riquadro della carta, righe da 44 px, spunta sulla voce scelta. */
export function Tendina({ titolo, voci, scelta, scegli, chiudi, versoAlto = false, larghezza }: PropsTendina) {
  const posto = versoAlto ? "bottom: calc(100% + 6px)" : "top: calc(100% + 6px)";
  return (
    <>
      <button type="button" tabIndex={-1} aria-label="Chiudi il menu" onClick={chiudi} style={stile("position: fixed; inset: 0; z-index: 20; border: 0; background: transparent; cursor: default")} />
      <ul role="listbox" aria-label={titolo} className="tendina" style={stile(`position: absolute; ${posto}; left: 0; z-index: 21; min-width: ${larghezza}; max-height: 320px; overflow-y: auto; margin: 0; padding: 6px; list-style: none; box-sizing: border-box; border-radius: 12px; border: 1px solid var(--line); background: var(--card); box-shadow: 0 12px 32px rgba(15,23,42,.18)`)}>
        {voci.map((v) => {
          const sc = v.valore === scelta;
          return (
            <li key={v.valore} role="option" aria-selected={sc}>
              <button type="button" onClick={() => scegli(v.valore)} style={stile("display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 0 10px; border: 0; border-radius: 8px; text-align: left; font-size: 14px; white-space: nowrap; cursor: pointer; color: var(--ink); " + (sc ? "background: var(--chip); font-weight: 600" : "background: transparent; font-weight: 400"))}>
                <span aria-hidden="true" style={v.colore ? { ...stile("flex-shrink: 0; width: 10px; height: 10px; border-radius: 50%"), background: v.colore } : { display: "none" }} />
                <span style={stile("flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis")}>{v.nome}</span>
                <span style={{ ...stile("display: flex; color: var(--pos)"), visibility: sc ? "visible" : "hidden" }}>
                  <IconaSpuntaTendina />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Foglio del tablet: sale dal basso, largo quanto lo schermo, con il contenuto al centro (al massimo 720 px). */
export function FoglioGrande({ titolo, chiudi, children }: { titolo: string; chiudi: () => void; children: ReactNode }) {
  return (
    <div style={stile("position: absolute; inset: 0; z-index: 10; display: flex; flex-direction: column")}>
      <button type="button" className="velo" aria-label="Chiudi" onClick={chiudi} style={stile("flex: 1; min-height: 120px; border: 0; background: var(--velo); cursor: pointer")} />
      <section role="dialog" className="foglio-tablet" aria-label={titolo} style={stile("align-self: stretch; width: 100%; max-height: 78%; overflow-y: auto; box-sizing: border-box; padding: 12px max(32px, calc(50% - 360px)) 32px; border-radius: 28px 28px 0 0; background: var(--card); display: flex; flex-direction: column; gap: 16px; box-shadow: 0 -8px 32px rgba(15,23,42,.18)")}>
        <span aria-hidden="true" style={stile("align-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--lineC)")} />
        <div style={stile("display: flex; align-items: center; justify-content: space-between; gap: 12px")}>
          <h2 style={stile("margin: 0; font-size: 20px; font-weight: 600")}>{titolo}</h2>
          <button type="button" aria-label="Chiudi" onClick={chiudi} style={stile("width: 44px; height: 44px; margin-right: -12px; border: 0; border-radius: 10px; background: transparent; color: var(--ink2); font-size: 24px; cursor: pointer")}>×</button>
        </div>
        {children}
      </section>
    </div>
  );
}

/** Campo del foglio (etichetta sopra, 44 px) */
export const ETICHETTA = "display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--ink2)";
export const CAMPO = "min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 15px";
export const PRIMARIO = "align-self: flex-start; min-height: 44px; padding: 0 24px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; cursor: pointer";
export const SECONDARIO = "align-self: flex-start; min-height: 44px; padding: 0 16px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 14px; font-weight: 600; cursor: pointer";
