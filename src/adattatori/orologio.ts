// Orologi. Sul telefono il monotono viene da Android (elapsedRealtime: non si sposta cambiando l'ora e conta anche
// mentre il telefono dorme). Sul PC (banco di prova) e nei test si usa l'ora del computer: lì non serve di più.
import type { Orologio } from "../porte/orologio";
import { nativo } from "./nativo";

export const orologioCapacitor: Orologio = {
  ora: () => Date.now(),
  monotono: async () => (await nativo.orologio()).monotono,
};

export const orologioWeb: Orologio = {
  ora: () => Date.now(),
  monotono: async () => Date.now(),
};
