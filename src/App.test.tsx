import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";
import { archivioDiProva } from "./adattatori/archivio-prova";
import type { ArchivioPreferenze } from "./porte/preferenze";

const preferenze: ArchivioPreferenze = {
  leggi: () => ({ tema: "scuro", impronta: true, nascondiNelleRecenti: true, bloccaDopo: "1 minuto" }),
  scrivi: () => {},
};

describe("App", () => {
  it("chiede lo sblocco; dopo l'impronta apre la Panoramica con il tema scelto", async () => {
    const { container } = render(<App archivio={archivioDiProva} preferenze={preferenze} />);
    fireEvent.click(await screen.findByRole("button", { name: "Impronta riconosciuta: apri Portafoglio" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Ottobre 2026" })).toBeInTheDocument();
    expect(container.querySelector(".app.scuro")).not.toBeNull();
  });
});
