import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { istantaneaDiProva } from "../../adattatori/dati-prova";
import type { ArchivioPreferenze } from "../../porte/preferenze";
import { StatoApp } from "../StatoApp";
import { Sblocco } from "./Sblocco";

const preferenze: ArchivioPreferenze = { leggi: () => ({ tema: "chiaro", impronta: true, nascondiNelleRecenti: true, bloccaDopo: "1 minuto" }), scrivi: () => {} };

function apri(sbloccato = vi.fn()) {
  render(
    <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze}>
      <Sblocco sbloccato={sbloccato} />
    </StatoApp>,
  );
  return sbloccato;
}

describe("Sblocco (telefono)", () => {
  it("di base chiede l'impronta; toccandola si entra", async () => {
    const sbloccato = apri();
    expect(screen.getByRole("heading", { level: 1, name: "Portafoglio" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Impronta riconosciuta: apri Portafoglio" }));
    await waitFor(() => expect(sbloccato).toHaveBeenCalled());
  });

  it("con la password sbagliata lo dice, con quella giusta si entra", async () => {
    const sbloccato = apri();
    fireEvent.click(screen.getByRole("button", { name: "Usa la password" }));
    const campo = screen.getByLabelText("Password");
    fireEvent.change(campo, { target: { value: "sbagliata" } });
    fireEvent.click(screen.getByRole("button", { name: "Sblocca" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Password sbagliata.");
    fireEvent.change(campo, { target: { value: "Esempio#2026" } });
    fireEvent.click(screen.getByRole("button", { name: "Sblocca" }));
    await waitFor(() => expect(sbloccato).toHaveBeenCalled());
  });

  it("l'occhio mostra e nasconde la password", () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: "Usa la password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Mostra la password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
  });

  it("sul tablet (grande) la finestra dell'impronta sta al centro, larga 400 px, e parla di «dispositivo»", () => {
    render(
      <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze}>
        <Sblocco grande sbloccato={vi.fn()} />
      </StatoApp>,
    );
    expect(screen.getByRole("dialog", { name: "Sblocca Portafoglio" })).toHaveStyle({ width: "400px", borderRadius: "28px" });
    expect(screen.getByText(/cifrati su questo dispositivo/)).toBeInTheDocument();
  });
});
