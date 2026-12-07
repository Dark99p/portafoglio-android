// Carica i casi calcolati dal motore del PC (scripts/casi_dal_pc.py) per i test di confronto.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Dati, Movimento } from "../src/dominio/tipi.ts";

type Rigo<T> = T & { risultato: unknown };
export type CasiPc = {
  seme: number;
  dati: Dati;
  applicaRegole: { prima: Movimento[]; dopo: Movimento[]; cambiati: number };
  categoriaPer: { descrizione: string; categoria: string | null }[];
  parolaChiave: { descrizione: string; parola: string | null }[];
  settimane: { anno: number; mese: number; settimane: { inizio: string; fine: string }[] }[];
  riepiloghi: Rigo<{ anno: number; mese: number; conto: string | null }>[];
  saldiMensili: Rigo<{ finoA: string }>[];
  conti: Rigo<{ finoA: string }>;
  movimenti: Rigo<{ filtro: Record<string, string | number> }>[];
};

export const casi: CasiPc = JSON.parse(readFileSync(join(import.meta.dirname, "casi-pc.json"), "utf-8"));
