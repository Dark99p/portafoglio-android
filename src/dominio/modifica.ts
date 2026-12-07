// Una modifica fatta sul telefono: va al PC (che la applica una volta sola, in ordine di «quando») nel file
// dal-telefono.portafoglio. Il formato è lo stesso che legge telefono.py del PC.
type Base = { id: string; quando: string };

export type Modifica = Base &
  (
    | { tipo: "categoriaMovimento"; impronta: string; categoria: string | null; creaRegola: boolean }
    | { tipo: "aggiungiRegola"; testo: string; categoria: string }
    | { tipo: "eliminaRegola"; testo: string; categoria: string }
    | { tipo: "creaCategoria"; nome: string; colore: string; parole: string[] }
    | { tipo: "modificaCategoria"; nome: string; nuovoNome: string; colore: string }
    | { tipo: "eliminaCategoria"; nome: string }
    | { tipo: "conto"; conto: string; nome: string; colore: string; risparmio: boolean }
    | { tipo: "aggiornamento" }
    | { tipo: "leggiEmail" }
  );
