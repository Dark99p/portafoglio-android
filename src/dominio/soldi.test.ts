import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ImportoNonValido, centesimi, euro } from "./soldi";

describe("euro", () => {
  it("scrive gli importi all'italiana, con il meno tipografico", () => {
    expect(euro(-123456)).toBe("−1.234,56 €");
    expect(euro(500, true)).toBe("+5,00 €");
    expect(euro(0)).toBe("0,00 €");
    expect(euro(0, true)).toBe("0,00 €");
    expect(euro(100000000)).toBe("1.000.000,00 €");
  });

  it("dal testo si ritorna sempre allo stesso numero di centesimi", () => {
    fc.assert(
      fc.property(fc.integer({ min: -Number.MAX_SAFE_INTEGER, max: Number.MAX_SAFE_INTEGER }), (c) => {
        const testo = euro(c, true);
        const cifre = Number(testo.replace(/[^\d]/g, ""));
        expect(testo.startsWith("−") ? -cifre : cifre).toBe(c);
      }),
    );
  });
});

describe("centesimi", () => {
  it("accetta solo interi sicuri", () => {
    expect(centesimi(-42)).toBe(-42);
    expect(() => centesimi(1.5)).toThrow(ImportoNonValido);
    expect(() => centesimi(Number.MAX_SAFE_INTEGER + 1)).toThrow(ImportoNonValido);
    expect(() => centesimi(Number.NaN)).toThrow(ImportoNonValido);
  });
});
