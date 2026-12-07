// Porta chiesta dall'app: la copia dei dati che arriva dal PC (cifrata, nella cartella condivisa) e le modifiche fatte qui,
// che tornano al PC. Senza chiave (app bloccata) non si legge niente.
import type { Modifica } from "../dominio/modifica";
import type { Dati } from "../dominio/tipi";

export type Istantanea = {
  dati: Dati;
  oggi: string; // "AAAA-MM-GG": il giorno della copia
  copiaDelPc: string; // "AAAA-MM-GGTHH:MM"
  bancheAggiornate: string | null; // quando il PC ha scaricato dalle banche
  report: { settimanaFinoAl: string; nota: string }[];
  copieDiSicurezza: { quando: string; peso: string }[];
  email: { casella: string; ultimaLettura: string; ordiniDelMese: number }[];
  /** i numeri delle modifiche del telefono che il PC ha già applicato */
  applicate?: string[];
  /** il numero della copia: sale sempre, una copia con un numero più basso di una già vista è vecchia */
  numero?: number;
};

export type MotivoCarica = "vuota" | "chiave" | "rovinata" | "vecchia" | "cartella";
export type EsitoCarica =
  | { ok: true; istantanea: Istantanea; inAttesa: Modifica[]; /** il file delle modifiche del telefono c'è ma non si apre */ modificheIllegibili: boolean }
  | { ok: false; motivo: MotivoCarica; errore: string };

/** Il numero della copia più recente già vista da questo telefono (non è un segreto: serve a riconoscere le copie vecchie). */
export interface RicordoCopia {
  leggi(): Promise<number>;
  scrivi(numero: number): Promise<void>;
}

export interface Archivio {
  /** La copia del PC con sopra le modifiche del telefono non ancora applicate dal PC («inAttesa»). */
  carica(chiave: Uint8Array | null): Promise<EsitoCarica>;
  /** Scrive per il PC le modifiche fatte qui e non ancora applicate. */
  invia(chiave: Uint8Array | null, coda: Modifica[]): Promise<void>;
}
