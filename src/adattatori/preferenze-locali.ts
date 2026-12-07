// Preferenze di questo telefono salvate nella memoria dell'app (WebView). Se la memoria non risponde,
// valgono quelle di partenza. Alla prima apertura il tema è quello del telefono, poi chiaro o scuro.
import type { ArchivioPreferenze, BloccaDopo, Preferenze } from "../porte/preferenze";

const CHIAVE = "portafoglio-preferenze";
const BLOCCA: BloccaDopo[] = ["Subito", "1 minuto", "5 minuti", "15 minuti"];

function temaDelTelefono(): "chiaro" | "scuro" {
  try {
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "scuro" : "chiaro";
  } catch {
    return "chiaro";
  }
}

export function preferenzeDiPartenza(): Preferenze {
  return { tema: temaDelTelefono(), impronta: true, nascondiNelleRecenti: true, bloccaDopo: "1 minuto" };
}

export const preferenzeLocali: ArchivioPreferenze = {
  leggi() {
    const partenza = preferenzeDiPartenza();
    try {
      const salvate = JSON.parse(localStorage.getItem(CHIAVE) ?? "null") as Partial<Preferenze> | null;
      if (!salvate || typeof salvate !== "object") return partenza;
      return {
        tema: salvate.tema === "scuro" || salvate.tema === "chiaro" ? salvate.tema : partenza.tema,
        impronta: typeof salvate.impronta === "boolean" ? salvate.impronta : partenza.impronta,
        nascondiNelleRecenti: typeof salvate.nascondiNelleRecenti === "boolean" ? salvate.nascondiNelleRecenti : partenza.nascondiNelleRecenti,
        bloccaDopo: BLOCCA.includes(salvate.bloccaDopo as BloccaDopo) ? (salvate.bloccaDopo as BloccaDopo) : partenza.bloccaDopo,
      };
    } catch {
      return partenza;
    }
  },
  scrivi(preferenze) {
    try {
      localStorage.setItem(CHIAVE, JSON.stringify(preferenze));
    } catch {
      // senza memoria vale solo finché l'app resta aperta
    }
  },
};
