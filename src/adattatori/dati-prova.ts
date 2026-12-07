// Modalità di prova dell'app Android: nella versione pubblica è vuota (solo categorie e regole di partenza).
import type { Categoria, Conto, Dati, Movimento, Regola } from "../dominio/tipi";
import type { Istantanea } from "../porte/archivio";

const OGGI = "2026-10-27";

// Pubblicato senza dati: niente conti, movimenti o regole personali. Restano solo le categorie e le regole di partenza dell'app.
const CONTI: (Omit<Conto, "saldoIniziale"> & { saldoOggi: number })[] = [];

const CATEGORIE: Categoria[] = [
  { nome: "Casa e bollette", colore: "#2a78d6", predefinita: true },
  { nome: "Spesa alimentare", colore: "#eb6834", predefinita: true },
  { nome: "Acquisti online", colore: "#1baf7a", predefinita: true },
  { nome: "Ristoranti e bar", colore: "#eda100", predefinita: true },
  { nome: "Trasporti", colore: "#e87ba4", predefinita: true },
  { nome: "Abbonamenti", colore: "#008300", predefinita: true },
  { nome: "Altro", colore: "#a8a49c", predefinita: true },
  { nome: "Entrate", colore: "#1c5cab", predefinita: true },
  { nome: "Trasferimento tra conti", colore: "#9aa3b2", predefinita: true },
];

const REGOLE: Regola[] = [
  ...["Esselunga", "Coop", "Lidl", "Carrefour"].map((t) => ({ testo: t, categoria: "Spesa alimentare", origine: "di partenza" })),
  ...["Amazon", "Zalando"].map((t) => ({ testo: t, categoria: "Acquisti online", origine: "di partenza" })),
  ...["Trenord", "ATM", "Italo", "Trenitalia"].map((t) => ({ testo: t, categoria: "Trasporti", origine: "di partenza" })),
  ...["Netflix", "Spotify", "Iliad"].map((t) => ({ testo: t, categoria: "Abbonamenti", origine: "di partenza" })),
  ...["Affitto", "Enel", "A2A"].map((t) => ({ testo: t, categoria: "Casa e bollette", origine: "di partenza" })),
  ...["Bar", "Ristorante", "Pizzeria"].map((t) => ({ testo: t, categoria: "Ristoranti e bar", origine: "di partenza" })),
];

function movimentiDiProva(): Movimento[] {
  return [];
}

export function datiDiProva(): Dati {
  const movimenti = movimentiDiProva();
  const conti: Conto[] = CONTI.map(({ saldoOggi, ...c }) => ({
    ...c,
    // il saldo iniziale è quello che fa tornare il saldo di oggi del mockup
    saldoIniziale: saldoOggi - movimenti.filter((m) => m.conto === c.id && m.data <= OGGI).reduce((t, m) => t + m.importo, 0),
  }));
  return { conti, movimenti, regole: REGOLE.map((r) => ({ ...r })), categorie: CATEGORIE.map((c) => ({ ...c })) };
}

export function istantaneaDiProva(): Istantanea {
  return {
    dati: datiDiProva(),
    oggi: OGGI,
    copiaDelPc: "2026-10-27T10:42",
    bancheAggiornate: "2026-10-27T07:00",
    report: [],
    copieDiSicurezza: [],
    email: [],
  };
}
