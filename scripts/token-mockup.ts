// Legge le variabili di colore del mockup (.app e .app.scuro) e quelle di src/stile/token.css,
// così un test controlla che l'app usi esattamente i colori approvati.
import { readFileSync } from "node:fs";

export type Token = { chiaro: Record<string, string>; scuro: Record<string, string> };

function leggiBlocchi(testo: string, selettore: RegExp): Record<string, string> {
  const valori: Record<string, string> = {};
  for (const blocco of testo.matchAll(selettore)) {
    for (const [, nome, valore] of blocco[1].matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) valori[nome] = valore.trim();
  }
  return valori;
}

export function leggiTokenCss(testo: string): Token {
  return {
    chiaro: leggiBlocchi(testo, /\.app\s*\{([^}]*)\}/g),
    scuro: leggiBlocchi(testo, /\.app\.scuro\s*\{([^}]*)\}/g),
  };
}

export function leggiTokenMockup(file: string): Token {
  return leggiTokenCss(readFileSync(file, "utf-8"));
}
