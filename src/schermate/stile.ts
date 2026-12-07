// Gli stili del mockup sono testo CSS ("display: flex; gap: 8px"): qui diventano l'oggetto che vuole React,
// così le schermate li copiano dal mockup parola per parola, senza riscriverli a mano.
import type { CSSProperties } from "react";

const memoria = new Map<string, CSSProperties>();

function nomeReact(proprieta: string): string {
  if (proprieta.startsWith("--")) return proprieta; // variabile CSS: resta com'è
  return proprieta
    .replace(/^-(webkit|moz|ms)-/, (_, p: string) => `${p.charAt(0).toUpperCase()}${p.slice(1)}-`)
    .replace(/-([a-z])/g, (_, l: string) => l.toUpperCase());
}

/** Divide sui «;» che non stanno dentro parentesi (url(a;b), rgba(…) restano interi). */
function dichiarazioni(css: string): string[] {
  const parti: string[] = [];
  let profondita = 0;
  let inizio = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === "(") profondita++;
    else if (c === ")") profondita = Math.max(0, profondita - 1);
    else if (c === ";" && profondita === 0) {
      parti.push(css.slice(inizio, i));
      inizio = i + 1;
    }
  }
  parti.push(css.slice(inizio));
  return parti;
}

export function stile(css: string): CSSProperties {
  const pronto = memoria.get(css);
  if (pronto) return pronto;
  const oggetto: Record<string, string> = {};
  for (const parte of dichiarazioni(css)) {
    const duePunti = parte.indexOf(":");
    if (duePunti < 0) continue;
    const proprieta = parte.slice(0, duePunti).trim();
    const valore = parte.slice(duePunti + 1).trim();
    if (proprieta && valore) oggetto[nomeReact(proprieta)] = valore;
  }
  const risultato = oggetto as CSSProperties;
  memoria.set(css, risultato);
  return risultato;
}
