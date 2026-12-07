// Testi delle schermate: mesi, giorni e importi scritti come nel mockup.
import { euro } from "../dominio/soldi";

export const MESI = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];
export const GIORNI = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];

const migliaia = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** "2026-10" → "Ottobre 2026" */
export const nomeMese = (mese: string) => `${MESI[Number(mese.slice(5, 7)) - 1]} ${mese.slice(0, 4)}`;
/** "2026-10" → "ottobre" */
export const meseMinuscolo = (mese: string) => MESI[Number(mese.slice(5, 7)) - 1].toLowerCase();
/** "2026-10" → "ott" */
export const meseCorto = (mese: string) => MESI[Number(mese.slice(5, 7)) - 1].slice(0, 3).toLowerCase();
/** "2026-10-27" → "27 ott" */
export const giornoCorto = (data: string) => `${Number(data.slice(8, 10))} ${meseCorto(data)}`;

/** "2026-10-27" → "Martedì 27 ottobre" (con l'anno se richiesto) */
export function giornoLungo(data: string, conAnno = false): string {
  const [a, m, g] = data.split("-").map(Number);
  const settimana = GIORNI[new Date(Date.UTC(a, m - 1, g)).getUTCDay()];
  return `${settimana} ${g} ${MESI[m - 1].toLowerCase()}${conAnno ? ` ${a}` : ""}`;
}

/** Euro senza centesimi, arrotondati: 410400 → "4.104 €" (assi dei grafici) */
export const euroTondo = (centesimi: number) => `${centesimi < 0 ? "−" : ""}${migliaia(Math.round(Math.abs(centesimi) / 100))} €`;

/** Importi senza simbolo con i centesimi: 21040 → "210,40" (sopra le barre) */
export const cifre = (centesimi: number) => euro(centesimi).replace(" €", "").replace("−", "−");

export { euro };
