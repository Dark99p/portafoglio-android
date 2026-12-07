// Porta della cifratura: Argon2id per ricavare una chiave dal segreto, AES-GCM per chiudere la chiave dei dati.
// Le buste hanno lo stesso formato JSON del PC (cassaforte.py): sale, argon2, nonce, cifrato, tutto in base64.
export type ParametriArgon2 = { time_cost: number; memory_cost: number; parallelism: number };
export type Busta = { sale: string; argon2: ParametriArgon2; nonce: string; cifrato: string };
/** File della cartella condivisa con il PC (dal-pc / dal-telefono): stesso formato di telefono.py. */
export type FileCifrato = { versione: 1; nonce: string; cifrato: string };

/** Il segreto non apre la busta, oppure la busta è rovinata: per chi la apre è lo stesso. */
export class ChiaveSbagliata extends Error {
  constructor() {
    super("Password sbagliata.");
    this.name = "ChiaveSbagliata";
  }
}

export interface Cifratura {
  casuali(quanti: number): Uint8Array;
  chiudiConSegreto(segreto: string, dati: Uint8Array, tipo: string, parametri: ParametriArgon2): Promise<Busta>;
  /** Restituisce i dati, oppure lancia ChiaveSbagliata. */
  apriConSegreto(segreto: string, busta: Busta, tipo: string): Promise<Uint8Array>;
  /** Chiude un testo con la chiave di sincronizzazione (AES-256-GCM, dato associato = tipo). */
  chiudiTesto(chiave: Uint8Array, testo: string, tipo: string): Promise<FileCifrato>;
  /** Restituisce il testo, oppure lancia ChiaveSbagliata (altra chiave, altro tipo, file rovinato). */
  apriTesto(chiave: Uint8Array, file: unknown, tipo: string): Promise<string>;
}
