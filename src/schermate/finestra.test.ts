import { describe, expect, it } from "vitest";
import { misuraNuova } from "./finestra";

const telefono = { larghezza: 411, altezza: 891, verticale: true };

describe("misura della finestra", () => {
  it("la tastiera che si apre non cambia la misura (la finestra non perde il foglio aperto)", () => {
    expect(misuraNuova(telefono, { larghezza: 411, altezza: 420, verticale: true }, true)).toBe(telefono);
  });

  it("senza un campo attivo l'altezza nuova vale", () => {
    expect(misuraNuova(telefono, { larghezza: 411, altezza: 420, verticale: true }, false).altezza).toBe(420);
  });

  it("girare il telefono mentre si scrive cambia la misura", () => {
    const girato = { larghezza: 891, altezza: 300, verticale: false };
    expect(misuraNuova(telefono, girato, true)).toEqual(girato);
  });

  it("la tastiera che si chiude riporta l'altezza intera", () => {
    const dopo = misuraNuova({ ...telefono, altezza: 420 }, telefono, true);
    expect(dopo.altezza).toBe(891);
  });
});
