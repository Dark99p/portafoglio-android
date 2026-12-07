// «Stai spendendo più o meno del mese prima?»: stesso calcolo della pagina Mesi del PC (Mesi.tsx).
// Per il mese in corso si confronta allo stesso giorno; per un mese passato tutto il mese.
import type { Riepilogo } from "./riepilogo";

export type Confronto = {
  contati: number; // giorni del mese considerati
  completo: boolean;
  oraAttuale: number; // uscite del mese fino al giorno contato
  oraPrima: number; // uscite del mese prima fino allo stesso giorno
  finePrima: number; // uscite di tutto il mese prima
  differenza: number;
};

function spesaAl(r: Riepilogo, giorno: number): number {
  return giorno > 0 ? (r.cumulato[Math.min(giorno, r.cumulato.length) - 1]?.uscite ?? 0) : 0;
}

/** `mese` è "AAAA-MM", `oggi` è "AAAA-MM-GG". */
export function confrontoMese(attuale: Riepilogo, prima: Riepilogo, mese: string, oggi: string): Confronto {
  const meseOggi = oggi.slice(0, 7);
  const giorniMese = attuale.cumulato.length;
  const contati = mese === meseOggi ? Math.min(Number(oggi.slice(8, 10)), giorniMese) : mese < meseOggi ? giorniMese : 0;
  const oraAttuale = spesaAl(attuale, contati);
  const oraPrima = spesaAl(prima, contati);
  return {
    contati,
    completo: contati === giorniMese,
    oraAttuale,
    oraPrima,
    finePrima: spesaAl(prima, prima.cumulato.length),
    differenza: oraAttuale - oraPrima,
  };
}

export type Variazione = "uguale" | "nuova" | { verso: "su" | "giù"; percento: number };

/** Come è cambiata una categoria rispetto al mese prima. */
export function variazioneCategoria(ora: number, prima: number): Variazione {
  const d = ora - prima;
  if (d === 0) return "uguale";
  if (!prima) return "nuova";
  return { verso: d > 0 ? "su" : "giù", percento: Math.abs(Math.round((d / prima) * 100)) };
}
