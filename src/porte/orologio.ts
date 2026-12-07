// Porta dell'orologio. «ora» è l'ora del telefono (si può spostare); «monotono» conta i millisecondi dall'accensione
// (elapsedRealtime di Android) e non si può spostare: serve per «Blocca dopo» e per l'attesa dei tentativi.
export interface Orologio {
  ora(): number;
  monotono(): Promise<number>;
}
