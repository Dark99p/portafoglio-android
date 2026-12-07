// Archivio di prova (banco sul PC, foto di confronto, test): i dati inventati del mockup, senza chiave e senza cartella.
import type { Archivio } from "../porte/archivio";
import { istantaneaDiProva } from "./dati-prova";

export const archivioDiProva: Archivio = {
  carica: async () => ({ ok: true, istantanea: istantaneaDiProva(), inAttesa: [], modificheIllegibili: false }),
  invia: async () => {},
};
