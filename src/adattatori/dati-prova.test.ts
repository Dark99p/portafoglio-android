import { describe, expect, it } from "vitest";
import { riepilogoMese } from "../dominio/riepilogo";
import { elencoConti } from "../dominio/saldi";
import { euro } from "../dominio/soldi";
import { istantaneaDiProva } from "./dati-prova";

describe("dati di prova (dal mockup approvato)", () => {
  const { dati, oggi } = istantaneaDiProva();

  it("oggi è il 27 ottobre 2026, come nel mockup", () => {
    expect(oggi).toBe("2026-10-27");
  });

  it("i saldi di oggi sono quelli del mockup", () => {
    const conti = elencoConti(dati, oggi);
    expect(conti.map((c) => [c.nome, euro(c.saldo)])).toEqual([
      ["Revolut", "1.204,15 €"],
      ["Buddy Bank", "458,25 €"],
      ["Risparmio", "1.500,00 €"],
      ["Viaggi", "320,00 €"],
      ["PostePay", "86,50 €"],
    ]);
    expect(euro(conti.reduce((t, c) => t + c.saldo, 0))).toBe("3.568,90 €");
  });

  it("ottobre: entrate e uscite come la Panoramica del mockup (risparmi e trasferimenti fuori)", () => {
    const r = riepilogoMese(dati, 2026, 10, null);
    expect(euro(r.entrate, true)).toBe("+1.470,00 €");
    // il mockup della Panoramica dice 856,04 €: qui c'è in più la Farmacia da controllare (12,90 €) del mockup di Movimenti
    expect(euro(r.uscite)).toBe("868,94 €");
  });

  it("ci sono 2 movimenti da controllare, come nel pallino del mockup", () => {
    expect(dati.movimenti.filter((m) => m.categoria === null)).toHaveLength(2);
  });

  it("ogni categoria usata dai movimenti esiste, e i colori sono tutti diversi", () => {
    const nomi = new Set(dati.categorie.map((c) => c.nome));
    for (const m of dati.movimenti) if (m.categoria) expect(nomi.has(m.categoria), m.categoria).toBe(true);
    const colori = dati.categorie.map((c) => c.colore.toLowerCase());
    expect(new Set(colori).size).toBe(colori.length);
  });
});
