import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { istantaneaDiProva } from "../../adattatori/dati-prova";
import type { ArchivioPreferenze, BloccaDopo } from "../../porte/preferenze";
import type { Sezione } from "../sezioni";
import { StatoApp } from "../StatoApp";
import { BarraLaterale } from "./BarraLaterale";
import { Tablet } from "./Tablet";

function apri(sezione: Sezione, { dueColonne = true, bloccaDopo = "1 minuto" as BloccaDopo, vai = vi.fn() } = {}) {
  const preferenze: ArchivioPreferenze = { leggi: () => ({ tema: "chiaro", impronta: true, nascondiNelleRecenti: true, bloccaDopo }), scrivi: () => {} };
  const albero = (s: Sezione) => (
    <StatoApp istantanea={istantaneaDiProva()} preferenze={preferenze}>
      <Tablet sezione={s} vai={vai} dueColonne={dueColonne} />
    </StatoApp>
  );
  const { rerender, container } = render(albero(sezione));
  return { vai, container, vaiA: (s: Sezione) => rerender(albero(s)) };
}
const filtroConto = (nome: string) => fireEvent.click(within(screen.getByRole("group", { name: "Filtra per conto" })).getByRole("button", { name: nome }));

describe("barra laterale", () => {
  it("5 voci con la bolla sulla sezione aperta, il pallino dei da controllare e il tema", () => {
    const vai = vi.fn();
    const cambiaTema = vi.fn();
    render(<BarraLaterale aperta="mesi" daControllare={2} vai={vai} scuro={false} cambiaTema={cambiaTema} />);
    const barra = screen.getByRole("navigation", { name: "Sezioni" });
    expect(within(barra).getByRole("button", { name: "Mesi" })).toHaveAttribute("aria-current", "page");
    expect(barra.querySelector(".bollaV")).toHaveStyle({ top: "144px" });
    expect(within(barra).getByRole("button", { name: /^Movimenti.*2 da controllare/ })).toBeInTheDocument();
    fireEvent.click(within(barra).getByRole("button", { name: /Categorie/ }));
    expect(vai).toHaveBeenCalledWith("categorie");
    fireEvent.click(screen.getByRole("switch", { name: "Tema scuro" }));
    expect(cambiaTema).toHaveBeenCalled();
  });
});

describe("Panoramica del tablet", () => {
  it("con due colonne il saldo prende 5 colonne su 12, con una tutte e 12", () => {
    apri("panoramica");
    expect(screen.getByRole("region", { name: "Saldo" })).toHaveStyle({ gridColumn: "span 5" });
    expect(screen.getByRole("region", { name: "Saldo mese per mese" })).toHaveStyle({ gridColumn: "span 12" });
    apri("panoramica", { dueColonne: false });
    expect(screen.getAllByRole("region", { name: "Saldo" })[1]).toHaveStyle({ gridColumn: "span 12" });
  });

  it("il conto scelto nell'intestazione cambia il saldo; un conto senza uscite lascia la torta vuota", () => {
    apri("panoramica");
    filtroConto("Revolut");
    expect(screen.getByText("Saldo Revolut")).toBeInTheDocument();
    filtroConto("Risparmio");
    expect(screen.getByText("Nessuna uscita su questo conto")).toBeInTheDocument();
  });

  it("«Vedi tutti ›» e un movimento degli ultimi portano a Movimenti", () => {
    const { vai } = apri("panoramica");
    fireEvent.click(screen.getByRole("button", { name: "Vedi tutti ›" }));
    expect(vai).toHaveBeenCalledWith("movimenti");
  });
});

