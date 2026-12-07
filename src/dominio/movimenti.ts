// Filtri dei movimenti (anno, mese, settimana, conto, categoria, ricerca), come movimenti() del PC.
// La ricerca imita SQLite: nella descrizione e nella nota maiuscole e minuscole contano uguali solo per A-Z;
// il testo cercato invece passa tutto in minuscolo, come fa Python; «%» e «_» valgono come jolly di LIKE.
import { data, giorniDelMese, settimaneDelMese } from "./calendario";
import { DA_CONTROLLARE, type Dati, type Movimento } from "./tipi";

export type Filtro = {
  anno?: number;
  mese?: number;
  conto?: string;
  categoria?: string;
  testo?: string;
  settimanaInizio?: string;
};

const minuscoleAscii = (testo: string) => testo.replace(/[A-Z]/g, (l) => l.toLowerCase());

function comeLike(testo: string): RegExp {
  const parti = [...minuscoleAscii(testo.toLowerCase())].map((c) =>
    c === "%" ? ".*" : c === "_" ? "." : c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  return new RegExp(`^.*${parti.join("")}.*$`, "su");
}

export function filtraMovimenti(dati: Dati, filtro: Filtro): Movimento[] {
  const { anno, mese, conto, categoria, testo, settimanaInizio } = filtro;
  let inizio: string | null = null;
  let fine: string | null = null;
  if (anno && !mese) {
    inizio = data(anno, 1, 1);
    fine = data(anno, 12, 31);
  }
  if (anno && mese) {
    inizio = data(anno, mese, 1);
    fine = data(anno, mese, giorniDelMese(anno, mese));
    const settimana = settimanaInizio ? settimaneDelMese(anno, mese).find((s) => s.inizio === settimanaInizio) : undefined;
    if (settimana) {
      inizio = settimana.inizio;
      fine = settimana.fine;
    }
  }
  const cerca = testo ? comeLike(testo) : null;
  return dati.movimenti
    .filter((m) => inizio === null || fine === null || (m.data >= inizio && m.data <= fine))
    .filter((m) => !conto || m.conto === conto)
    .filter((m) => (categoria === DA_CONTROLLARE ? m.categoria === null : !categoria || m.categoria === categoria))
    .filter((m) => !cerca || cerca.test(minuscoleAscii(m.descrizione)) || cerca.test(minuscoleAscii(m.nota)))
    .sort((a, b) => (a.data !== b.data ? (a.data < b.data ? 1 : -1) : a.impronta < b.impronta ? -1 : a.impronta > b.impronta ? 1 : 0));
}
