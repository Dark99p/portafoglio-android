import { describe, expect, it } from "vitest";
import { scegliDisposizione } from "./disposizione";

const telefono = { barra: "basso", dueColonne: false };
const unaColonna = { barra: "lato", dueColonne: false };
const dueColonne = { barra: "lato", dueColonne: true };

describe("scegliDisposizione (misure della finestra in dp)", () => {
  it.each([
    ["Samsung S24 Ultra", 384, 832, telefono],
    ["Sony Xperia 21:9", 411, 960, telefono],
    ["telefono piccolo", 360, 640, telefono],
    ["pieghevole chiuso", 390, 844, telefono],
    ["S24 girato in orizzontale", 832, 384, unaColonna],
    ["Xiaomi Pad 7 in verticale", 854, 1280, unaColonna],
    ["Xiaomi Pad 7 in orizzontale", 1280, 854, dueColonne],
    ["tablet in verticale del mockup", 800, 1280, unaColonna],
    ["pieghevole aperto in verticale", 884, 1104, unaColonna],
    ["pieghevole aperto in orizzontale", 1104, 884, dueColonne],
  ])("%s (%i×%i)", (_, larghezza, altezza, attesa) => {
    expect(scegliDisposizione(larghezza, altezza)).toEqual(attesa);
  });

  it("sotto 600 dp di larghezza la barra va in basso, da 600 di lato", () => {
    expect(scegliDisposizione(599, 900).barra).toBe("basso");
    expect(scegliDisposizione(600, 900).barra).toBe("lato");
  });

  it("le due colonne partono da 840 dp, solo in orizzontale", () => {
    expect(scegliDisposizione(839, 700).dueColonne).toBe(false);
    expect(scegliDisposizione(840, 700).dueColonne).toBe(true);
    expect(scegliDisposizione(900, 900).dueColonne).toBe(false);
  });

  it("sotto 480 dp di altezza: barra di lato e una colonna, anche se larga", () => {
    expect(scegliDisposizione(500, 479)).toEqual(unaColonna);
    expect(scegliDisposizione(932, 479)).toEqual(unaColonna);
    expect(scegliDisposizione(932, 480)).toEqual(dueColonne);
  });

  it("il verso lo decide lo schermo intero: pieghevole aperto quasi quadrato (851×882) con la finestra più larga che alta per le barre di sistema", () => {
    expect(scegliDisposizione(851, 800, true)).toEqual(unaColonna);
    expect(scegliDisposizione(882, 770, false)).toEqual(dueColonne);
  });
});
