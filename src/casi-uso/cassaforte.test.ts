import { describe, expect, it } from "vitest";
import { cifraturaWeb } from "../adattatori/cifratura-web";
import type { Deposito } from "../porte/deposito";
import type { FallitaImpronta, Impronta } from "../porte/impronta";
import type { Orologio } from "../porte/orologio";
import { creaCassaforte } from "./cassaforte";

const PICCOLI = { time_cost: 1, memory_cost: 64, parallelism: 1 };
const GIUSTA = "Segreta#2026!";

function finti() {
  const deposito = { testo: null as string | null, scritture: 0 };
  const dep: Deposito = { leggi: async () => deposito.testo, scrivi: async (t) => { deposito.testo = t; deposito.scritture++; } };
  const orologio = { ora: 1_800_000_000_000, mono: 5_000 };
  const oro: Orologio = { ora: () => orologio.ora, monotono: async () => orologio.mono };
  const impronta = { chiusa: null as Uint8Array | null, risposta: null as FallitaImpronta | null, avvioRicordato: 0 };
  const imp: Impronta = {
    disponibile: async () => true,
    attiva: async (k) => impronta.risposta ?? ((impronta.chiusa = new Uint8Array(k)), { ok: true }),
    apri: async () => impronta.risposta ?? (impronta.chiusa ? { ok: true, chiave: impronta.chiusa } : { ok: false, motivo: "non-attiva", errore: "Impronta non attiva." }),
    disattiva: async () => { impronta.chiusa = null; },
    ricordaAvvio: async () => { impronta.avvioRicordato++; },
  };
  const nuova = () => creaCassaforte({ deposito: dep, cifratura: cifraturaWeb, impronta: imp, orologio: oro, parametri: PICCOLI });
  return { deposito, orologio, impronta, nuova };
}
const avanti = (o: { ora: number; mono: number }, ms: number) => { o.ora += ms; o.mono += ms; };

