// Foglio che sale dal basso con il velo dietro, come nel mockup. Si chiude toccando il velo.
import type { ReactNode } from "react";
import { stile } from "../stile";

const CONTENITORE = "position: absolute; inset: 0; display: flex; flex-direction: column";
const VELO = "flex: 1; border: 0; background: var(--velo); cursor: pointer";
const MANIGLIA = "align-self: center; width: 32px; height: 4px; border-radius: 2px; background: var(--lineC)";

type Props = {
  etichetta: string;
  etichettaVelo?: string;
  chiudi: () => void;
  /** lo stile della sezione, copiato dal mockup (cambia da foglio a foglio) */
  stileFoglio: string;
  livello?: number;
  children: ReactNode;
};

export function Foglio({ etichetta, etichettaVelo = "Chiudi", chiudi, stileFoglio, livello = 5, children }: Props) {
  return (
    <div style={{ ...stile(CONTENITORE), zIndex: livello }}>
      <button type="button" className="velo" aria-label={etichettaVelo} onClick={chiudi} style={stile(VELO)} />
      <section role="dialog" className="foglio" aria-label={etichetta} style={stile(stileFoglio)}>
        {children}
      </section>
    </div>
  );
}

/** La lineetta in cima al foglio. */
export function Maniglia({ conSpazio = false }: { conSpazio?: boolean }) {
  return <span aria-hidden="true" style={{ ...stile(MANIGLIA), ...(conSpazio ? { marginBottom: "8px" } : {}) }} />;
}
