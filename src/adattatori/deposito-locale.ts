// Deposito della cassaforte nella memoria della WebView (localStorage), cioè nei dati privati dell'app: esclusi dai
// backup di Android (allowBackup=false e regole di estrazione). Contiene solo buste cifrate e i tentativi.
import type { Deposito } from "../porte/deposito";

const CHIAVE = "portafoglio-cassaforte";

export const depositoLocale: Deposito = {
  leggi: async () => localStorage.getItem(CHIAVE),
  scrivi: async (testo) => localStorage.setItem(CHIAVE, testo),
};
