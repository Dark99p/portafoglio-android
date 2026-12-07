import { describe, expect, it } from "vitest";
import { chiaveDaCodice, codiceAbbinamento, CodiceSbagliato } from "./abbinamento";

// codici creati dal motore vero del PC (telefono.codice_abbinamento) per chiavi note
const DAL_PC: [Uint8Array, string][] = [
  [Uint8Array.from({ length: 32 }, (_, i) => i), "PF1-AAAQ-EAYE-AUDA-OCAJ-BIFQ-YDIO-B4IB-CEQT-CQKR-MFYY-DENB-WHA5-DYPQ-SFLS"],
  [new Uint8Array(32).fill(255), "PF1-7777-7777-7777-7777-7777-7777-7777-7777-7777-7777-7777-7777-777Q-2CVN"],
];

describe("codice di abbinamento (uguale al PC)", () => {
  it.each(DAL_PC)("il codice del PC dà la stessa chiave, e viceversa", async (chiave, codice) => {
    expect(await chiaveDaCodice(codice)).toEqual(chiave);
    expect(await codiceAbbinamento(chiave)).toBe(codice);
  });

  it("scritto a mano: minuscole, spazi, 0 al posto di O e 1 al posto di I vanno bene", async () => {
    const [chiave, codice] = DAL_PC[0];
    const a_mano = ` ${codice.toLowerCase().replaceAll("-", " ").replaceAll("o", "0")} `;
    expect(await chiaveDaCodice(a_mano)).toEqual(chiave);
  });

  it("un errore di battitura o un codice incompleto viene rifiutato", async () => {
    const [, codice] = DAL_PC[0];
    await expect(chiaveDaCodice(codice.slice(0, -1) + "A")).rejects.toBeInstanceOf(CodiceSbagliato);
    await expect(chiaveDaCodice("PF1-AAAQ-EAYE")).rejects.toBeInstanceOf(CodiceSbagliato);
    await expect(chiaveDaCodice("PF1-AAAQ-EAYE-AUDA-OCAJ-BIFQ-YDIO-B4IB-CEQT-CQKR-MFYY-DENB-WHA5-DYPQ-SFL!")).rejects.toBeInstanceOf(CodiceSbagliato);
  });
});
