import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { casi } from "../../scripts/casi.ts";
import { settimaneDelMese } from "./calendario";
import { riepilogoMese } from "./riepilogo";
import type { Dati } from "./tipi";

// Il PC risponde con nomi in stile Python (per_categoria); l'app usa perCategoria.
function comeIlPc(r: ReturnType<typeof riepilogoMese>) {
  return {
    mese: r.mese,
    entrate: r.entrate,
    uscite: r.uscite,
    differenza: r.differenza,
    movimenti: r.movimenti,
    per_categoria: r.perCategoria,
    per_settimana: r.perSettimana.map((s) => ({ inizio: s.inizio, fine: s.fine, per_conto: s.perConto })),
    cumulato: r.cumulato,
  };
}

describe("settimane del mese", () => {
  it("sono le stesse del PC (lunedì-domenica, tagliate al mese), anche a febbraio 2028", () => {
    for (const c of casi.settimane) expect(settimaneDelMese(c.anno, c.mese), `${c.anno}-${c.mese}`).toEqual(c.settimane);
  });
});

describe("riepilogo del mese", () => {
  it("è uguale a quello del PC per ogni mese, con tutti i conti, un conto e il conto risparmio", () => {
    for (const c of casi.riepiloghi) {
      const risultato = riepilogoMese(casi.dati, c.anno, c.mese, c.conto);
      expect(comeIlPc(risultato), `${c.anno}-${c.mese} ${c.conto}`).toEqual(c.risultato);
    }
  });

  it("i conti tornano sempre: differenza, categorie e somma progressiva", () => {
    const movimento = fc.record({
      conto: fc.constantFrom("rv", "bb", "rs"),
      giorno: fc.integer({ min: 1, max: 29 }),
      importo: fc.integer({ min: -1_000_000, max: 1_000_000 }),
      categoria: fc.constantFrom(null, "Altro", "Spesa alimentare", "Trasferimento tra conti"),
    });
    fc.assert(
      fc.property(fc.array(movimento, { maxLength: 60 }), fc.constantFrom(null, "rv", "rs"), (lista, conto) => {
        const dati: Dati = {
          conti: casi.dati.conti.filter((c) => ["rv", "bb", "rs"].includes(c.id)),
          categorie: casi.dati.categorie,
          regole: [],
          movimenti: lista.map((m, i) => ({
            impronta: `p${i}`, conto: m.conto, data: `2028-02-${String(m.giorno).padStart(2, "0")}`, descrizione: "x", nota: "",
            importo: m.importo, categoria: m.categoria, categoriaManuale: false,
          })),
        };
        const r = riepilogoMese(dati, 2028, 2, conto);
        expect(r.entrate - r.uscite).toBe(r.differenza);
        expect(r.perCategoria.reduce((t, c) => t + c.uscite, 0)).toBe(r.uscite);
        expect(r.cumulato).toHaveLength(29);
        expect(r.cumulato.at(-1)?.uscite).toBe(r.uscite);
      }),
    );
  });
});

describe("mesi all'indietro", () => {
  it("da ottobre 2026 a dicembre 2025", async () => {
    const { mesiAllIndietro } = await import("./calendario");
    expect(mesiAllIndietro("2026-10-27", "2025-12-31")).toEqual(["2026-10", "2026-09", "2026-08", "2026-07", "2026-06", "2026-05", "2026-04", "2026-03", "2026-02", "2026-01", "2025-12"]);
  });
});
