// Porta della cartella condivisa con il PC (nella fase A9 quella di Syncthing-Fork, scelta con il selettore di Android).
// Ogni file ha un solo autore: dal-pc.portafoglio (lo scrive il PC) e dal-telefono-<dispositivo>.portafoglio (ogni
// telefono o tablet il suo).
export interface Cartella {
  /** Il testo del file, oppure null se non c'è. */
  leggi(nome: string): Promise<string | null>;
  scrivi(nome: string, testo: string): Promise<void>;
}

/** La scelta della cartella sul telefono (selettore di Android): una volta sola, il permesso resta. */
export interface SceltaCartella {
  stato(): Promise<{ scelta: boolean; nome: string | null }>;
  scegli(): Promise<{ ok: boolean; nome?: string; errore?: string }>;
}
