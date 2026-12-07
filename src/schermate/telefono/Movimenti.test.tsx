import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { istantaneaDiProva } from "../../adattatori/dati-prova";
import type { ArchivioPreferenze } from "../../porte/preferenze";
import { StatoApp } from "../StatoApp";
import { Movimenti } from "./Movimenti";

const preferenze: ArchivioPreferenze = { leggi: () => ({ tema: "chiaro", impronta: true, nascondiNelleRecenti: true, bloccaDopo: "1 minuto" }), scrivi: () => {} };

function apri() {
  render(
    <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze}>
      <Movimenti />
    </StatoApp>,
  );
}

describe("Movimenti (telefono)", () => {
  it("di base mostra ottobre 2026, raggruppato per giorno, con il riepilogo", () => {
    apri();
    expect(screen.getByRole("heading", { level: 1, name: "Movimenti" })).toBeInTheDocument();
    expect(screen.getByText("Ottobre 2026 · 25 movimenti")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Martedì 27 ottobre" })).toBeInTheDocument();
    expect(screen.getByText("2 movimenti da controllare")).toBeInTheDocument();
  });

  it("«Controlla» mostra solo i 2 da controllare, di tutti i mesi", () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: "Controlla" }));
    expect(screen.getByText("Stai vedendo solo i da controllare")).toBeInTheDocument();
    expect(screen.getByText("Tutto il 2026 · 2 movimenti")).toBeInTheDocument();
    expect(screen.getByText("Farmacia San Marco")).toBeInTheDocument();
    expect(screen.getByText("Spiaggia Bagno Italia")).toBeInTheDocument();
  });

  it("scegliere la categoria nel foglio la salva e il movimento non è più da controllare", () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: /Farmacia San Marco/ }));
    const foglio = screen.getByRole("dialog", { name: "Movimento" });
    fireEvent.click(within(foglio).getByRole("button", { name: "Altro" }));
    expect(within(foglio).getByText("Crea la regola «Farmacia» → Altro")).toBeInTheDocument();
    fireEvent.click(within(foglio).getByRole("button", { name: "Salva" }));
    expect(screen.queryByRole("dialog", { name: "Movimento" })).toBeNull();
    expect(screen.getByText("1 movimento da controllare")).toBeInTheDocument();
  });

  it("il menu del mese cambia il periodo", () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: "Mese: Ottobre" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Mese" })).getByRole("button", { name: "Settembre" }));
    expect(screen.getByText(/^Settembre 2026 · /)).toBeInTheDocument();
  });

  it("una ricerca senza risultati lo dice", () => {
    apri();
    fireEvent.input(screen.getByPlaceholderText("Cerca negozio o nota"), { target: { value: "zzz" } });
    expect(screen.getByText("Nessun movimento con questi filtri.")).toBeInTheDocument();
  });
});
