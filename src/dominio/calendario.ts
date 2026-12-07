// Date come stringhe "AAAA-MM-GG", calcolate con Date.UTC: niente sorprese dal fuso orario del telefono.

export type Settimana = { inizio: string; fine: string };

const due = (n: number) => String(n).padStart(2, "0");

export function data(anno: number, mese: number, giorno: number): string {
  return `${String(anno).padStart(4, "0")}-${due(mese)}-${due(giorno)}`;
}

export function giorniDelMese(anno: number, mese: number): number {
  return new Date(Date.UTC(anno, mese, 0)).getUTCDate();
}

/** Lunedì = 0 … domenica = 6, come weekday() di Python. */
function giornoDellaSettimana(anno: number, mese: number, giorno: number): number {
  return (new Date(Date.UTC(anno, mese - 1, giorno)).getUTCDay() + 6) % 7;
}

/** Settimane da lunedì a domenica, tagliate ai confini del mese. */
export function settimaneDelMese(anno: number, mese: number): Settimana[] {
  const ultimo = giorniDelMese(anno, mese);
  const settimane: Settimana[] = [];
  let giorno = 1;
  while (giorno <= ultimo) {
    const fine = Math.min(giorno + 6 - giornoDellaSettimana(anno, mese, giorno), ultimo);
    settimane.push({ inizio: data(anno, mese, giorno), fine: data(anno, mese, fine) });
    giorno = fine + 1;
  }
  return settimane;
}

/** "2026-10" → "2026-09"; "2026-01" → "2025-12". */
export function mesePrecedente(mese: string): string {
  const [anno, numero] = mese.split("-").map(Number);
  return numero === 1 ? `${anno - 1}-12` : `${anno}-${due(numero - 1)}`;
}

/** I mesi "AAAA-MM" dal più recente (`ultimo`) indietro fino a `primo` compreso. */
export function mesiAllIndietro(ultimo: string, primo: string): string[] {
  const mesi: string[] = [];
  let [a, m] = ultimo.slice(0, 7).split("-").map(Number);
  while (`${String(a).padStart(4, "0")}-${due(m)}` >= primo.slice(0, 7)) {
    mesi.push(`${String(a).padStart(4, "0")}-${due(m)}`);
    m -= 1;
    if (m < 1) [a, m] = [a - 1, 12];
  }
  return mesi;
}
