import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { istantaneaDiProva } from "../../adattatori/dati-prova";
import type { ArchivioPreferenze } from "../../porte/preferenze";
import { StatoApp } from "../StatoApp";
import { Mesi } from "./Mesi";

const preferenze: ArchivioPreferenze = { leggi: () => ({ tema: "chiaro", impronta: true, nascondiNelleRecenti: true, bloccaDopo: "1 minuto" }), scrivi: () => {} };

function apri() {
  render(
    <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze}>
      <Mesi />
    </StatoApp>,
  );
}

describe("Mesi (telefono)", () => {
  it("ottobre al giorno 27 contro settembre allo stesso giorno", () => {
    apri();
    expect(screen.getByRole("heading", { level: 1, name: "Ottobre 2026" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: /^Stai spendendo (meno|più) di settembre: / })).toBeInTheDocument();
    expect(screen.getByText("Uscite fino al giorno 27, confrontate con lo stesso giorno del mese prima.")).toBeInTheDocument();
    // «Settembre» c'è due volte: nella pillola del mese e nel riquadro di confronto
    expect(screen.getAllByText("Settembre")).toHaveLength(2);
  });

  it("le colonne seguono le settimane vere: ottobre 2026 ne ha 5, agosto 6", () => {
    apri();
    expect(screen.getAllByRole("button", { name: /^Settimana / })).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Agosto" }));
    expect(screen.getAllByRole("button", { name: /^Settimana / })).toHaveLength(6);
  });

  it("toccando una settimana compare il dettaglio per banca; con una banca sola no", () => {
    apri();
    fireEvent.click(screen.getAllByRole("button", { name: /^Settimana / })[1]);
    expect(screen.getByRole("status")).toHaveTextContent(/^Settimana 5–11: /);
    fireEvent.click(screen.getByRole("button", { name: "Revolut" }));
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByText("Tocca una settimana per vedere quanto hai speso con ogni banca.")).toBeNull();
  });

  it("le categorie si confrontano con il mese prima", () => {
    apri();
    expect(screen.getByRole("heading", { name: "Categorie, rispetto al mese prima" })).toBeInTheDocument();
    expect(screen.getAllByText(/rispetto a settembre|Uguale al mese prima/).length).toBeGreaterThan(0);
  });
});
