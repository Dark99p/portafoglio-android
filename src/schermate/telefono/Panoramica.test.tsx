import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { istantaneaDiProva } from "../../adattatori/dati-prova";
import type { ArchivioPreferenze, Preferenze } from "../../porte/preferenze";
import { StatoApp } from "../StatoApp";
import { Panoramica } from "./Panoramica";

const preferenze: ArchivioPreferenze = {
  leggi: (): Preferenze => ({ tema: "chiaro", impronta: true, nascondiNelleRecenti: true, bloccaDopo: "1 minuto" }),
  scrivi: () => {},
};

function apri() {
  render(
    <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze}>
      <Panoramica vai={() => {}} />
    </StatoApp>,
  );
}

describe("Panoramica (telefono)", () => {
  it("ottobre con tutti i conti: saldo, entrate e uscite come nei dati di prova", () => {
    apri();
    expect(screen.getByRole("heading", { level: 1, name: "Ottobre 2026" })).toBeInTheDocument();
    expect(screen.getByText("Aggiornati al 27 ott · copia dal PC delle 10:42")).toBeInTheDocument();
    expect(screen.getByText("Saldo totale (5 conti) a fine ottobre")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Saldo" })).getByText("3.568,90 €")).toBeInTheDocument();
    expect(screen.getByText("+1.470,00 €")).toBeInTheDocument();
    expect(screen.getByText("−868,94 €")).toBeInTheDocument();
    expect(screen.getByText("La voce più grande è casa e bollette: 56% delle uscite")).toBeInTheDocument();
  });

  it("scegliendo un conto cambiano titoli e saldo, e l'elenco dei conti sparisce", () => {
    apri();
    fireEvent.click(screen.getByRole("button", { name: "Revolut" }));
    expect(screen.getByRole("button", { name: "Revolut" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Saldo Revolut a fine ottobre")).toBeInTheDocument();
    expect(screen.getByText("Entrate e uscite di ottobre · Revolut")).toBeInTheDocument();
    expect(screen.queryByText("Buddy Bank", { selector: "li span" })).toBeNull();
  });

  it("la freccia avanti è spenta sul mese di oggi; indietro porta a settembre", () => {
    apri();
    expect(screen.getByRole("button", { name: "Mese successivo" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Mese precedente" }));
    expect(screen.getByRole("heading", { level: 1, name: "Settembre 2026" })).toBeInTheDocument();
    expect(screen.getByText("Saldo totale (5 conti) a fine settembre")).toBeInTheDocument();
  });

  it("c'è il grafico mese per mese con la legenda dei conti", () => {
    apri();
    expect(screen.getByRole("heading", { name: "Quanto hai sui conti, mese per mese" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Legenda" })).toHaveTextContent("RevolutBuddy BankRisparmioViaggiPostePayTotale");
  });
});
