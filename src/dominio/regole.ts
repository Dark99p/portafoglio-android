// Regole che assegnano la categoria: "se la descrizione contiene X (parola intera), la categoria è Y".
// Stessi risultati del motore del PC (regole.py, importazione.py): lo provano i casi in scripts/casi-pc.json.
import type { Movimento, Regola } from "./tipi";

// Come casefold() di Python per i testi delle banche: minuscole, «ß» → «ss», sigma finale → sigma normale.
function casefold(testo: string): string {
  return testo.toLowerCase().replace(/ß/g, "ss").replace(/ς/g, "σ");
}

/** Minuscole e spazi ridotti a uno: «  Bar   CENTRALE » → «bar centrale». */
export function normalizza(testo: string): string {
  return casefold(testo).split(/\s+/u).filter(Boolean).join(" ");
}

const LETTERA_O_CIFRA = "[\\p{L}\\p{N}_]"; // come \w di Python (lettere, cifre, trattino basso)
const escape = (testo: string) => testo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** La categoria della prima regola il cui testo compare come parola intera; null = «Da controllare». */
export function categoriaPer(descrizione: string, regole: readonly Regola[]): string | null {
  const testo = normalizza(descrizione);
  for (const regola of regole) {
    const cerca = new RegExp(`(?<!${LETTERA_O_CIFRA})${escape(normalizza(regola.testo))}(?!${LETTERA_O_CIFRA})`, "u");
    if (cerca.test(testo)) return regola.categoria;
  }
  return null;
}

const PAROLE_GENERICHE = new Set(["pos", "pagamento", "addebito", "diretto", "bonifico", "favore", "card", "payment", "carta", "acquisto", "presso", "paypal"]);

/** La prima parola che identifica il negozio: «POS 4821 TABACCHI 23» → «TABACCHI». */
export function parolaChiave(descrizione: string): string | null {
  for (const parola of descrizione.replace(/\*/g, " ").replace(/;/g, " ").split(/\s+/u)) {
    if ([...parola].length >= 3 && /^\p{L}+$/u.test(parola) && !PAROLE_GENERICHE.has(casefold(parola))) return parola;
  }
  return null;
}

/** Dà una categoria ai movimenti «Da controllare» che una regola riconosce. Mai a quelli scelti a mano. */
export function applicaRegole(movimenti: readonly Movimento[], regole: readonly Regola[]): { movimenti: Movimento[]; cambiati: number } {
  let cambiati = 0;
  const nuovi = movimenti.map((m) => {
    if (m.categoria !== null || m.categoriaManuale) return m;
    const categoria = categoriaPer(m.descrizione, regole);
    if (categoria === null) return m;
    cambiati += 1;
    return { ...m, categoria };
  });
  return { movimenti: nuovi, cambiati };
}
