// Porta chiesta dalla disposizione e dalla sicurezza: com'è fatto lo schermo e se va nascosto.
// piega: "nessuna" (non pieghevole o chiuso), "piatta" (aperto), "mezza" (aperto a libro o a tavolino).
export type InformazioniSchermo = { pieghevole: boolean; piega: "nessuna" | "piatta" | "mezza" };

export interface Schermo {
  informazioni(): Promise<InformazioniSchermo>;
  /** «Nascondi nelle app recenti»: niente anteprima né screenshot (FLAG_SECURE di Android). */
  nascondi(si: boolean): Promise<void>;
}
