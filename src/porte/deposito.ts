// Porta del deposito della cassaforte: un solo testo JSON (le buste, i tentativi). Niente segreti in chiaro.
export interface Deposito {
  leggi(): Promise<string | null>;
  scrivi(testo: string): Promise<void>;
}
