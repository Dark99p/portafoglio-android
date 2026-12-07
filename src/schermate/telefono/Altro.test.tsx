import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { istantaneaDiProva } from "../../adattatori/dati-prova";
import type { ArchivioPreferenze, Preferenze } from "../../porte/preferenze";
import { StatoApp, useStatoApp } from "../StatoApp";
import { Altro } from "./Altro";

function preferenzeInMemoria(): ArchivioPreferenze {
  let p: Preferenze = { tema: "chiaro", impronta: true, nascondiNelleRecenti: true, bloccaDopo: "1 minuto" };
  return { leggi: () => p, scrivi: (n) => (p = n) };
}

function Tema() {
  return <span data-testid="tema">{useStatoApp().preferenze.tema}</span>;
}

function apri() {
  render(
    <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenzeInMemoria()}>
      <Altro />
      <Tema />
    </StatoApp>,
  );
}

describe("Altro (telefono)", () => {
  it("mostra la sincronizzazione con il PC e chiede l'aggiornamento", () => {
    apri();
    expect(screen.getByRole("heading", { level: 2, name: "Sincronizzato con il PC" })).toBeInTheDocument();
    expect(screen.getByText("oggi alle 10:42")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Chiedi al PC di aggiornare dalle banche" }));
    expect(screen.getByRole("button", { name: "Richiesta inviata: il PC aggiorna appena è acceso" })).toBeInTheDocument();
    expect(screen.getByText("0, più una richiesta di aggiornamento")).toBeInTheDocument();
  });

  it("il tema scuro vale per tutta l'app", () => {
    apri();
    fireEvent.click(within(screen.getByRole("group", { name: "Tema" })).getByRole("button", { name: "Scuro" }));
    expect(screen.getByTestId("tema")).toHaveTextContent("scuro");
  });

  it("«Blocca dopo» si sceglie nel foglio", () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: "Blocca dopo: 1 minuto" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Blocca dopo" })).getByRole("button", { name: "5 minuti" }));
    expect(screen.getByRole("button", { name: "Blocca dopo: 5 minuti" })).toBeInTheDocument();
  });

  it("la pagina di un conto cambia nome e risparmio, e si torna indietro", () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: /^PostePay/ }));
    expect(screen.getByRole("heading", { level: 1, name: "PostePay" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Nome da mostrare"), { target: { value: "Carta" } });
    fireEvent.click(screen.getByRole("switch", { name: "È un risparmio" }));
    fireEvent.click(screen.getByRole("button", { name: "Salva" }));
    expect(screen.getByRole("heading", { level: 1, name: "Altro" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Carta/ })).toHaveTextContent("risparmio");
  });

  it("cambiare la password controlla le regole del PC", async () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: "Cambia password" }));
    fireEvent.change(screen.getByLabelText("Password attuale"), { target: { value: "Esempio#2026" } });
    fireEvent.change(screen.getByLabelText(/^Nuova password/), { target: { value: "corta" } });
    fireEvent.change(screen.getByLabelText("Ripeti la nuova password"), { target: { value: "corta" } });
    fireEvent.click(screen.getByRole("button", { name: "Cambia password" }));
    expect(screen.getByRole("alert")).toHaveTextContent("La password deve avere almeno 12 caratteri.");
    fireEvent.change(screen.getByLabelText(/^Nuova password/), { target: { value: "Nuova#Password1" } });
    fireEvent.change(screen.getByLabelText("Ripeti la nuova password"), { target: { value: "Nuova#Password1" } });
    fireEvent.click(screen.getByRole("button", { name: "Cambia password" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Password cambiata."));
  });
});
