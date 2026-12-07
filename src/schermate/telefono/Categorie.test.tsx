import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { istantaneaDiProva } from "../../adattatori/dati-prova";
import type { ArchivioPreferenze } from "../../porte/preferenze";
import { StatoApp } from "../StatoApp";
import { Categorie } from "./Categorie";

const preferenze: ArchivioPreferenze = { leggi: () => ({ tema: "chiaro", impronta: true, nascondiNelleRecenti: true, bloccaDopo: "1 minuto" }), scrivi: () => {} };

function apri() {
  render(
    <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze}>
      <Categorie />
    </StatoApp>,
  );
}

describe("Categorie (telefono)", () => {
  it("elenca le categorie del mese con i movimenti di ottobre", () => {
    apri();
    expect(screen.getByRole("heading", { level: 1, name: "Categorie" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Modifica Casa e bollette" })).toHaveTextContent("2 movimenti a ottobre");
    expect(screen.getByRole("button", { name: "Modifica Stipendio" })).toHaveTextContent("creata da te");
  });

  it("creare «Palestra» con la parola «farmacia» la mette in elenco e la applica", () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: "+ Nuova categoria" }));
    const foglio = screen.getByRole("dialog", { name: "Nuova categoria" });
    fireEvent.change(within(foglio).getByLabelText("Nome"), { target: { value: "Palestra" } });
    fireEvent.click(within(foglio).getByRole("button", { name: "Lampone" }));
    fireEvent.change(within(foglio).getByLabelText("Parole che la riconoscono (separate da virgola)"), { target: { value: "farmacia" } });
    fireEvent.click(within(foglio).getByRole("button", { name: "Crea" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Modifica Palestra" })).toHaveTextContent("1 movimento a ottobre");
  });

  it("un colore già usato viene rifiutato con il testo del PC", () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: "+ Nuova categoria" }));
    const foglio = screen.getByRole("dialog", { name: "Nuova categoria" });
    fireEvent.change(within(foglio).getByLabelText("Nome"), { target: { value: "Palestra" } });
    fireEvent.click(within(foglio).getByRole("button", { name: "Arancio" }));
    fireEvent.click(within(foglio).getByRole("button", { name: "Crea" }));
    expect(within(foglio).getByRole("alert")).toHaveTextContent("Questo colore è già di un'altra categoria.");
  });

  it("una categoria di partenza non si elimina; una creata da te sì", () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: "Modifica Altro" }));
    expect(within(screen.getByRole("dialog")).getByRole("button", { name: "Elimina" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Chiudi" })); // il velo dietro il foglio
    fireEvent.click(screen.getByRole("button", { name: "Modifica Negozio Fisico" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Elimina" }));
    expect(screen.queryByRole("button", { name: "Modifica Negozio Fisico" })).toBeNull();
  });

  it("nella scheda Regole si elimina una regola con la ×", () => {
    apri();
    fireEvent.click(screen.getByRole("tab", { name: "Regole" }));
    fireEvent.click(screen.getByRole("button", { name: "Elimina la regola mario rossi" }));
    expect(screen.queryByText("contiene «mario rossi»")).toBeNull();
  });
});
