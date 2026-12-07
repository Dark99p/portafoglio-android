import { describe, expect, it } from "vitest";
import { casi } from "../../scripts/casi.ts";
import { filtraMovimenti, type Filtro } from "./movimenti";
import { elencoConti, saldiMensili } from "./saldi";

describe("saldi e conti, confronto con il PC", () => {
  it("saldi di fine mese per conto uguali al PC", () => {
    for (const c of casi.saldiMensili) {
      const risultato = saldiMensili(casi.dati, c.finoA).map((s) => ({ mese: s.mese, per_conto: s.perConto, totale: s.totale }));
      expect(risultato, c.finoA).toEqual(c.risultato);
    }
  });

  it("elenco dei conti con il saldo di oggi uguale al PC", () => {
    expect(elencoConti(casi.dati, casi.conti.finoA)).toEqual(casi.conti.risultato);
  });
});

describe("filtri dei movimenti, confronto con il PC", () => {
  it("stessi movimenti, nello stesso ordine, per ogni filtro (anche ricerche con accenti e «ß»)", () => {
    for (const c of casi.movimenti) {
      const f = c.filtro;
      const filtro: Filtro = {
        anno: f.anno as number | undefined,
        mese: f.mese as number | undefined,
        conto: f.conto as string | undefined,
        categoria: f.categoria as string | undefined,
        testo: f.testo as string | undefined,
        settimanaInizio: f.settimana_inizio as string | undefined,
      };
      const risultato = filtraMovimenti(casi.dati, filtro).map((m) => ({
        impronta: m.impronta, conto: m.conto, data: m.data, descrizione: m.descrizione, nota: m.nota,
        importo: m.importo, categoria: m.categoria, categoria_manuale: m.categoriaManuale ? 1 : 0,
      }));
      expect(risultato, JSON.stringify(f)).toEqual(c.risultato);
    }
  });
});
