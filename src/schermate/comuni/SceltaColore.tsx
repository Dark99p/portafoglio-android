// Scelta del colore del mockup: 12 colori proposti, «+ Altri colori» (18 in più) e la tonalità con l'anteprima.
import { useState } from "react";
import { stile } from "../stile";

export const PALETTE_CATEGORIE: [string, string][] = [
  ["#2a78d6", "Blu cielo"], ["#eb6834", "Arancio"], ["#1baf7a", "Smeraldo"], ["#eda100", "Giallo oro"], ["#e87ba4", "Rosa chiaro"], ["#008300", "Verde bosco"],
  ["#0891b2", "Azzurro"], ["#be185d", "Lampone"], ["#65a30d", "Verde oliva"], ["#b45309", "Ambra scuro"], ["#7c3aed", "Viola"], ["#475569", "Grigio ardesia"],
];
const ALTRI: [string, string][] = [
  ["#991b1b", "Rosso scuro"], ["#dc2626", "Rosso"], ["#f97316", "Mandarino"], ["#a16207", "Senape"], ["#4d7c0f", "Verde muschio"], ["#15803d", "Verde prato"],
  ["#047857", "Verde smeraldo"], ["#0f766e", "Ottanio"], ["#0369a1", "Blu mare"], ["#1d4ed8", "Blu reale"], ["#4338ca", "Indaco"], ["#6d28d9", "Viola scuro"],
  ["#a21caf", "Fucsia"], ["#c026d3", "Magenta"], ["#9f1239", "Bordeaux"], ["#78350f", "Marrone"], ["#57534e", "Pietra"], ["#334155", "Ardesia scuro"],
];

/** Il colore proposto per una categoria nuova: il Lampone del mockup, o il primo libero se è già usato (fase A9). */
export function coloreLibero(usati: string[]): string {
  const occupati = new Set(usati.map((c) => c.toLowerCase()));
  const preferito = "#be185d";
  if (!occupati.has(preferito)) return preferito;
  return PALETTE_CATEGORIE.find(([hex]) => !occupati.has(hex))?.[0] ?? preferito;
}

/** Colore da tonalità, con saturazione e luminosità fisse perché resti leggibile sui fondi dell'app (dal mockup). */
export function daTono(h: number): string {
  const sat = 0.65;
  const luce = 0.45;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(luce, 1 - luce);
  const f = (n: number) => luce - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return "#" + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
}

const GRIGLIA = "display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px";
function cerchio(hex: string, scelto: boolean) {
  return { ...stile("width: 44px; height: 44px; justify-self: center; padding: 0; border-radius: 50%; cursor: pointer"), background: hex, ...(scelto ? stile("border: 3px solid var(--ink); box-shadow: inset 0 0 0 3px var(--card)") : { border: 0 }) };
}

type Props = { colore: string; scegli: (hex: string) => void; palette?: [string, string][]; conAltri?: boolean };

export function SceltaColore({ colore, scegli, palette = PALETTE_CATEGORIE, conAltri = true }: Props) {
  const [altri, setAltri] = useState(false);
  const [tono, setTono] = useState(200);
  const c = colore.toLowerCase();
  return (
    <>
      <div role="group" aria-label="Colore" style={stile(GRIGLIA)}>
        {palette.map(([hex, nome]) => (
          <button key={hex} type="button" aria-label={nome} aria-pressed={hex === c} onClick={() => scegli(hex)} style={cerchio(hex, hex === c)} />
        ))}
      </div>
      {conAltri && (
        <button type="button" onClick={() => setAltri(!altri)} aria-expanded={altri} style={stile("align-self: flex-start; min-height: 40px; padding: 0 14px; border-radius: 20px; border: 1px dashed var(--lineC); background: transparent; color: var(--pos); font-size: 14px; font-weight: 600; cursor: pointer")}>
          {altri ? "Meno colori" : "+ Altri colori"}
        </button>
      )}
      {conAltri && altri && (
        <div style={stile("display: flex; flex-direction: column; gap: 12px; padding: 12px; border-radius: 16px; background: var(--chip)")}>
          <div role="group" aria-label="Altri colori" style={stile(GRIGLIA)}>
            {ALTRI.map(([hex, nome]) => (
              <button key={hex} type="button" aria-label={nome} aria-pressed={hex === c} onClick={() => scegli(hex)} style={cerchio(hex, hex === c)} />
            ))}
          </div>
          <label style={stile("display: flex; flex-direction: column; gap: 8px; font-size: 13px; color: var(--ink2)")}>
            Tonalità
            <input className="tono" type="range" min="0" max="359" step="1" value={tono} onChange={(e) => setTono(Number(e.currentTarget.value))} />
          </label>
          <div style={stile("display: flex; align-items: center; gap: 12px")}>
            <span aria-hidden="true" style={{ ...stile("width: 44px; height: 44px; flex-shrink: 0; border-radius: 50%; border: 3px solid var(--card); box-shadow: 0 0 0 1px var(--lineC)"), background: daTono(tono) }} />
            <span style={stile("flex: 1; font-size: 13px; color: var(--ink2)")}>{`Colore scelto ${daTono(tono)}`}</span>
            <button type="button" onClick={() => scegli(daTono(tono))} style={stile("min-height: 40px; padding: 0 14px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 13px; font-weight: 600; cursor: pointer")}>
              Usa questo colore
            </button>
          </div>
        </div>
      )}
    </>
  );
}
