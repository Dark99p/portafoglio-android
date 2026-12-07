// Le schermate con i dati veri del PC (fase A8): abbinamento alla prima apertura, dati solo dopo lo sblocco, attesa della
// prima copia, modifiche scritte per il PC, chiave cambiata (riabbina), dati fuori dalla memoria quando si richiude.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { codiceAbbinamento } from "../adattatori/abbinamento";
import { creaCartellaInMemoria } from "../adattatori/cartella-memoria";
import { cifraturaWeb } from "../adattatori/cifratura-web";
import { istantaneaDiProva } from "../adattatori/dati-prova";
import { creaCassaforte } from "../casi-uso/cassaforte";
import { creaSincronizzazione, FILE_PC, fileTelefono } from "../casi-uso/sincronizzazione";
import type { Modifica } from "../dominio/modifica";
import type { ArchivioPreferenze, BloccaDopo, Preferenze } from "../porte/preferenze";
import { Portafoglio } from "./Portafoglio";
import { StatoApp, useStatoApp } from "./StatoApp";

const K = new Uint8Array(32).fill(5);
const FILE_TELEFONO = fileTelefono("prova");
const PASSWORD = "Segreta#2026!";

function preferenze(bloccaDopo: BloccaDopo = "5 minuti"): ArchivioPreferenze {
  let p: Preferenze = { tema: "chiaro", impronta: false, nascondiNelleRecenti: true, bloccaDopo };
  return { leggi: () => p, scrivi: (n) => (p = n) };
}

function cassaforte() {
  let testo: string | null = null;
  return creaCassaforte({
    deposito: { leggi: async () => testo, scrivi: async (t) => void (testo = t) },
    cifratura: cifraturaWeb,
    orologio: { ora: () => Date.now(), monotono: async () => Date.now() },
    parametri: { time_cost: 1, memory_cost: 64, parallelism: 1 },
    impronta: { disponibile: async () => false, attiva: async () => ({ ok: true }), apri: async () => ({ ok: false, motivo: "non-attiva", errore: "" }), disattiva: async () => {}, ricordaAvvio: async () => {} },
  });
}

const copiaDelPc = async (chiave = K, numero = 100) => JSON.stringify(await cifraturaWeb.chiudiTesto(chiave, JSON.stringify({ ...istantaneaDiProva(), numero }), "dal-pc"));

function Dati() {
  const { dati, coda } = useStatoApp();
  return <span data-testid="sonda">{`${dati.movimenti.length} movimenti, ${coda.length} in coda`}</span>;
}

type Scelta = { scelta: boolean; nome?: string; esito?: { ok: boolean; nome?: string; errore?: string } };
function finta(stato: Scelta) {
  return {
    stato: async () => ({ scelta: stato.scelta, nome: stato.nome ?? null }),
    scegli: async () => {
      const esito = stato.esito ?? { ok: true, nome: "Portafoglio-telefono" };
      if (esito.ok) Object.assign(stato, { scelta: true, nome: esito.nome });
      return esito;
    },
  };
}

type Lettore = () => Promise<{ ok: boolean; testo?: string; errore?: string }>;
function apri(c: ReturnType<typeof cassaforte>, cartella: ReturnType<typeof creaCartellaInMemoria>, opzioni: { sbloccato?: boolean; bloccaDopo?: BloccaDopo; scelta?: ReturnType<typeof finta>; qr?: Lettore } = {}) {
  let visto = 0;
  const archivio = creaSincronizzazione({ cartella, cifratura: cifraturaWeb, dispositivo: "prova", ricordo: { leggi: async () => visto, scrivi: async (n) => void (visto = n) } });
  render(
    <StatoApp archivio={archivio} preferenze={preferenze(opzioni.bloccaDopo)} cassaforte={c} sceltaCartella={opzioni.scelta} lettoreQr={opzioni.qr}>
      <Portafoglio sbloccatoAllInizio={opzioni.sbloccato} finestra={{ larghezza: 390, altezza: 844 }} />
      <Dati />
    </StatoApp>,
  );
}

const sonda = () => screen.getByTestId("sonda").textContent;

