// Tipi dei dati che arrivano dal PC. Importi sempre in centesimi interi; date "AAAA-MM-GG".

export type Conto = {
  id: string;
  banca: string;
  nome: string;
  tipo: string;
  colore: string;
  saldoIniziale: number;
  risparmio: boolean;
  collegato?: boolean; // collegato alla banca sul PC
  nota?: string; // per esempio «Collegato · consenso fino al 23 apr 2027», scritta dal PC
};

export type Movimento = {
  impronta: string;
  conto: string;
  data: string;
  descrizione: string;
  nota: string;
  importo: number;
  categoria: string | null; // null = «Da controllare»
  categoriaManuale: boolean;
};

export type Regola = { testo: string; categoria: string; origine?: string };
export type Categoria = { nome: string; colore: string; predefinita?: boolean };

export type Dati = {
  conti: Conto[];
  movimenti: Movimento[];
  regole: Regola[];
  categorie: Categoria[];
};

export const TRASFERIMENTO = "Trasferimento tra conti";
export const DA_CONTROLLARE = "Da controllare";
export const COLORE_DA_CONTROLLARE = "#64748b";
