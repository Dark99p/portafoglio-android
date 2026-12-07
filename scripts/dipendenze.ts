// Regola delle dipendenze (Clean Architecture): le regole dei soldi non dipendono da React, Android o Syncthing.
// Legge gli import di ogni file in src/ e restituisce le violazioni, per esempio "dominio/x.ts importa react".
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, posix, relative, sep } from "node:path";

const STRATI = ["dominio", "porte", "casi-uso", "adattatori", "schermate", "disposizione"] as const;
type Strato = (typeof STRATI)[number];

// verso quali strati può puntare ciascuno strato (oltre a sé stesso)
const PERMESSI: Record<Strato, readonly Strato[] | "tutti"> = {
  dominio: [],
  porte: ["dominio"],
  "casi-uso": ["dominio", "porte"],
  adattatori: "tutti",
  schermate: "tutti",
  disposizione: "tutti",
};
// librerie esterne ammesse solo nei dettagli; dominio, porte e casi d'uso non ne usano nessuna
const STRATI_CON_LIBRERIE: readonly Strato[] = ["adattatori", "schermate", "disposizione"];

const IMPORT = /(?:import|export)\s[^"']*?from\s*["']([^"']+)["']|import\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;

function fileSorgenti(cartella: string): string[] {
  return readdirSync(cartella).flatMap((nome) => {
    const percorso = join(cartella, nome);
    if (statSync(percorso).isDirectory()) return nome === "node_modules" ? [] : fileSorgenti(percorso);
    return /\.(ts|tsx)$/.test(nome) && !/\.test\.(ts|tsx)$/.test(nome) ? [percorso] : [];
  });
}

function stratoDi(percorsoRelativo: string): Strato | null {
  const primo = percorsoRelativo.split("/")[0];
  return (STRATI as readonly string[]).includes(primo) ? (primo as Strato) : null;
}

export function controllaDipendenze(cartellaSrc: string): string[] {
  const violazioni: string[] = [];
  for (const file of fileSorgenti(cartellaSrc)) {
    const nome = relative(cartellaSrc, file).split(sep).join("/");
    const strato = stratoDi(nome);
    if (!strato) continue; // App.tsx, main.tsx: punto di montaggio, può usare tutto
    for (const corrispondenza of readFileSync(file, "utf-8").matchAll(IMPORT)) {
      const destinazione = corrispondenza[1] ?? corrispondenza[2] ?? corrispondenza[3];
      if (destinazione.startsWith(".")) {
        const risolto = posix.normalize(posix.join(posix.dirname(nome), destinazione));
        const stratoDestinazione = stratoDi(risolto);
        const permessi = PERMESSI[strato];
        const ammesso = stratoDestinazione === strato || permessi === "tutti" || (stratoDestinazione !== null && permessi.includes(stratoDestinazione));
        if (!ammesso) violazioni.push(`${nome} importa ${risolto}`);
      } else if (!STRATI_CON_LIBRERIE.includes(strato)) {
        violazioni.push(`${nome} importa ${destinazione}`);
      }
    }
  }
  return violazioni.sort();
}
