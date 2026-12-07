import { describe, expect, it } from "vitest";
import { stile } from "./stile";

describe("stile: il CSS del mockup diventa lo stile di React", () => {
  it("converte i nomi e tiene le variabili CSS", () => {
    expect(stile("display: flex; min-height: 44px; --x: 1")).toEqual({ display: "flex", minHeight: "44px", "--x": "1" });
  });

  it("tiene i valori con due punti, virgole e parentesi", () => {
    expect(stile("background: url(a:b); box-shadow: 0 1px 2px rgba(15,23,42,.12); grid-template-columns: repeat(5, minmax(0, 1fr))")).toEqual({
      background: "url(a:b)",
      boxShadow: "0 1px 2px rgba(15,23,42,.12)",
      gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
    });
  });

  it("ignora spazi e punti e virgola in più, e restituisce lo stesso oggetto per lo stesso testo", () => {
    expect(stile("  ;color: red;;  ")).toEqual({ color: "red" });
    expect(stile("color: red")).toBe(stile("color: red"));
  });

  it("i prefissi -webkit- diventano WebkitQualcosa", () => {
    expect(stile("-webkit-user-drag: none")).toEqual({ WebkitUserDrag: "none" });
  });
});
