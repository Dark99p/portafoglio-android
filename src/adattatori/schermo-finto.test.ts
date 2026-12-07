import { describe, expect, it } from "vitest";
import { creaSchermoFinto } from "./schermo-finto";

describe("schermo finto (prova sul PC)", () => {
  it("di base non è un pieghevole", async () => {
    expect(await creaSchermoFinto().informazioni()).toEqual({ pieghevole: false, piega: "nessuna" });
  });

  it("restituisce il pieghevole impostato e cambia quando lo si piega", async () => {
    const schermo = creaSchermoFinto({ pieghevole: true, piega: "piatta" });
    expect(await schermo.informazioni()).toEqual({ pieghevole: true, piega: "piatta" });
    schermo.imposta({ pieghevole: true, piega: "mezza" });
    expect(await schermo.informazioni()).toEqual({ pieghevole: true, piega: "mezza" });
  });
});
