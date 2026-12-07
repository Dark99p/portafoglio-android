// Porta per sbloccare l'app e cambiare la password del telefono. La implementa il caso d'uso casi-uso/cassaforte.ts
// (Argon2id per la password, BiometricPrompt + Keystore per l'impronta); nel banco di prova sul PC quella di prova.
export type EsitoSblocco = { ok: true } | { ok: false; errore: string };
export type StatoCassaforte = "nuova" | "chiusa" | "aperta";

export interface Cassaforte {
  stato(): Promise<StatoCassaforte>;
  /** Prima apertura: sceglie la password e apre. «chiave» è quella del codice di abbinamento del PC (fase A8). */
  crea(password: string, ripetuta: string, chiave?: Uint8Array): Promise<EsitoSblocco>;
  /** Il PC ha creato una chiave nuova (riabbinato): con la password giusta la cassaforte tiene quella nuova. */
  riabbina(password: string, chiave: Uint8Array): Promise<EsitoSblocco>;
  sblocca(password: string): Promise<EsitoSblocco>;
  sbloccaConImpronta(): Promise<EsitoSblocco>;
  cambiaPassword(attuale: string, nuova: string): Promise<EsitoSblocco>;
  /** Solo ad app aperta: chiede l'impronta e da allora la si può usare per sbloccare. */
  attivaImpronta(): Promise<EsitoSblocco>;
  disattivaImpronta(): Promise<void>;
  improntaAttiva(): Promise<boolean>;
  /** Richiude: la chiave dei dati esce dalla memoria. */
  blocca(): void;
  /** La chiave dei dati, solo ad app aperta (serve dalla fase A8 per aprire la copia del PC). */
  chiaveDati(): Uint8Array | null;
}

/** Le regole della password nuova, uguali al PC: almeno 12 caratteri, con lettere, numeri e simboli. */
export function controllaPasswordNuova(nuova: string, ripetuta: string): string | null {
  if (nuova.length < 12) return "La password deve avere almeno 12 caratteri.";
  if (!/\p{L}/u.test(nuova) || !/\d/.test(nuova) || !/[^\p{L}\d]/u.test(nuova)) return "Usa lettere, numeri e simboli.";
  if (nuova !== ripetuta) return "Le due password nuove non sono uguali.";
  return null;
}
