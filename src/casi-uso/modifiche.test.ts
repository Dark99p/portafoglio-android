import { describe, expect, it } from "vitest";
import { datiDiProva } from "../adattatori/dati-prova";
import {
  ErroreModifica,
  aggiungiRegola,
  cambiaCategoriaMovimento,
  chiediAggiornamento,
  creaCategoria,
  eliminaCategoria,
  eliminaRegola,
  modificaCategoria,
  modificaConto,
  riapplica,
  type Contesto,
} from "./modifiche";

let n = 0;
const ctx: Contesto = { nuovoId: () => `id-${++n}`, ora: () => "2026-10-27T11:00" };
const farmacia = () => datiDiProva().movimenti.find((m) => m.descrizione === "Farmacia San Marco")!;

describe("cambia la categoria di un movimento", () => {
  it("la scelta a mano vince e finisce in coda per il PC", () => {
    const { dati, modifica } = cambiaCategoriaMovimento(datiDiProva(), farmacia().impronta, "Altro", false, ctx);
    const m = dati.movimenti.find((x) => x.impronta === farmacia().impronta)!;
    expect(m).toMatchObject({ categoria: "Altro", categoriaManuale: true });
    expect(modifica).toMatchObject({ tipo: "categoriaMovimento", impronta: farmacia().impronta, categoria: "Altro", creaRegola: false, quando: "2026-10-27T11:00" });
    expect(dati.regole).toHaveLength(datiDiProva().regole.length);
  });

  it("con «Anche per i prossimi» crea la regola dalla parola del negozio, come il PC", () => {
    const { dati, regola } = cambiaCategoriaMovimento(datiDiProva(), farmacia().impronta, "Altro", true, ctx);
    expect(regola).toBe("Farmacia");
    expect(dati.regole.at(-1)).toEqual({ testo: "Farmacia", categoria: "Altro", origine: "da un movimento" });
  });

  it("tornare «Da controllare» toglie la scelta a mano", () => {
    const { dati } = cambiaCategoriaMovimento(datiDiProva(), farmacia().impronta, null, true, ctx);
    expect(dati.movimenti.find((x) => x.impronta === farmacia().impronta)).toMatchObject({ categoria: null, categoriaManuale: false });
  });

  it("una categoria che non esiste è un errore", () => {
    expect(() => cambiaCategoriaMovimento(datiDiProva(), farmacia().impronta, "Inventata", false, ctx)).toThrow(new ErroreModifica("Categoria inesistente."));
  });
});

describe("regole", () => {
  it("aggiungere una regola sistema subito i movimenti da controllare", () => {
    const { dati, applicataA } = aggiungiRegola(datiDiProva(), "  spiaggia   bagno ", "Altro", ctx);
    expect(dati.regole.at(-1)).toEqual({ testo: "spiaggia bagno", categoria: "Altro", origine: "creata da te" });
    expect(applicataA).toBe(1);
  });

  it("testo vuoto: errore con il testo del PC", () => {
    expect(() => aggiungiRegola(datiDiProva(), "   ", "Altro", ctx)).toThrow(new ErroreModifica("Scrivi il testo della regola."));
  });

  it("eliminare una regola la toglie (e una che non c'è non è un errore)", () => {
    const { dati } = eliminaRegola(datiDiProva(), "mario rossi", "Rimborsi", ctx);
    expect(dati.regole.find((r) => r.testo === "mario rossi")).toBeUndefined();
    expect(() => eliminaRegola(datiDiProva(), "non c'è", "Altro", ctx)).not.toThrow();
  });
});

describe("categorie", () => {
  it("creare una categoria con le sue parole sposta anche i movimenti passati non scelti a mano", () => {
    const { dati, spostati } = creaCategoria(datiDiProva(), " Salute ", "#be185d", ["farmacia", " "], ctx);
    expect(dati.categorie.at(-1)).toEqual({ nome: "Salute", colore: "#be185d" });
    expect(dati.regole[0]).toEqual({ testo: "farmacia", categoria: "Salute", origine: "parola della categoria Salute" });
    expect(dati.movimenti.find((m) => m.descrizione === "Farmacia San Marco")?.categoria).toBe("Salute");
    expect(spostati).toBeGreaterThan(0);
  });

  it("nome già usato o colore già usato: errori con i testi del PC", () => {
    expect(() => creaCategoria(datiDiProva(), "altro", "#123456", [], ctx)).toThrow(new ErroreModifica('Esiste già una categoria "altro".'));
    expect(() => creaCategoria(datiDiProva(), "Palestra", "#EB6834", [], ctx)).toThrow(new ErroreModifica("Questo colore è già di un'altra categoria."));
    expect(() => creaCategoria(datiDiProva(), "Palestra", "#64748b", [], ctx)).toThrow(new ErroreModifica("Questo colore è già di un'altra categoria."));
  });

  it("modificare nome e colore: il nome nuovo vale anche per movimenti e regole", () => {
    const { dati } = modificaCategoria(datiDiProva(), "Prelievi", { nome: "Contanti", colore: "#475569" }, ctx);
    expect(dati.categorie.find((c) => c.nome === "Contanti")?.colore).toBe("#475569");
    expect(dati.movimenti.some((m) => m.categoria === "Prelievi")).toBe(false);
    expect(dati.regole.find((r) => r.testo === "prelievo")?.categoria).toBe("Contanti");
  });

  it("eliminare: le categorie di partenza no; una creata da te sì, e i suoi movimenti tornano da controllare", () => {
    expect(() => eliminaCategoria(datiDiProva(), "Altro", ctx)).toThrow(new ErroreModifica("Le categorie di partenza non si possono eliminare."));
    const { dati } = eliminaCategoria(datiDiProva(), "Negozio Fisico", ctx);
    expect(dati.categorie.some((c) => c.nome === "Negozio Fisico")).toBe(false);
    expect(dati.movimenti.filter((m) => m.descrizione === "Zara").every((m) => m.categoria === null)).toBe(true);
  });
});

