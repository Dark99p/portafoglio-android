import { describe, expect, it } from "vitest";
import bustaPc from "../../scripts/busta-pc.json";
import { ChiaveSbagliata, type Busta } from "../porte/cifratura";
import { cifraturaWeb } from "./cifratura-web";

const PICCOLI = { time_cost: 1, memory_cost: 64, parallelism: 1 };
const chiave = new Uint8Array(32).map((_, i) => 255 - i);
const esadecimale = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");

describe("cifratura (Argon2id + AES-GCM, buste come il PC)", () => {
  it("una busta chiusa con la password si riapre con la stessa password", async () => {
    const busta = await cifraturaWeb.chiudiConSegreto("Segreta#2026!", chiave, "password", PICCOLI);
    expect(busta.argon2).toEqual(PICCOLI);
    expect(await cifraturaWeb.apriConSegreto("Segreta#2026!", busta, "password")).toEqual(chiave);
  });

  it("password sbagliata, cifrato cambiato o tipo diverso: «chiave sbagliata»", async () => {
    const busta = await cifraturaWeb.chiudiConSegreto("Segreta#2026!", chiave, "password", PICCOLI);
    await expect(cifraturaWeb.apriConSegreto("Segreta#2026?", busta, "password")).rejects.toBeInstanceOf(ChiaveSbagliata);
    const cambiato: Busta = { ...busta, cifrato: (busta.cifrato[0] === "A" ? "B" : "A") + busta.cifrato.slice(1) };
    await expect(cifraturaWeb.apriConSegreto("Segreta#2026!", cambiato, "password")).rejects.toBeInstanceOf(ChiaveSbagliata);
    await expect(cifraturaWeb.apriConSegreto("Segreta#2026!", busta, "recupero")).rejects.toBeInstanceOf(ChiaveSbagliata);
  });

  it("ogni busta ha sale e nonce nuovi", async () => {
    const a = await cifraturaWeb.chiudiConSegreto("Segreta#2026!", chiave, "password", PICCOLI);
    const b = await cifraturaWeb.chiudiConSegreto("Segreta#2026!", chiave, "password", PICCOLI);
    expect(a.sale).not.toBe(b.sale);
    expect(a.nonce).not.toBe(b.nonce);
  });

  it("apre una busta creata dal cassaforte.py vero del PC (stesso formato)", async () => {
    const aperta = await cifraturaWeb.apriConSegreto(bustaPc.password, bustaPc.busta, "password");
    expect(esadecimale(aperta)).toBe(bustaPc.chiave);
  });

  it("una busta rovinata (base64 o parametri non validi) dà «chiave sbagliata», non un'eccezione qualsiasi", async () => {
    const busta = await cifraturaWeb.chiudiConSegreto("Segreta#2026!", chiave, "password", PICCOLI);
    await expect(cifraturaWeb.apriConSegreto("Segreta#2026!", { ...busta, nonce: "%%%" }, "password")).rejects.toBeInstanceOf(ChiaveSbagliata);
    await expect(cifraturaWeb.apriConSegreto("Segreta#2026!", { ...busta, argon2: { time_cost: 0, memory_cost: 1, parallelism: 0 } }, "password")).rejects.toBeInstanceOf(ChiaveSbagliata);
  });

  it("i byte casuali hanno la lunghezza chiesta e cambiano", () => {
    const a = cifraturaWeb.casuali(32);
    expect(a).toHaveLength(32);
    expect(esadecimale(a)).not.toBe(esadecimale(cifraturaWeb.casuali(32)));
  });
});

describe("file della cartella condivisa (chiave di sincronizzazione)", () => {
  const chiave = new Uint8Array(32).fill(7);
  it("un testo chiuso si riapre solo con la stessa chiave e lo stesso tipo", async () => {
    const file = await cifraturaWeb.chiudiTesto(chiave, '{"ciao":"è"}', "dal-telefono");
    expect(file.versione).toBe(1);
    expect(await cifraturaWeb.apriTesto(chiave, file, "dal-telefono")).toBe('{"ciao":"è"}');
    await expect(cifraturaWeb.apriTesto(new Uint8Array(32), file, "dal-telefono")).rejects.toBeInstanceOf(ChiaveSbagliata);
    await expect(cifraturaWeb.apriTesto(chiave, file, "dal-pc")).rejects.toBeInstanceOf(ChiaveSbagliata);
    await expect(cifraturaWeb.apriTesto(chiave, { versione: 2 }, "dal-telefono")).rejects.toBeInstanceOf(ChiaveSbagliata);
    await expect(cifraturaWeb.apriTesto(chiave, null, "dal-telefono")).rejects.toBeInstanceOf(ChiaveSbagliata);
  });

  it("regge un file di qualche MB (la copia del PC con anni di movimenti)", async () => {
    const grande = "x".repeat(5_000_000);
    const file = await cifraturaWeb.chiudiTesto(chiave, grande, "dal-pc");
    expect(await cifraturaWeb.apriTesto(chiave, file, "dal-pc")).toHaveLength(5_000_000);
  });
});
