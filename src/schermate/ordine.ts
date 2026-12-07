// Ordine delle categorie nelle liste, come nel mockup: prima le spese del mese (dalla più grande), poi entrate e
// trasferimenti. Lo usano Categorie del telefono e, nel tablet, l'elenco, le pillole e le tendine.
import { filtraMovimenti } from "../dominio/movimenti";
import { TRASFERIMENTO, type Categoria, type Dati } from "../dominio/tipi";

export type CategoriaDelMese = Categoria & { quanti: number; uscite: number; totale: number };

export function categorieDelMese(dati: Dati, mese: string): CategoriaDelMese[] {
  const delMese = filtraMovimenti(dati, { anno: Number(mese.slice(0, 4)), mese: Number(mese.slice(5, 7)) });
  return dati.categorie
    .map((c) => {
      const suoi = delMese.filter((m) => m.categoria === c.nome);
      const uscite = suoi.reduce((t, m) => (m.importo < 0 ? t - m.importo : t), 0);
      return { ...c, quanti: suoi.length, uscite, totale: suoi.reduce((t, m) => t + Math.abs(m.importo), 0) };
    })
    .sort((a, b) => Number(a.nome === TRASFERIMENTO) - Number(b.nome === TRASFERIMENTO) || b.uscite - a.uscite || b.totale - a.totale || a.nome.localeCompare(b.nome, "it"));
}
