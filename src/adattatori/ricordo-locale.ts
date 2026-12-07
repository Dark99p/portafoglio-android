// Il numero dell'ultima copia del PC già vista, nella memoria dell'app (non è un segreto). Serve a rifiutare una copia
// vecchia rimessa nella cartella. Se la memoria non risponde vale 0: si accetta la copia (meglio che restare bloccati).
import type { RicordoCopia } from "../porte/archivio";

const CHIAVE = "portafoglio-copia-numero";

export const ricordoLocale: RicordoCopia = {
  leggi: async () => {
    try {
      const n = Number(localStorage.getItem(CHIAVE) ?? "0");
      return Number.isSafeInteger(n) ? n : 0;
    } catch {
      return 0;
    }
  },
  scrivi: async (numero) => {
    try {
      localStorage.setItem(CHIAVE, String(numero));
    } catch {
      // senza memoria vale finché l'app resta aperta
    }
  },
};
