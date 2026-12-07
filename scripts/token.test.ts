import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { leggiTokenCss, leggiTokenMockup } from "./token-mockup.ts";

const MOCKUP = join(import.meta.dirname, "..", "..", "prospetto", "mockup", "project");
const TOKEN_CSS = join(import.meta.dirname, "..", "src", "stile", "token.css");

describe("colori dal mockup", () => {
  it("legge i colori di una tavola del mockup", () => {
    const { chiaro, scuro } = leggiTokenMockup(join(MOCKUP, "Main.dc.html"));
    expect(chiaro["--bg"]).toBe("#f3f4f6");
    expect(chiaro["--separaGrafico"]).toBe("#d9dee5");
    expect(scuro["--bg"]).toBe("#0d1117");
    expect(scuro["--separaGrafico"]).toBe("#8a94a3");
  });

  it("i colori di token.css sono quelli del mockup, in ogni tavola e in entrambi i temi", () => {
    const css = leggiTokenCss(readFileSync(TOKEN_CSS, "utf-8"));
    for (const tavola of readdirSync(MOCKUP).filter((f) => f.endsWith(".dc.html"))) {
      const mockup = leggiTokenMockup(join(MOCKUP, tavola));
      for (const tema of ["chiaro", "scuro"] as const) {
        for (const [nome, valore] of Object.entries(mockup[tema])) {
          expect(css[tema][nome], `${tavola} ${tema} ${nome}`).toBe(valore);
        }
      }
    }
  });
});
