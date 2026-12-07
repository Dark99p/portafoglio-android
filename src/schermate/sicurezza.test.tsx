// Le schermate con la cassaforte vera (fase A7): prima apertura, impronta e «Nascondi» in Altro, blocco.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { codiceAbbinamento } from "../adattatori/abbinamento";
import { cifraturaWeb } from "../adattatori/cifratura-web";
import { istantaneaDiProva } from "../adattatori/dati-prova";
import { creaSchermoFinto } from "../adattatori/schermo-finto";
import { creaCassaforte } from "../casi-uso/cassaforte";
import type { Impronta } from "../porte/impronta";
import type { ArchivioPreferenze, BloccaDopo, Preferenze } from "../porte/preferenze";
import { Portafoglio } from "./Portafoglio";
import { StatoApp } from "./StatoApp";
import { Altro } from "./telefono/Altro";
import { Sblocco } from "./telefono/Sblocco";

function preferenze(bloccaDopo: BloccaDopo = "5 minuti", impronta = false): ArchivioPreferenze {
  let p: Preferenze = { tema: "chiaro", impronta, nascondiNelleRecenti: true, bloccaDopo };
  return { leggi: () => p, scrivi: (n) => (p = n) };
}

function cassaforteVera(impronta: Partial<Impronta> = {}) {
  let testo: string | null = null;
  return creaCassaforte({
    deposito: { leggi: async () => testo, scrivi: async (t) => void (testo = t) },
    cifratura: cifraturaWeb,
    orologio: { ora: () => Date.now(), monotono: async () => Date.now() },
    parametri: { time_cost: 1, memory_cost: 64, parallelism: 1 },
    impronta: {
      disponibile: async () => true,
      attiva: async () => ({ ok: true }),
      apri: async () => ({ ok: false, motivo: "non-attiva", errore: "no" }),
      disattiva: async () => {},
      ricordaAvvio: async () => {},
      ...impronta,
    },
  });
}

