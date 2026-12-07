// Riepilogo di un mese: entrate, uscite, categorie, settimane, somma progressiva delle uscite.
// Stesse regole di riepilogo_mese del PC (servizi.py):
// - i trasferimenti tra conti non contano;
// - con «tutti i conti» i conti risparmio restano fuori dalle spese (contano solo nei saldi).
import { data, giorniDelMese, settimaneDelMese } from "./calendario";
import { centesimi } from "./soldi";
import { COLORE_DA_CONTROLLARE, DA_CONTROLLARE, TRASFERIMENTO, type Dati } from "./tipi";

export type Riepilogo = {
  mese: string;
  entrate: number;
  uscite: number;
  differenza: number;
  movimenti: number;
  perCategoria: { categoria: string; uscite: number; colore: string }[];
  perSettimana: { inizio: string; fine: string; perConto: Record<string, number> }[];
  cumulato: { giorno: number; uscite: number }[];
};

/** I conti dei grafici delle spese: quello scelto, oppure tutti tranne i risparmi. */
export function contiDelleSpese(dati: Dati, conto: string | null): string[] {
  return conto !== null ? dati.conti.filter((c) => c.id === conto).map((c) => c.id) : dati.conti.filter((c) => !c.risparmio).map((c) => c.id);
}

export function riepilogoMese(dati: Dati, anno: number, mese: number, conto: string | null): Riepilogo {
  const inizio = data(anno, mese, 1);
  const fine = data(anno, mese, giorniDelMese(anno, mese));
  const risparmi = new Set(dati.conti.filter((c) => c.risparmio).map((c) => c.id));
  const righe = dati.movimenti.filter(
    (m) =>
      m.data >= inizio && m.data <= fine &&
      (conto === null ? !risparmi.has(m.conto) : m.conto === conto) &&
      m.categoria !== TRASFERIMENTO,
  );
  const colori = new Map(dati.categorie.map((c) => [c.nome, c.colore]));
  let entrate = 0;
  let uscite = 0;
  const perCategoria = new Map<string, number>();
  for (const m of righe) {
    const importo = centesimi(m.importo);
    if (importo > 0) entrate += importo;
    if (importo < 0) {
      uscite -= importo;
      const nome = m.categoria ?? DA_CONTROLLARE;
      perCategoria.set(nome, (perCategoria.get(nome) ?? 0) - importo);
    }
  }

  const ids = contiDelleSpese(dati, conto);
  const perSettimana = settimaneDelMese(anno, mese).map((s) => {
    const perConto: Record<string, number> = Object.fromEntries(ids.map((i) => [i, 0]));
    for (const m of righe) {
      if (m.importo < 0 && m.data >= s.inizio && m.data <= s.fine && m.conto in perConto) perConto[m.conto] -= m.importo;
    }
    return { inizio: s.inizio, fine: s.fine, perConto };
  });

  const giorni = giorniDelMese(anno, mese);
  const delGiorno = Array.from({ length: giorni + 1 }, () => 0);
  for (const m of righe) if (m.importo < 0) delGiorno[Number(m.data.slice(8, 10))] -= m.importo;
  const cumulato: { giorno: number; uscite: number }[] = [];
  let totale = 0;
  for (let g = 1; g <= giorni; g++) {
    totale += delGiorno[g];
    cumulato.push({ giorno: g, uscite: totale });
  }

  return {
    mese: `${String(anno).padStart(4, "0")}-${String(mese).padStart(2, "0")}`,
    entrate,
    uscite,
    differenza: entrate - uscite,
    movimenti: righe.length,
    perCategoria: [...perCategoria.entries()]
      .sort(([na, a], [nb, b]) => b - a || (na < nb ? -1 : na > nb ? 1 : 0))
      .map(([categoria, valore]) => ({ categoria, uscite: valore, colore: colori.get(categoria) ?? COLORE_DA_CONTROLLARE })),
    perSettimana,
    cumulato,
  };
}
