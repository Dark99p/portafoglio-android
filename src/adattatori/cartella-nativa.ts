// La cartella condivisa con il PC sul telefono vero: quella di Syncthing-Fork, scelta una volta con il selettore di
// Android (Storage Access Framework, modulo nativo Cartella.java). Il permesso resta anche dopo il riavvio.
import type { Cartella, SceltaCartella } from "../porte/cartella";
import { nativo } from "./nativo";

export const cartellaNativa: Cartella = {
  leggi: async (nome) => (await nativo.leggiFile({ nome })).testo,
  scrivi: (nome, testo) => nativo.scriviFile({ nome, testo }),
};

export const sceltaCartellaNativa: SceltaCartella = {
  stato: () => nativo.statoCartella(),
  scegli: () => nativo.scegliCartella(),
};
