import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { istantaneaDiProva } from "../adattatori/dati-prova";
import type { ArchivioPreferenze, BloccaDopo } from "../porte/preferenze";
import { Portafoglio } from "./Portafoglio";
import { StatoApp } from "./StatoApp";

type Misura = { larghezza: number; altezza: number };
const TELEFONO: Misura = { larghezza: 390, altezza: 844 };
const TABLET: Misura = { larghezza: 1280, altezza: 800 };

function apri(bloccaDopo: BloccaDopo, finestra: Misura = TELEFONO) {
  const preferenze: ArchivioPreferenze = { leggi: () => ({ tema: "chiaro", impronta: true, nascondiNelleRecenti: true, bloccaDopo }), scrivi: () => {} };
  const albero = (f: Misura) => (
    <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze}>
      <Portafoglio sbloccatoAllInizio finestra={f} />
    </StatoApp>
  );
  const { rerender } = render(albero(finestra));
  return { gira: (f: Misura) => rerender(albero(f)) };
}

async function vaInSottofondo(nascosta: boolean) {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (nascosta ? "hidden" : "visible") });
  // il controllo del tempo chiede l'ora all'orologio (asincrono): si aspetta che finisca
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

afterEach(async () => {
  vi.useRealTimers();
  await vaInSottofondo(false);
});

describe("blocco automatico («Blocca dopo»)", () => {
  it("dopo più di 1 minuto in sottofondo chiede di nuovo lo sblocco", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    apri("1 minuto");
    expect(screen.getByRole("navigation", { name: "Sezioni" })).toBeInTheDocument();
    await vaInSottofondo(true);
    vi.setSystemTime(Date.now() + 61_000);
    await vaInSottofondo(false);
    expect(screen.queryByRole("navigation", { name: "Sezioni" })).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Portafoglio" })).toBeInTheDocument();
  });

  it("entro il tempo scelto resta aperta", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    apri("5 minuti");
    await vaInSottofondo(true);
    vi.setSystemTime(Date.now() + 120_000);
    await vaInSottofondo(false);
    expect(screen.getByRole("navigation", { name: "Sezioni" })).toBeInTheDocument();
  });

  it("se l'orologio torna indietro mentre è in sottofondo, si blocca (meglio chiuso che aperto)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    apri("15 minuti");
    await vaInSottofondo(true);
    vi.setSystemTime(Date.now() - 3_600_000);
    await vaInSottofondo(false);
    expect(screen.queryByRole("navigation", { name: "Sezioni" })).toBeNull();
  });

  it("«Subito» blocca appena l'app va in sottofondo", async () => {
    apri("Subito");
    await vaInSottofondo(true);
    await vaInSottofondo(false);
    expect(screen.queryByRole("navigation", { name: "Sezioni" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Usa la password" }));
  });
});

describe("una sola app per telefono, tablet e pieghevole", () => {
  it("sul telefono la barra è in basso, sul tablet di lato con le stesse 5 voci", async () => {
    const { gira } = apri("5 minuti", TELEFONO);
    expect(screen.getByRole("navigation", { name: "Sezioni" }).querySelector(".bolla")).not.toBeNull();
    gira(TABLET);
    const barra = screen.getByRole("navigation", { name: "Sezioni" });
    expect(barra.querySelector(".bollaV")).not.toBeNull();
    expect(within(barra).getAllByRole("button", { name: /Panoramica|Movimenti|Mesi|Categorie|Altro/ })).toHaveLength(5);
  });

  it("girando (o aprendo il pieghevole) restano la sezione aperta e la ricerca scritta, senza richiedere lo sblocco", async () => {
    const { gira } = apri("5 minuti", TELEFONO);
    fireEvent.click(screen.getByRole("button", { name: /^Movimenti/ }));
    fireEvent.change(screen.getByPlaceholderText("Cerca negozio o nota"), { target: { value: "esselunga" } });
    gira({ larghezza: 884, altezza: 1104 });
    expect(screen.getByRole("heading", { level: 1, name: "Movimenti" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Cerca negozio o nota")).toHaveValue("esselunga");
    gira(TELEFONO);
    expect(screen.getByPlaceholderText("Cerca negozio o nota")).toHaveValue("esselunga");
  });
});