describe("prima apertura", () => {
  it("se la cassaforte è nuova chiede di scegliere la password, con le regole; poi apre", async () => {
    const sbloccato = vi.fn();
    const cassaforte = cassaforteVera();
    render(
      <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze()} cassaforte={cassaforte}>
        <Sblocco sbloccato={sbloccato} />
      </StatoApp>,
    );
    // fase A8: prima il codice di abbinamento mostrato dal PC
    fireEvent.change(await screen.findByLabelText("Codice di abbinamento"), { target: { value: await codiceAbbinamento(new Uint8Array(32).fill(4)) } });
    fireEvent.click(screen.getByRole("button", { name: "Continua" }));
    expect(await screen.findByRole("heading", { level: 2, name: "Scegli la password del telefono" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Nuova password (almeno 12 caratteri, lettere, numeri e simboli)"), { target: { value: "Segreta#2026!" } });
    fireEvent.change(screen.getByLabelText("Ripeti la nuova password"), { target: { value: "Segreta#2026?" } });
    fireEvent.click(screen.getByRole("button", { name: "Crea la password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Le due password nuove non sono uguali.");
    fireEvent.change(screen.getByLabelText("Ripeti la nuova password"), { target: { value: "Segreta#2026!" } });
    fireEvent.click(screen.getByRole("button", { name: "Crea la password" }));
    await waitFor(() => expect(sbloccato).toHaveBeenCalled());
    expect(await cassaforte.stato()).toBe("aperta");
  });
});

describe("sblocco con la cassaforte vera", () => {
  it("alla prima apertura il testo non parla ancora di sbloccare", async () => {
    render(
      <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze()} cassaforte={cassaforteVera()}>
        <Sblocco sbloccato={vi.fn()} />
      </StatoApp>,
    );
    expect(await screen.findByText("I dati di Portafoglio saranno cifrati su questo telefono.")).toBeInTheDocument();
  });

  it("se l'impronta è stata annullata da Android sparisce «Usa l'impronta» e l'interruttore si spegne", async () => {
    let attiva = true;
    const cassaforte = cassaforteVera({
      apri: async () => {
        attiva = false;
        return { ok: false, motivo: "invalidata", errore: "È cambiata un'impronta del telefono." };
      },
    });
    await cassaforte.crea("Segreta#2026!", "Segreta#2026!");
    await cassaforte.attivaImpronta();
    cassaforte.blocca();
    const archivio = preferenze("5 minuti", true);
    render(
      <StatoApp istantanea={istantaneaDiProva()} preferenze={archivio} cassaforte={cassaforte}>
        <Sblocco sbloccato={vi.fn()} />
      </StatoApp>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Impronta riconosciuta: apri Portafoglio" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("È cambiata un'impronta del telefono");
    expect(attiva).toBe(false);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Usa l'impronta" })).toBeNull());
    expect(archivio.leggi().impronta).toBe(false);
  });
});

describe("sblocco quando le preferenze non sono aggiornate", () => {
  it("se la cassaforte non ha l'impronta attiva si chiede la password, senza errori in rosso", async () => {
    const cassaforte = cassaforteVera();
    await cassaforte.crea("Segreta#2026!", "Segreta#2026!");
    cassaforte.blocca();
    render(
      <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze("5 minuti", true)} cassaforte={cassaforte} improntaAutomatica>
        <Sblocco sbloccato={vi.fn()} />
      </StatoApp>,
    );
    expect(await screen.findByLabelText("Password")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("dialog", { name: "Sblocca Portafoglio" })).toBeNull();
  });
});

describe("Altro con la cassaforte vera", () => {
  async function apriAltro(impronta: Partial<Impronta> = {}) {
    const cassaforte = cassaforteVera(impronta);
    await cassaforte.crea("Segreta#2026!", "Segreta#2026!");
    const schermo = creaSchermoFinto();
    render(
      <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze()} cassaforte={cassaforte} schermo={schermo}>
        <Altro />
      </StatoApp>,
    );
    return { cassaforte, schermo };
  }

  it("accendendo «Sblocco con l'impronta» la si attiva davvero", async () => {
    const { cassaforte } = await apriAltro();
    const interruttore = screen.getByRole("switch", { name: "Sblocco con l’impronta" });
    expect(interruttore).toHaveAttribute("aria-checked", "false");
    fireEvent.click(interruttore);
    await waitFor(() => expect(interruttore).toHaveAttribute("aria-checked", "true"));
    expect(await cassaforte.improntaAttiva()).toBe(true);
  });

  it("se l'impronta viene annullata l'interruttore resta spento e si dice perché", async () => {
    await apriAltro({ attiva: async () => ({ ok: false, motivo: "annullata", errore: "Usa la password." }) });
    const interruttore = screen.getByRole("switch", { name: "Sblocco con l’impronta" });
    fireEvent.click(interruttore);
    expect(await screen.findByRole("alert")).toHaveTextContent("Usa la password.");
    expect(interruttore).toHaveAttribute("aria-checked", "false");
  });

  it("«Nascondi nelle app recenti» comanda lo schermo", async () => {
    const { schermo } = await apriAltro();
    const sezione = screen.getByRole("region", { name: "Sicurezza" });
    fireEvent.click(within(sezione).getByRole("switch", { name: "Nascondi nelle app recenti" }));
    await waitFor(() => expect(schermo.stato.nascosto).toBe(false));
    fireEvent.click(within(sezione).getByRole("switch", { name: "Nascondi nelle app recenti" }));
    await waitFor(() => expect(schermo.stato.nascosto).toBe(true));
  });
});

describe("blocco", () => {
  it("quando l'app si richiude la chiave dei dati esce dalla memoria", async () => {
    const cassaforte = cassaforteVera();
    await cassaforte.crea("Segreta#2026!", "Segreta#2026!");
    render(
      <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze("Subito")} cassaforte={cassaforte}>
        <Portafoglio sbloccatoAllInizio finestra={{ larghezza: 390, altezza: 844 }} />
      </StatoApp>,
    );
    expect(cassaforte.chiaveDati()).not.toBeNull();
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    await waitFor(() => expect(cassaforte.chiaveDati()).toBeNull());
  });

  it("se l'orologio di Android non risponde al ritorno in primo piano, l'app si chiude (meglio chiuso che aperto)", async () => {
    const cassaforte = cassaforteVera();
    await cassaforte.crea("Segreta#2026!", "Segreta#2026!");
    let chiamate = 0;
    const orologio = { ora: () => Date.now(), monotono: async () => (++chiamate > 1 ? Promise.reject(new Error("modulo nativo assente")) : 1000) };
    render(
      <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze("15 minuti")} cassaforte={cassaforte} orologio={orologio}>
        <Portafoglio sbloccatoAllInizio finestra={{ larghezza: 390, altezza: 844 }} />
      </StatoApp>,
    );
    for (const stato of ["hidden", "visible"]) {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => stato });
      await act(async () => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
    }
    await waitFor(() => expect(cassaforte.chiaveDati()).toBeNull());
    expect(screen.queryByRole("navigation", { name: "Sezioni" })).toBeNull();
  });
});
