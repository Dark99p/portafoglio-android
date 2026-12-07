import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { controllaDipendenze } from "./dipendenze.ts";

function cartellaDiProva(file: Record<string, string>): string {
  const radice = mkdtempSync(join(tmpdir(), "dipendenze-"));
  for (const [nome, testo] of Object.entries(file)) {
    mkdirSync(join(radice, nome, ".."), { recursive: true });
    writeFileSync(join(radice, nome), testo);
  }
  return radice;
}

describe("controllaDipendenze", () => {
  it("nessuna violazione nel codice vero", () => {
    expect(controllaDipendenze(join(import.meta.dirname, "..", "src"))).toEqual([]);
  });

  it("trova la violazione di un esempio", () => {
    const radice = cartellaDiProva({ "dominio/brutto.ts": 'import { useState } from "react";\n' });
    expect(controllaDipendenze(radice)).toEqual(["dominio/brutto.ts importa react"]);
  });

  it("i casi d'uso non usano gli adattatori", () => {
    const radice = cartellaDiProva({
      "casi-uso/sblocca.ts": 'import { cassaforte } from "../adattatori/cassaforte";\nimport type { Soldi } from "../dominio/soldi";\n',
      "adattatori/cassaforte.ts": "export const cassaforte = 1;\n",
      "dominio/soldi.ts": "export type Soldi = number;\n",
    });
    expect(controllaDipendenze(radice)).toEqual(["casi-uso/sblocca.ts importa adattatori/cassaforte"]);
  });

  it("react e capacitor stanno solo nei dettagli", () => {
    const radice = cartellaDiProva({
      "porte/cartella.ts": 'import { Capacitor } from "@capacitor/core";\n',
      "schermate/Panoramica.tsx": 'import { useState } from "react";\nimport { Capacitor } from "@capacitor/core";\n',
    });
    expect(controllaDipendenze(radice)).toEqual(["porte/cartella.ts importa @capacitor/core"]);
  });
});