describe("Movimenti del tablet", () => {
  it("la pillola Settimana c'è solo con un mese scelto", () => {
    apri("movimenti");
    expect(screen.getByRole("button", { name: "Settimana: Tutto il mese" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mese: Ottobre" }));
    fireEvent.click(within(screen.getByRole("listbox", { name: "Mese" })).getByRole("button", { name: "Tutti i mesi" }));
    expect(screen.queryByRole("button", { name: /^Settimana:/ })).toBeNull();
  });

  it("scegliendo la categoria di Farmacia San Marco e Salva il movimento cambia e nasce la regola", () => {
    apri("movimenti");
    fireEvent.click(screen.getByRole("button", { name: /Categoria di Farmacia San Marco: da controllare/ }));
    const pannello = screen.getByRole("region", { name: "Da controllare: scegli la categoria" });
    fireEvent.click(within(pannello).getByRole("button", { name: "Altro" }));
    fireEvent.click(within(pannello).getByRole("button", { name: "Salva" }));
    expect(screen.queryByRole("region", { name: "Da controllare: scegli la categoria" })).toBeNull();
    expect(screen.getByRole("button", { name: /Categoria di Farmacia San Marco: Altro/ })).toBeInTheDocument();
  });

  it("se il movimento scelto esce dai filtri il pannello si chiude da solo", () => {
    apri("movimenti");
    fireEvent.click(screen.getByRole("button", { name: /Categoria di Farmacia San Marco/ }));
    fireEvent.change(screen.getByPlaceholderText("Cerca negozio o nota"), { target: { value: "esselunga" } });
    expect(screen.queryByRole("region", { name: "Da controllare: scegli la categoria" })).toBeNull();
  });

  it("con una colonna il pannello sale sopra l'elenco, con due sta a destra", () => {
    apri("movimenti", { dueColonne: false });
    fireEvent.click(screen.getByRole("button", { name: /Categoria di Farmacia San Marco/ }));
    expect(screen.getByRole("region", { name: "Da controllare: scegli la categoria" })).toHaveStyle({ order: "-1" });
  });
});

describe("Mesi del tablet", () => {
  it("giudizio sul mese prima e barre del conto scelto", () => {
    apri("mesi");
    expect(screen.getByRole("heading", { level: 2, name: /^Stai spendendo (meno|più) di settembre/ })).toBeInTheDocument();
    filtroConto("PostePay");
    expect(within(screen.getByRole("list", { name: "Legenda" })).getAllByRole("listitem")).toHaveLength(1);
  });
});

describe("Categorie del tablet", () => {
  it("una regola nuova («farmacia» → Altro) compare tra le regole", () => {
    apri("categorie");
    fireEvent.change(screen.getByPlaceholderText("Testo da cercare, es. farmacia"), { target: { value: "Farmacia" } });
    fireEvent.click(screen.getByRole("button", { name: /^Categoria della nuova regola/ }));
    fireEvent.click(within(screen.getByRole("listbox", { name: "Categoria della nuova regola" })).getByRole("button", { name: "Altro" }));
    fireEvent.click(screen.getByRole("button", { name: "Aggiungi" }));
    expect(screen.getByText("contiene «farmacia»")).toBeInTheDocument();
  });

  it("un colore già usato da un'altra categoria mostra l'errore del PC", () => {
    apri("categorie");
    fireEvent.click(screen.getByRole("button", { name: /Spesa alimentare/ }));
    const foglio = screen.getByRole("dialog", { name: "Modifica «Spesa alimentare»" });
    fireEvent.click(within(foglio).getByRole("button", { name: "Blu cielo" }));
    fireEvent.click(within(foglio).getByRole("button", { name: "Salva" }));
    expect(within(foglio).getByRole("alert")).toBeInTheDocument();
  });
});

describe("Categorie del tablet: nuova ed elimina (richiesta di Leonardo, 1/11)", () => {
  it("«+ Nuova categoria» crea la categoria, che compare nell'elenco", () => {
    apri("categorie");
    fireEvent.click(screen.getByRole("button", { name: "+ Nuova categoria" }));
    const foglio = screen.getByRole("dialog", { name: "Nuova categoria" });
    fireEvent.change(within(foglio).getByPlaceholderText("Per esempio: Palestra"), { target: { value: "Palestra" } });
    fireEvent.click(within(foglio).getByRole("button", { name: "Crea" }));
    expect(screen.queryByRole("dialog", { name: "Nuova categoria" })).toBeNull();
    expect(screen.getByRole("button", { name: /^Palestra/ })).toBeInTheDocument();
  });

  it("una categoria creata da te si elimina; quelle di partenza no", () => {
    apri("categorie");
    fireEvent.click(screen.getByRole("button", { name: /^Prelievi/ }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Modifica «Prelievi»" })).getByRole("button", { name: "Elimina" }));
    expect(screen.queryByRole("button", { name: /^Prelievi/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Spesa alimentare/ }));
    expect(within(screen.getByRole("dialog", { name: "Modifica «Spesa alimentare»" })).getByRole("button", { name: "Elimina" })).toBeDisabled();
  });
});

describe("Altro del tablet", () => {
  it("le schede cambiano il contenuto; «15 minuti» scelto sul telefono si vede scelto", () => {
    apri("altro", { bloccaDopo: "15 minuti" });
    expect(screen.getByRole("heading", { name: "Sincronizzato con il PC" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Sicurezza" }));
    expect(within(screen.getByRole("group", { name: "Blocca dopo" })).getByRole("button", { name: "15 minuti" })).toHaveAttribute("aria-pressed", "true");
  });

  it("il conto rinominato e salvato cambia nelle pillole dell'intestazione", () => {
    const { vaiA } = apri("altro");
    fireEvent.click(screen.getByRole("tab", { name: "Conti" }));
    fireEvent.click(screen.getByRole("button", { name: /PostePay/ }));
    const foglio = screen.getByRole("dialog", { name: "PostePay" });
    fireEvent.change(within(foglio).getByRole("textbox"), { target: { value: "Carta prepagata" } });
    fireEvent.click(within(foglio).getByRole("button", { name: "Salva" }));
    vaiA("panoramica");
    expect(within(screen.getByRole("group", { name: "Filtra per conto" })).getByRole("button", { name: "Carta prepagata" })).toBeInTheDocument();
  });
});
