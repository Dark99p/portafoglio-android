// Cartella finta, in memoria: per i test e per la prova prima della fase A9 (cartella vera di Syncthing).
import type { Cartella } from "../porte/cartella";

export function creaCartellaInMemoria(iniziali: Record<string, string> = {}) {
  const file = new Map(Object.entries(iniziali));
  return {
    leggi: async (nome: string) => file.get(nome) ?? null,
    scrivi: async (nome: string, testo: string) => void file.set(nome, testo),
    file,
  } satisfies Cartella & { file: Map<string, string> };
}