describe("cassaforte del telefono", () => {
  it("la prima volta è «nuova»; creata la password è aperta, poi si chiude e si riapre con la password", async () => {
    const f = finti();
    const c = f.nuova();
    expect(await c.stato()).toBe("nuova");
    expect(await c.crea(GIUSTA, GIUSTA)).toEqual({ ok: true });
    expect(await c.stato()).toBe("aperta");
    const chiave = new Uint8Array(c.chiaveDati()!); // copia: blocca() azzera la chiave in memoria
    expect(chiave).toHaveLength(32);
    c.blocca();
    expect(c.chiaveDati()).toBeNull();
    // un'altra apertura dell'app legge il deposito
    const dopo = f.nuova();
    expect(await dopo.stato()).toBe("chiusa");
    expect(await dopo.sblocca(GIUSTA)).toEqual({ ok: true });
    expect(dopo.chiaveDati()).toEqual(chiave);
    expect(f.impronta.avvioRicordato).toBe(2); // dopo crea e dopo la password
  });

  it("la password nuova segue le regole del PC; il deposito non contiene la password né la chiave", async () => {
    const f = finti();
    const c = f.nuova();
    expect(await c.crea("corta#1", "corta#1")).toEqual({ ok: false, errore: "La password deve avere almeno 12 caratteri." });
    expect(await c.crea(GIUSTA, GIUSTA + "x")).toEqual({ ok: false, errore: "Le due password nuove non sono uguali." });
    await c.crea(GIUSTA, GIUSTA);
    expect(f.deposito.testo).not.toContain(GIUSTA);
    const k = btoa(String.fromCharCode(...c.chiaveDati()!));
    expect(f.deposito.testo).not.toContain(k);
  });

  it("password sbagliata; dopo 5 errori si aspetta (1 s, poi 2 s…), e la password giusta aspetta anche lei", async () => {
    const f = finti();
    await f.nuova().crea(GIUSTA, GIUSTA);
    const c = f.nuova();
    for (let i = 0; i < 4; i++) expect(await c.sblocca("Sbagliata#2026")).toEqual({ ok: false, errore: "Password sbagliata." });
    expect(await c.sblocca("Sbagliata#2026")).toEqual({ ok: false, errore: "Password sbagliata." });
    expect(await c.sblocca(GIUSTA)).toEqual({ ok: false, errore: "Troppi tentativi: riprova tra 1 secondi." });
    avanti(f.orologio, 1_000);
    expect(await c.sblocca(GIUSTA)).toEqual({ ok: true });
  });

  it("gli errori restano contati anche riaprendo l'app (sono nel deposito)", async () => {
    const f = finti();
    await f.nuova().crea(GIUSTA, GIUSTA);
    for (let i = 0; i < 5; i++) await f.nuova().sblocca("Sbagliata#2026");
    expect((await f.nuova().sblocca(GIUSTA)).ok).toBe(false);
  });

  it("l'ora del telefono spostata avanti o indietro non accorcia l'attesa (vale l'orologio che non si sposta)", async () => {
    const f = finti();
    await f.nuova().crea(GIUSTA, GIUSTA);
    const c = f.nuova();
    for (let i = 0; i < 5; i++) await c.sblocca("Sbagliata#2026"); // 5 errori: 1 secondo d'attesa
    f.orologio.ora += 3_600_000; // ora avanti di un'ora
    expect((await c.sblocca(GIUSTA)).ok).toBe(false);
    f.orologio.ora -= 7_200_000; // poi indietro di due
    expect((await c.sblocca(GIUSTA)).ok).toBe(false);
    f.orologio.mono += 1_000;
    expect(await c.sblocca(GIUSTA)).toEqual({ ok: true });
  });

  it("l'impronta si attiva solo ad app aperta, poi sblocca; senza impronta attiva serve la password", async () => {
    const f = finti();
    const c = f.nuova();
    await c.crea(GIUSTA, GIUSTA);
    expect(await c.improntaAttiva()).toBe(false);
    expect(await c.attivaImpronta()).toEqual({ ok: true });
    expect(await c.improntaAttiva()).toBe(true);
    c.blocca();
    expect(await c.attivaImpronta()).toEqual({ ok: false, errore: "Prima sblocca con la password." });
    expect(await c.sbloccaConImpronta()).toEqual({ ok: true });
    expect(c.chiaveDati()).toEqual(f.impronta.chiusa);
    await c.disattivaImpronta();
    c.blocca();
    expect(await c.sbloccaConImpronta()).toEqual({ ok: false, errore: "L'impronta non è attiva: usa la password." });
  });

  it("dopo un riavvio, impronta annullata o impronta nuova in Android: serve la password; se invalidata si spegne", async () => {
    const f = finti();
    const c = f.nuova();
    await c.crea(GIUSTA, GIUSTA);
    await c.attivaImpronta();
    c.blocca();
    f.impronta.risposta = { ok: false, motivo: "riavvio", errore: "Dopo un riavvio serve la password." };
    expect(await c.sbloccaConImpronta()).toEqual({ ok: false, errore: "Dopo un riavvio serve la password." });
    expect(await c.improntaAttiva()).toBe(true);
    f.impronta.risposta = { ok: false, motivo: "invalidata", errore: "È cambiata un'impronta del telefono." };
    expect(await c.sbloccaConImpronta()).toEqual({ ok: false, errore: "È cambiata un'impronta del telefono: usa la password e riattiva l'impronta in Altro." });
    expect(await c.improntaAttiva()).toBe(false);
  });

  it("cambiare la password lascia valida l'impronta e la chiave dei dati; scrive una volta sola", async () => {
    const f = finti();
    const c = f.nuova();
    await c.crea(GIUSTA, GIUSTA);
    await c.attivaImpronta();
    const chiave = new Uint8Array(c.chiaveDati()!); // copia: blocca() azzera la chiave in memoria
    const prima = f.deposito.scritture;
    expect(await c.cambiaPassword("Sbagliata#2026", "Nuova#password1")).toEqual({ ok: false, errore: "La password attuale non è giusta." });
    expect(await c.cambiaPassword(GIUSTA, "Nuova#password1")).toEqual({ ok: true });
    expect(f.deposito.scritture - prima).toBe(2); // l'errore (contato) e il cambio
    c.blocca();
    expect(await c.sblocca(GIUSTA)).toEqual({ ok: false, errore: "Password sbagliata." });
    expect(await c.sblocca("Nuova#password1")).toEqual({ ok: true });
    expect(c.chiaveDati()).toEqual(chiave);
    c.blocca();
    expect(await c.sbloccaConImpronta()).toEqual({ ok: true });
  });

  it("una cassaforte rovinata nel deposito dà un errore chiaro, senza eccezioni", async () => {
    const f = finti();
    f.deposito.testo = "{non è json";
    const c = f.nuova();
    expect(await c.stato()).toBe("chiusa");
    expect(await c.sblocca(GIUSTA)).toEqual({ ok: false, errore: "La cassaforte del telefono è rovinata: va riabbinato il PC." });
  });

  it("non si crea due volte", async () => {
    const f = finti();
    await f.nuova().crea(GIUSTA, GIUSTA);
    expect(await f.nuova().crea("Altra#password1", "Altra#password1")).toEqual({ ok: false, errore: "La password esiste già." });
  });

  it("un errore inatteso (memoria per Argon2id, deposito che non salva) dà un messaggio chiaro, non un'eccezione", async () => {
    const f = finti();
    await f.nuova().crea(GIUSTA, GIUSTA);
    const rotta = creaCassaforte({
      deposito: { leggi: async () => f.deposito.testo, scrivi: async () => { throw new Error("memoria piena"); } },
      cifratura: { ...cifraturaWeb, apriConSegreto: async () => { throw new RangeError("WebAssembly.Memory: out of memory"); } },
      impronta: { disponibile: async () => true, attiva: async () => ({ ok: true }), apri: async () => ({ ok: false, motivo: "non-attiva", errore: "" }), disattiva: async () => {}, ricordaAvvio: async () => {} },
      orologio: { ora: () => 0, monotono: async () => 0 },
      parametri: PICCOLI,
    });
    const atteso = { ok: false, errore: "Il telefono non è riuscito a usare la cassaforte: chiudi e riapri l'app." };
    expect(await rotta.sblocca(GIUSTA)).toEqual(atteso);
    expect(await rotta.cambiaPassword(GIUSTA, "Nuova#password1")).toEqual(atteso);
    const nuova = creaCassaforte({ deposito: { leggi: async () => null, scrivi: async () => { throw new Error("memoria piena"); } }, cifratura: cifraturaWeb, impronta: { disponibile: async () => true, attiva: async () => ({ ok: true }), apri: async () => ({ ok: false, motivo: "non-attiva", errore: "" }), disattiva: async () => {}, ricordaAvvio: async () => {} }, orologio: { ora: () => 0, monotono: async () => 0 }, parametri: PICCOLI });
    expect(await nuova.crea(GIUSTA, GIUSTA)).toEqual(atteso);
    expect(nuova.chiaveDati()).toBeNull();
  });

  it("con il codice di abbinamento la chiave dei dati è quella del PC (fase A8)", async () => {
    const f = finti();
    const delPc = new Uint8Array(32).fill(42);
    expect(await f.nuova().crea(GIUSTA, GIUSTA, delPc)).toEqual({ ok: true });
    const c = f.nuova();
    await c.sblocca(GIUSTA);
    expect(c.chiaveDati()).toEqual(delPc);
  });

  it("riabbinare cambia la chiave (serve la password giusta) e spegne l'impronta, che teneva quella vecchia", async () => {
    const f = finti();
    const c = f.nuova();
    await c.crea(GIUSTA, GIUSTA, new Uint8Array(32).fill(1));
    await c.attivaImpronta();
    const nuova = new Uint8Array(32).fill(2);
    expect(await c.riabbina("Sbagliata#2026", nuova)).toEqual({ ok: false, errore: "La password attuale non è giusta." });
    expect(await c.riabbina(GIUSTA, nuova)).toEqual({ ok: true });
    expect(c.chiaveDati()).toEqual(nuova);
    expect(await c.improntaAttiva()).toBe(false);
    expect(f.impronta.chiusa).toBeNull();
    c.blocca();
    await c.sblocca(GIUSTA);
    expect(c.chiaveDati()).toEqual(nuova);
  });
});