describe("prima apertura: abbina con il PC, poi la password", () => {
  it("il codice sbagliato si ferma subito; con quello giusto si sceglie la password e arrivano i dati del PC", async () => {
    const cartella = creaCartellaInMemoria({ [FILE_PC]: await copiaDelPc() });
    const c = cassaforte();
    apri(c, cartella);
    const campo = await screen.findByLabelText("Codice di abbinamento");
    fireEvent.change(campo, { target: { value: "PF1-AAAA-BBBB" } });
    fireEvent.click(screen.getByRole("button", { name: "Continua" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Il codice non è completo.");
    fireEvent.change(campo, { target: { value: await codiceAbbinamento(K) } });
    fireEvent.click(screen.getByRole("button", { name: "Continua" }));
    fireEvent.change(await screen.findByLabelText("Nuova password (almeno 12 caratteri, lettere, numeri e simboli)"), { target: { value: PASSWORD } });
    fireEvent.change(screen.getByLabelText("Ripeti la nuova password"), { target: { value: PASSWORD } });
    fireEvent.click(screen.getByRole("button", { name: "Crea la password" }));
    expect(await screen.findByRole("navigation", { name: "Sezioni" })).toBeInTheDocument();
    expect(sonda()).toBe(`${istantaneaDiProva().dati.movimenti.length} movimenti, 0 in coda`);
    expect(c.chiaveDati()).toEqual(K);
  });
});

describe("dati dal PC dopo lo sblocco", () => {
  it("prima dello sblocco non ci sono dati in memoria", async () => {
    const c = cassaforte();
    await c.crea(PASSWORD, PASSWORD, K);
    c.blocca();
    apri(c, creaCartellaInMemoria({ [FILE_PC]: await copiaDelPc() }));
    expect(await screen.findByLabelText("Password")).toBeInTheDocument();
    expect(sonda()).toBe("0 movimenti, 0 in coda");
  });

  it("senza copia: «Aspetto la prima copia dal PC»; quando arriva, «Riprova» la apre", async () => {
    const c = cassaforte();
    await c.crea(PASSWORD, PASSWORD, K);
    const cartella = creaCartellaInMemoria();
    apri(c, cartella, { sbloccato: true });
    expect(await screen.findByText("Aspetto la prima copia dal PC: aprilo e sbloccalo.")).toBeInTheDocument();
    cartella.file.set(FILE_PC, await copiaDelPc());
    fireEvent.click(screen.getByRole("button", { name: "Riprova" }));
    expect(await screen.findByRole("navigation", { name: "Sezioni" })).toBeInTheDocument();
  });

  it("una modifica fatta sul telefono finisce subito nel file per il PC", async () => {
    const c = cassaforte();
    await c.crea(PASSWORD, PASSWORD, K);
    const cartella = creaCartellaInMemoria({ [FILE_PC]: await copiaDelPc() });
    apri(c, cartella, { sbloccato: true });
    fireEvent.click(await screen.findByRole("button", { name: /^Altro/ }));
    fireEvent.click(screen.getByRole("button", { name: "Chiedi al PC di aggiornare dalle banche" }));
    await waitFor(() => expect(cartella.file.has(FILE_TELEFONO)).toBe(true));
    const scritto = JSON.parse(await cifraturaWeb.apriTesto(K, JSON.parse(cartella.file.get(FILE_TELEFONO)!), "dal-telefono")) as { modifiche: Modifica[] };
    expect(scritto.modifiche.map((m) => m.tipo)).toEqual(["aggiornamento"]);
    expect(sonda()).toMatch(/1 in coda$/);
  });

  it("se il PC ha cambiato chiave si riabbina con il codice nuovo e la password", async () => {
    const c = cassaforte();
    await c.crea(PASSWORD, PASSWORD, K);
    const nuova = new Uint8Array(32).fill(6);
    const cartella = creaCartellaInMemoria({ [FILE_PC]: await copiaDelPc(nuova) });
    apri(c, cartella, { sbloccato: true });
    expect(await screen.findByText(/riabbina il telefono/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Codice di abbinamento"), { target: { value: await codiceAbbinamento(nuova) } });
    fireEvent.change(screen.getByLabelText("Password del telefono"), { target: { value: PASSWORD } });
    fireEvent.click(screen.getByRole("button", { name: "Riabbina" }));
    expect(await screen.findByRole("navigation", { name: "Sezioni" })).toBeInTheDocument();
    expect(c.chiaveDati()).toEqual(nuova);
  });

  it("quando l'app si richiude i dati escono dalla memoria", async () => {
    const c = cassaforte();
    await c.crea(PASSWORD, PASSWORD, K);
    apri(c, creaCartellaInMemoria({ [FILE_PC]: await copiaDelPc() }), { sbloccato: true, bloccaDopo: "Subito" });
    await screen.findByRole("navigation", { name: "Sezioni" });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    await waitFor(() => expect(sonda()).toBe("0 movimenti, 0 in coda"));
    expect(c.chiaveDati()).toBeNull();
  });

  it("se la cartella non risponde (permesso tolto, file non leggibile) lo dice, con «Riprova», invece di restare in attesa", async () => {
    const c = cassaforte();
    await c.crea(PASSWORD, PASSWORD, K);
    const rotta = { ...creaCartellaInMemoria(), leggi: async () => { throw new Error("permesso negato"); } };
    apri(c, rotta as unknown as ReturnType<typeof creaCartellaInMemoria>, { sbloccato: true });
    expect(await screen.findByText("Non riesco a leggere la cartella condivisa con il PC: scegli di nuovo la cartella in Altro o riprova.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Riprova" })).toBeInTheDocument();
  });
});

describe("cartella di Syncthing (fase A9)", () => {
  it("alla prima apertura, dopo il codice si sceglie la cartella; se si annulla si resta lì con la spiegazione", async () => {
    const stato: Scelta = { scelta: false, esito: { ok: false, errore: "Nessuna cartella scelta." } };
    apri(cassaforte(), creaCartellaInMemoria({ [FILE_PC]: await copiaDelPc() }), { scelta: finta(stato) });
    fireEvent.change(await screen.findByLabelText("Codice di abbinamento"), { target: { value: await codiceAbbinamento(K) } });
    fireEvent.click(screen.getByRole("button", { name: "Continua" }));
    expect(await screen.findByRole("heading", { level: 2, name: "Scegli la cartella di Syncthing" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Scegli la cartella" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nessuna cartella scelta.");
    stato.esito = { ok: true, nome: "Portafoglio-telefono" };
    fireEvent.click(screen.getByRole("button", { name: "Scegli la cartella" }));
    expect(await screen.findByRole("heading", { level: 2, name: "Scegli la password del telefono" })).toBeInTheDocument();
  });

  it("se la cartella era già scelta non la richiede", async () => {
    apri(cassaforte(), creaCartellaInMemoria({ [FILE_PC]: await copiaDelPc() }), { scelta: finta({ scelta: true, nome: "Portafoglio-telefono" }) });
    fireEvent.change(await screen.findByLabelText("Codice di abbinamento"), { target: { value: await codiceAbbinamento(K) } });
    fireEvent.click(screen.getByRole("button", { name: "Continua" }));
    expect(await screen.findByRole("heading", { level: 2, name: "Scegli la password del telefono" })).toBeInTheDocument();
  });

  it("con la cartella che non risponde si può sceglierla di nuovo dalla schermata d'attesa", async () => {
    const c = cassaforte();
    await c.crea(PASSWORD, PASSWORD, K);
    const buona = creaCartellaInMemoria({ [FILE_PC]: await copiaDelPc() });
    let rotta = true;
    const cartella = { ...buona, leggi: async (n: string) => (rotta ? Promise.reject(new Error("permesso")) : buona.leggi(n)) };
    const stato: Scelta = { scelta: true, nome: "Vecchia" };
    const scelta = finta(stato);
    const scegli = scelta.scegli;
    scelta.scegli = async () => { rotta = false; return scegli(); };
    apri(c, cartella as unknown as ReturnType<typeof creaCartellaInMemoria>, { sbloccato: true, scelta });
    fireEvent.click(await screen.findByRole("button", { name: "Scegli di nuovo la cartella" }));
    expect(await screen.findByRole("navigation", { name: "Sezioni" })).toBeInTheDocument();
  });
});

describe("QR con la fotocamera (fase A9)", () => {
  it("inquadrando il QR del PC si passa subito alla password; se si annulla resta il codice da scrivere", async () => {
    let risposta: Awaited<ReturnType<Lettore>> = { ok: false, errore: "Lettura del QR annullata." };
    apri(cassaforte(), creaCartellaInMemoria({ [FILE_PC]: await copiaDelPc() }), { qr: async () => risposta });
    fireEvent.click(await screen.findByRole("button", { name: "Inquadra il QR" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Lettura del QR annullata.");
    risposta = { ok: true, testo: await codiceAbbinamento(K) };
    fireEvent.click(screen.getByRole("button", { name: "Inquadra il QR" }));
    expect(await screen.findByRole("heading", { level: 2, name: "Scegli la password del telefono" })).toBeInTheDocument();
  });

  it("senza fotocamera (banco di prova) il pulsante non c'è", async () => {
    apri(cassaforte(), creaCartellaInMemoria());
    await screen.findByLabelText("Codice di abbinamento");
    expect(screen.queryByRole("button", { name: "Inquadra il QR" })).toBeNull();
  });
});