describe("conti e aggiornamento", () => {
  it("nome, colore e «è un risparmio» di un conto", () => {
    const { dati, modifica } = modificaConto(datiDiProva(), "ps", { nome: "Carta", colore: "#16a34a", risparmio: true }, ctx);
    expect(dati.conti.find((c) => c.id === "ps")).toMatchObject({ nome: "Carta", colore: "#16a34a", risparmio: true });
    expect(modifica).toMatchObject({ tipo: "conto", conto: "ps" });
  });

  it("la richiesta di aggiornare dalle banche non cambia i dati", () => {
    const prima = datiDiProva();
    const { dati, modifica } = chiediAggiornamento(prima, ctx);
    expect(dati).toBe(prima);
    expect(modifica.tipo).toBe("aggiornamento");
  });
});

describe("stessi limiti del PC (fase A8: dal telefono non parte niente che il PC rifiuterebbe)", () => {
  it("nomi fino a 40 caratteri, regole fino a 80, al massimo 50 parole, colori #rrggbb", () => {
    expect(() => creaCategoria(datiDiProva(), "x".repeat(41), "#be185d", [], ctx)).toThrow("Il nome può avere al massimo 40 caratteri.");
    expect(() => creaCategoria(datiDiProva(), "Palestra", "rosso", [], ctx)).toThrow("Colore non valido.");
    expect(() => creaCategoria(datiDiProva(), "Palestra", "#be185d", Array(51).fill("p"), ctx)).toThrow("Al massimo 50 parole.");
    expect(() => creaCategoria(datiDiProva(), "Palestra", "#be185d", ["x".repeat(81)], ctx)).toThrow("Ogni parola può avere al massimo 80 caratteri.");
    expect(() => aggiungiRegola(datiDiProva(), "x".repeat(81), "Altro", ctx)).toThrow("Il testo della regola può avere al massimo 80 caratteri.");
    const conto = datiDiProva().conti[0].id;
    expect(() => modificaConto(datiDiProva(), conto, { nome: "x".repeat(41) }, ctx)).toThrow("Il nome può avere al massimo 40 caratteri.");
    expect(() => modificaConto(datiDiProva(), conto, { colore: "blu" }, ctx)).toThrow("Colore non valido.");
  });

  it("il colore di un conto non può essere quello di un altro conto, come sul PC", () => {
    const [primo, secondo] = datiDiProva().conti;
    expect(() => modificaConto(datiDiProva(), primo.id, { colore: secondo.colore }, ctx)).toThrow("Questo colore è già di un altro conto.");
  });

  it("le categorie di partenza si ricolorano ma non si rinominano, come sul PC", () => {
    expect(() => modificaCategoria(datiDiProva(), "Altro", { nome: "Varie" }, ctx)).toThrow("Le categorie di partenza si possono ricolorare, non rinominare.");
    expect(modificaCategoria(datiDiProva(), "Altro", { nome: "Altro", colore: "#123456" }, ctx).modifica).toMatchObject({ nuovoNome: "Altro", colore: "#123456" });
  });
});

describe("riapplica (le modifiche non ancora arrivate al PC si rimettono sulla copia nuova)", () => {
  it("rifà la stessa modifica con lo stesso numero; una non più valida si salta", () => {
    const { modifica } = aggiungiRegola(datiDiProva(), "farmacia", "Altro", ctx);
    const dati = riapplica(datiDiProva(), modifica);
    expect(dati.regole.some((r) => r.testo === "farmacia" && r.categoria === "Altro")).toBe(true);
    expect(dati.movimenti.find((m) => m.descrizione === "Farmacia San Marco")?.categoria).toBe("Altro");
    const sbagliata = { ...modifica, categoria: "Categoria sparita" };
    expect(riapplica(datiDiProva(), sbagliata)).toEqual(datiDiProva());
  });
});
