import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { casi } from "../../scripts/casi.ts";
import { applicaRegole, categoriaPer, parolaChiave } from "./regole";

describe("regole, confronto con il PC", () => {
  it("categoriaPer dà la stessa categoria del PC", () => {
    for (const c of casi.categoriaPer) expect(categoriaPer(c.descrizione, casi.dati.regole), c.descrizione).toBe(c.categoria);
  });

  it("parolaChiave trova la stessa parola del PC", () => {
    for (const c of casi.parolaChiave) expect(parolaChiave(c.descrizione), c.descrizione).toBe(c.parola);
  });

  it("applicaRegole sistema gli stessi movimenti del PC", () => {
    const { movimenti, cambiati } = applicaRegole(casi.applicaRegole.prima, casi.dati.regole);
    expect(cambiati).toBe(casi.applicaRegole.cambiati);
    expect(movimenti).toEqual(casi.applicaRegole.dopo);
  });
});

describe("regole, casi particolari", () => {
  const regole = [{ testo: "Bar", categoria: "Ristoranti e bar" }];

  it("«Bar» non trova «Barbiere», ma trova «il BAR»", () => {
    expect(categoriaPer("Barbiere Gino", regole)).toBeNull();
    expect(categoriaPer("il   BAR centrale", regole)).toBe("Ristoranti e bar");
  });

  it("un movimento scelto a mano non cambia mai", () => {
    fc.assert(
      fc.property(fc.string(), fc.constantFrom("Altro", "Spesa alimentare"), (descrizione, categoria) => {
        const m = { impronta: "x", conto: "rv", data: "2026-10-01", descrizione, nota: "", importo: -100, categoria: null, categoriaManuale: true };
        const risultato = applicaRegole([m], [{ testo: descrizione || "x", categoria }]);
        expect(risultato.movimenti[0]).toEqual(m);
        expect(risultato.cambiati).toBe(0);
      }),
    );
  });
});
