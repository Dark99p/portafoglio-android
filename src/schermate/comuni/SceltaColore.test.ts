import { describe, expect, it } from "vitest";
import { coloreLibero } from "./SceltaColore";

describe("colore proposto per una categoria nuova", () => {
  it("è il Lampone del mockup se è libero", () => {
    expect(coloreLibero(["#2a78d6", "#eb6834"])).toBe("#be185d");
  });

  it("se il Lampone è già usato è il primo libero della tavolozza", () => {
    expect(coloreLibero(["#BE185D", "#2a78d6"])).toBe("#eb6834");
  });

  it("se la tavolozza è tutta usata resta il Lampone (l'errore lo spiega)", () => {
    const tutti = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#0891b2", "#be185d", "#65a30d", "#b45309", "#7c3aed", "#475569"];
    expect(coloreLibero(tutti)).toBe("#be185d");
  });
});
