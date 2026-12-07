// Porta dell'impronta: la implementa il modulo nativo (BiometricPrompt + chiave del Keystore di Android).
// La chiave dei dati chiusa con l'impronta resta nel modulo nativo; qui arriva solo dopo un'impronta riconosciuta.
export type MotivoImpronta = "annullata" | "non-attiva" | "invalidata" | "riavvio" | "non-disponibile" | "errore";
export type FallitaImpronta = { ok: false; motivo: MotivoImpronta; errore: string };

export interface Impronta {
  disponibile(): Promise<boolean>;
  /** Chiede l'impronta e chiude la chiave dei dati con la chiave del Keystore. */
  attiva(chiave: Uint8Array): Promise<{ ok: true } | FallitaImpronta>;
  /** Chiede l'impronta e restituisce la chiave dei dati. */
  apri(): Promise<{ ok: true; chiave: Uint8Array } | FallitaImpronta>;
  disattiva(): Promise<void>;
  /** Dopo la password: da questo avvio del telefono l'impronta vale (dopo un riavvio serve di nuovo la password). */
  ricordaAvvio(): Promise<void>;
}
