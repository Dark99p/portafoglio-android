// Saldi dei conti: saldo iniziale più tutti i movimenti fino a un giorno. Come saldi_mensili e conti del PC.
import { data, giorniDelMese } from "./calendario";
import type { Dati } from "./tipi";

export function saldo(dati: Dati, conto: string, finoA: string): number {
  const c = dati.conti.find((x) => x.id === conto);
  if (!c) return 0;
  return dati.movimenti.reduce((t, m) => (m.conto === conto && m.data <= finoA ? t + m.importo : t), c.saldoIniziale);
}

/** Saldo di fine mese per conto negli ultimi `mesi` mesi; l'ultimo si ferma a `finoA`. Comprende i risparmi. */
export function saldiMensili(dati: Dati, finoA: string, mesi = 6): { mese: string; perConto: Record<string, number>; totale: number }[] {
  const annoFine = Number(finoA.slice(0, 4));
  const meseFine = Number(finoA.slice(5, 7));
  const risultato = [];
  for (let indietro = mesi - 1; indietro >= 0; indietro--) {
    let anno = annoFine;
    let mese = meseFine - indietro;
    while (mese < 1) {
      anno -= 1;
      mese += 12;
    }
    const fine = indietro === 0 ? finoA : data(anno, mese, giorniDelMese(anno, mese));
    const perConto: Record<string, number> = Object.fromEntries(dati.conti.map((c) => [c.id, saldo(dati, c.id, fine)]));
    risultato.push({
      mese: `${String(anno).padStart(4, "0")}-${String(mese).padStart(2, "0")}`,
      perConto,
      totale: Object.values(perConto).reduce((t, v) => t + v, 0),
    });
  }
  return risultato;
}

/** I conti con il saldo a `finoA`, nell'ordine del PC. Il nome vuoto diventa quello della banca. */
export function elencoConti(dati: Dati, finoA: string) {
  return dati.conti.map((c) => ({
    id: c.id,
    banca: c.banca,
    nome: c.nome || c.banca,
    tipo: c.tipo,
    colore: c.colore,
    saldo: saldo(dati, c.id, finoA),
    risparmio: c.risparmio,
    collegato: c.collegato ?? false,
  }));
}
