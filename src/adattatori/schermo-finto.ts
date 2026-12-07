// Schermo finto per la prova sul PC e per i test: si possono cambiare i valori, «nascondi» si ricorda soltanto.
import type { InformazioniSchermo, Schermo } from "../porte/schermo";

export function creaSchermoFinto(iniziali: InformazioniSchermo = { pieghevole: false, piega: "nessuna" }) {
  let attuali = iniziali;
  const stato = { nascosto: false };
  return {
    informazioni: async (): Promise<InformazioniSchermo> => attuali,
    nascondi: async (si: boolean) => {
      stato.nascosto = si;
    },
    imposta(nuove: InformazioniSchermo) {
      attuali = nuove;
    },
    stato,
  } satisfies Schermo & { imposta(nuove: InformazioniSchermo): void; stato: { nascosto: boolean } };
}
