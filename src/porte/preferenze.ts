// Porta per le preferenze di questo telefono (non vanno al PC).
export type Tema = "chiaro" | "scuro";
export type BloccaDopo = "Subito" | "1 minuto" | "5 minuti" | "15 minuti";

export type Preferenze = {
  tema: Tema;
  impronta: boolean;
  nascondiNelleRecenti: boolean;
  bloccaDopo: BloccaDopo;
};

export interface ArchivioPreferenze {
  leggi(): Preferenze;
  scrivi(preferenze: Preferenze): void;
}
