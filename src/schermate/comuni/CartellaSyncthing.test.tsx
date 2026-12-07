import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { istantaneaDiProva } from "../../adattatori/dati-prova";
import type { ArchivioPreferenze } from "../../porte/preferenze";
import { StatoApp } from "../StatoApp";
import { CartellaSyncthing } from "./CartellaSyncthing";

const preferenze: ArchivioPreferenze = { leggi: () => ({ tema: "chiaro", impronta: false, nascondiNelleRecenti: true, bloccaDopo: "1 minuto" }), scrivi: () => {} };

describe("cartella di Syncthing in Altro", () => {
  it("mostra la cartella scelta e la fa cambiare", async () => {
    const scegli = vi.fn(async () => ({ ok: true, nome: "Nuova" }));
    render(
      <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze} sceltaCartella={{ stato: async () => ({ scelta: true, nome: "Portafoglio-telefono" }), scegli }}>
        <CartellaSyncthing />
      </StatoApp>,
    );
    expect(await screen.findByText("Cartella di Syncthing: Portafoglio-telefono")).toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Cambia la cartella" })));
    expect(scegli).toHaveBeenCalled();
    expect(await screen.findByText("Cartella di Syncthing: Nuova")).toBeInTheDocument();
  });

  it("nel banco di prova (senza cartella vera) non compare", () => {
    const { container } = render(
      <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze}>
        <CartellaSyncthing />
      </StatoApp>,
    );
    expect(container.textContent).toBe("");
  });
});
