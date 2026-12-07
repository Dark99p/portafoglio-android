import { describe, expect, it } from "vitest";
import { creaCartellaInMemoria } from "../adattatori/cartella-memoria";
import { cifraturaWeb } from "../adattatori/cifratura-web";
import { istantaneaDiProva } from "../adattatori/dati-prova";
import type { Modifica } from "../dominio/modifica";
import { aggiungiRegola } from "./modifiche";
import { creaSincronizzazione, FILE_PC, fileTelefono } from "./sincronizzazione";

const FILE_TELEFONO = fileTelefono("prova");

const K = new Uint8Array(32).fill(3);
const ctx = { nuovoId: () => "m1", ora: () => "2026-10-27T11:00" };

const copia = (numero = 100, altro: object = {}) => ({ ...istantaneaDiProva(), numero, ...altro });
function ricordo(iniziale = 0) {
  const stato = { numero: iniziale };
  return { leggi: async () => stato.numero, scrivi: async (n: number) => void (stato.numero = n), stato };
}
const sincronizzazione = (cartella: ReturnType<typeof creaCartellaInMemoria>, r = ricordo()) => creaSincronizzazione({ cartella, cifratura: cifraturaWeb, ricordo: r, dispositivo: "prova" });

async function cartellaConCopia(chiave = K, contenuto: unknown = copia()) {
  return creaCartellaInMemoria({ [FILE_PC]: JSON.stringify(await cifraturaWeb.chiudiTesto(chiave, JSON.stringify(contenuto), "dal-pc")) });
}

