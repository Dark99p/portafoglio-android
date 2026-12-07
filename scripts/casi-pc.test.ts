import { describe, expect, it } from "vitest";
import { casi } from "./casi.ts";

describe("casi calcolati dal PC", () => {
  it("sono completi e con importi in centesimi interi", () => {
    expect(casi.seme).toBe(2026);
    expect(casi.dati.movimenti).toHaveLength(646);
    expect(casi.dati.conti.filter((c) => c.risparmio).map((c) => c.id)).toEqual(["rs"]);
    for (const m of casi.dati.movimenti) expect(Number.isSafeInteger(m.importo)).toBe(true);
    expect(casi.riepiloghi).toHaveLength(78);
    expect(casi.applicaRegole.cambiati).toBeGreaterThan(0);
  });
});
