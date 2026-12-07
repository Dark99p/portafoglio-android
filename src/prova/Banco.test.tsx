import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { archivioDiProva } from "../adattatori/archivio-prova";
import type { ArchivioPreferenze } from "../porte/preferenze";
import { Banco } from "./Banco";

const preferenze: ArchivioPreferenze = { leggi: () => ({ tema: "chiaro", impronta: true, nascondiNelleRecenti: true, bloccaDopo: "5 minuti" }), scrivi: () => {} };

async function apri() {
  render(<Banco archivio={archivioDiProva} preferenze={preferenze} />);
  // la prova parte bloccata, come il telefono vero: si entra con l'impronta simulata
  fireEvent.click(await screen.findByRole("button", { name: "Impronta riconosciuta: apri Portafoglio" }));
  await screen.findByRole("navigation", { name: "Sezioni" });
}
const barra = () => screen.getByRole("navigation", { name: "Sezioni" });
const scegli = (nome: string) => fireEvent.change(screen.getByRole("combobox", { name: "Dispositivo" }), { target: { value: nome } });
const strumenti = () => screen.getByRole("toolbar", { name: "Banco di prova" });

describe("banco di prova sul PC", () => {
  it("parte con il Samsung S24 Ultra: barra in basso", async () => {
    await apri();
    expect(barra().querySelector(".bolla")).not.toBeNull();
    expect(within(strumenti()).getByText("384 × 832 dp · barra in basso")).toBeInTheDocument();
  });

  it("con lo Xiaomi Pad 7 compare la barra di lato; «Gira» passa da una a due colonne", async () => {
    await apri();
    scegli("pad7");
    expect(barra().querySelector(".bollaV")).not.toBeNull();
    expect(within(strumenti()).getByText("854 × 1280 dp · barra di lato, una colonna")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Gira" }));
    expect(within(strumenti()).getByText("1280 × 854 dp · barra di lato, due colonne")).toBeInTheDocument();
  });

  it("il pieghevole si piega e si apre restando nella stessa schermata, senza nuovo sblocco", async () => {
    await apri();
    scegli("pieghevole");
    fireEvent.click(within(barra()).getByRole("button", { name: /^Movimenti/ }));
    expect(within(strumenti()).getByText("390 × 844 dp · barra in basso")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Piega / apri" }));
    expect(within(strumenti()).getByText("851 × 882 dp · barra di lato, una colonna")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Movimenti" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Gira" }));
    expect(within(strumenti()).getByText("882 × 851 dp · barra di lato, due colonne")).toBeInTheDocument();
  });

  it("«Piega / apri» funziona solo con il pieghevole", async () => {
    await apri();
    expect(screen.getByRole("button", { name: "Piega / apri" })).toBeDisabled();
  });
});
