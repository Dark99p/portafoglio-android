// Schermo vero: lo chiede al modulo nativo PortafoglioNativo (Jetpack WindowManager e FLAG_SECURE).
import type { Schermo } from "../porte/schermo";
import { nativo } from "./nativo";

export const schermoCapacitor: Schermo = {
  informazioni: () => nativo.informazioni(),
  nascondi: (si) => nativo.nascondi({ nascondi: si }),
};
