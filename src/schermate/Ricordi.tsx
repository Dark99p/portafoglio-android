// Stato che sopravvive al cambio di vestito: quando si gira il tablet o si apre il pieghevole, le schermate del
// telefono lasciano il posto a quelle del tablet (e viceversa). Con useRicordato la ricerca, i filtri e il movimento
// aperto restano, perché il valore sta qui e non nella schermata che si smonta.
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

const Contesto = createContext<Map<string, unknown> | null>(null);

export function Ricordi({ children }: { children: ReactNode }) {
  const mappa = useRef(new Map<string, unknown>());
  return <Contesto.Provider value={mappa.current}>{children}</Contesto.Provider>;
}

/** Come useState, ma con una chiave: la stessa chiave nel telefono e nel tablet dà lo stesso valore. */
export function useRicordato<T>(chiave: string, iniziale: T): [T, (valore: T) => void] {
  const mappa = useContext(Contesto);
  const [valore, setValore] = useState<T>(() => (mappa?.has(chiave) ? (mappa.get(chiave) as T) : iniziale));
  const imposta = useCallback(
    (nuovo: T) => {
      mappa?.set(chiave, nuovo);
      setValore(nuovo);
    },
    [mappa, chiave],
  );
  return [valore, imposta];
}