describe("sincronizzazione con il PC (cartella condivisa)", () => {
  it("senza copia del PC: «aspetto la prima copia»", async () => {
    const esito = await sincronizzazione(creaCartellaInMemoria()).carica(K);
    expect(esito).toEqual({ ok: false, motivo: "vuota", errore: "Aspetto la prima copia dal PC: aprilo e sbloccalo." });
  });

  it("la copia del PC si apre con la chiave e arriva nel formato dell'app", async () => {
    const esito = await sincronizzazione(await cartellaConCopia()).carica(K);
    expect(esito.ok && esito.istantanea.dati.movimenti.length).toBe(istantaneaDiProva().dati.movimenti.length);
    expect(esito.ok && esito.inAttesa).toEqual([]);
  });

  it("una copia chiusa con un'altra chiave (PC riabbinato o scollegato) lo dice chiaramente", async () => {
    const esito = await sincronizzazione(await cartellaConCopia(new Uint8Array(32).fill(9))).carica(K);
    expect(esito).toMatchObject({ ok: false, motivo: "chiave" });
    expect(!esito.ok && esito.errore).toContain("riabbina");
  });

  it("una copia rovinata, a metà o con una forma sbagliata non rompe l'app", async () => {
    const meta = creaCartellaInMemoria({ [FILE_PC]: '{"versione": 1, "nonce": "AAA' });
    expect(await sincronizzazione(meta).carica(K)).toMatchObject({ ok: false, motivo: "rovinata" });
    const forma = await cartellaConCopia(K, { dati: { conti: "no" } });
    expect(await sincronizzazione(forma).carica(K)).toMatchObject({ ok: false, motivo: "rovinata" });
    const movimento = copia(100, { dati: { ...istantaneaDiProva().dati, movimenti: [{ impronta: 1 }] } });
    expect(await sincronizzazione(await cartellaConCopia(K, movimento)).carica(K)).toMatchObject({ ok: false, motivo: "rovinata" });
  });

  it("le modifiche inviate e non ancora applicate dal PC si rimettono sulla copia; quelle applicate escono", async () => {
    const cartella = await cartellaConCopia();
    const sincro = sincronizzazione(cartella);
    const { modifica } = aggiungiRegola(istantaneaDiProva().dati, "farmacia", "Altro", ctx);
    await sincro.invia(K, [modifica]);
    const inviato = JSON.parse(await cifraturaWeb.apriTesto(K, JSON.parse(cartella.file.get(FILE_TELEFONO)!), "dal-telefono")) as { modifiche: Modifica[] };
    expect(inviato.modifiche).toEqual([modifica]);
    const prima = await sincro.carica(K);
    expect(prima.ok && prima.inAttesa.map((m) => m.id)).toEqual(["m1"]);
    expect(prima.ok && prima.istantanea.dati.regole.some((r) => r.testo === "farmacia")).toBe(true);
    // il PC l'ha applicata: la copia nuova lo dice
    cartella.file.set(FILE_PC, JSON.stringify(await cifraturaWeb.chiudiTesto(K, JSON.stringify(copia(101, { applicate: ["m1"] })), "dal-pc")));
    const dopo = await sincro.carica(K);
    expect(dopo.ok && dopo.inAttesa).toEqual([]);
  });

  it("senza chiave non legge e non scrive niente", async () => {
    const cartella = await cartellaConCopia();
    const sincro = sincronizzazione(cartella);
    expect(await sincro.carica(null)).toMatchObject({ ok: false, motivo: "chiave" });
    await sincro.invia(null, []);
    expect(cartella.file.has(FILE_TELEFONO)).toBe(false);
  });

  it("una copia più vecchia di una già vista (rimessa nella cartella) viene rifiutata; la stessa si rilegge", async () => {
    const r = ricordo();
    const cartella = await cartellaConCopia(K, copia(200));
    expect((await sincronizzazione(cartella, r).carica(K)).ok).toBe(true);
    expect(r.stato.numero).toBe(200);
    expect((await sincronizzazione(cartella, r).carica(K)).ok).toBe(true);
    const vecchia = await cartellaConCopia(K, copia(150));
    expect(await sincronizzazione(vecchia, r).carica(K)).toEqual({ ok: false, motivo: "vecchia", errore: "Nella cartella c'è una copia del PC più vecchia di quella già vista: la ignoro. Se continua, riabbina il telefono." });
    expect(r.stato.numero).toBe(200);
  });

  it("una copia senza numero non viene accettata", async () => {
    const senza = await cartellaConCopia(K, istantaneaDiProva());
    expect(await sincronizzazione(senza).carica(K)).toMatchObject({ ok: false, motivo: "rovinata" });
  });

  it("un file delle modifiche del telefono che non si apre viene segnalato, non preso per vuoto", async () => {
    const cartella = await cartellaConCopia();
    cartella.file.set(FILE_TELEFONO, JSON.stringify(await cifraturaWeb.chiudiTesto(new Uint8Array(32).fill(8), '{"modifiche":[]}', "dal-telefono")));
    const esito = await sincronizzazione(cartella).carica(K);
    expect(esito.ok && esito.modificheIllegibili).toBe(true);
    cartella.file.delete(FILE_TELEFONO);
    const senza = await sincronizzazione(cartella).carica(K);
    expect(senza.ok && senza.modificheIllegibili).toBe(false);
  });

  it("ogni dispositivo scrive il suo file (telefono e tablet non si pestano i piedi in Syncthing)", async () => {
    const cartella = await cartellaConCopia();
    await creaSincronizzazione({ cartella, cifratura: cifraturaWeb, ricordo: ricordo(), dispositivo: "pad7" }).invia(K, []);
    expect([...cartella.file.keys()]).toContain("dal-telefono-pad7.portafoglio");
    expect(() => creaSincronizzazione({ cartella, cifratura: cifraturaWeb, ricordo: ricordo(), dispositivo: "../x" })).toThrow("Nome di dispositivo non valido.");
  });

  it("se non riesce a LEGGERE il proprio file delle modifiche si ferma (non lo prende per rovinato e non lo sovrascrive)", async () => {
    const base = await cartellaConCopia();
    const cartella = { ...base, leggi: async (nome: string) => (nome === FILE_TELEFONO ? Promise.reject(new Error("permesso")) : base.leggi(nome)) };
    const esito = await creaSincronizzazione({ cartella, cifratura: cifraturaWeb, ricordo: ricordo(), dispositivo: "prova" }).carica(K);
    expect(esito).toMatchObject({ ok: false, motivo: "cartella" });
  });
});
