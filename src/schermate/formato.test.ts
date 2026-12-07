import { describe, expect, it } from "vitest";
import { cifre, euroTondo, giornoCorto, giornoLungo, meseCorto, meseMinuscolo, nomeMese } from "./formato";

describe("testi delle schermate", () => {
  it("mesi e giorni come nel mockup", () => {
    expect(nomeMese("2026-10")).toBe("Ottobre 2026");
    expect(meseMinuscolo("2026-09")).toBe("settembre");
    expect(meseCorto("2026-05")).toBe("mag");
    expect(giornoCorto("2026-10-07")).toBe("7 ott");
    expect(giornoLungo("2026-10-27")).toBe("Martedì 27 ottobre");
    expect(giornoLungo("2025-12-31", true)).toBe("Mercoledì 31 dicembre 2025");
  });

  it("euro arrotondati per gli assi e cifre sopra le barre", () => {
    expect(euroTondo(410449)).toBe("4.104 €");
    expect(euroTondo(410450)).toBe("4.105 €");
    expect(cifre(21040)).toBe("210,40");
    expect(cifre(123456)).toBe("1.234,56");
  });
});
