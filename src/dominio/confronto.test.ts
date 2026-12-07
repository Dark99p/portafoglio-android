import { describe, expect, it } from "vitest";
import { confrontoMese, variazioneCategoria } from "./confronto";
import type { Riepilogo } from "./riepilogo";

function riepilogo(mese: string, giorni: number, usciteDelGiorno: (g: number) => number): Riepilogo {
  let totale = 0;
  const cumulato = Array.from({ length: giorni }, (_, i) => ({ giorno: i + 1, uscite: (totale += usciteDelGiorno(i + 1)) }));
  return { mese, entrate: 0, uscite: totale, differenza: -totale, movimenti: giorni, perCategoria: [], perSettimana: [], cumulato };
}

describe("confronto con il mese prima (come la pagina Mesi del PC)", () => {
  const ottobre = riepilogo("2026-10", 31, () => 1000);
  const settembre = riepilogo("2026-09", 30, () => 1200);

  it("mese in corso: conta fino a oggi e confronta allo stesso giorno", () => {
    expect(confrontoMese(ottobre, settembre, "2026-10", "2026-10-27")).toEqual({
      contati: 27, completo: false, oraAttuale: 27000, oraPrima: 32400, finePrima: 36000, differenza: -5400,
    });
  });

  it("mese passato: tutto il mese; il giorno 31 si confronta con l'ultimo giorno del mese prima", () => {
    expect(confrontoMese(ottobre, settembre, "2026-10", "2026-11-03")).toEqual({
      contati: 31, completo: true, oraAttuale: 31000, oraPrima: 36000, finePrima: 36000, differenza: -5000,
    });
  });

  it("mese nel futuro: nessun giorno contato", () => {
    expect(confrontoMese(ottobre, settembre, "2026-10", "2026-09-15")).toMatchObject({ contati: 0, completo: false, oraAttuale: 0, oraPrima: 0, differenza: 0 });
  });
});

describe("variazione di una categoria", () => {
  it("uguale, nuova, in su e in giù in percentuale", () => {
    expect(variazioneCategoria(5000, 5000)).toBe("uguale");
    expect(variazioneCategoria(5000, 0)).toBe("nuova");
    expect(variazioneCategoria(12500, 10000)).toEqual({ verso: "su", percento: 25 });
    expect(variazioneCategoria(7000, 10000)).toEqual({ verso: "giù", percento: 30 });
  });
});
