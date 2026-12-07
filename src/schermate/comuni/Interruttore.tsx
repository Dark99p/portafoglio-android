// Interruttore acceso/spento del mockup (52×32, pomello da 24).
import { stile } from "../stile";

const ACCESO = "flex-shrink: 0; width: 52px; height: 32px; border-radius: 16px; padding: 4px; cursor: pointer; display: flex; box-sizing: border-box; background: var(--chipOn); border: 0; justify-content: flex-end";
const SPENTO = "flex-shrink: 0; width: 52px; height: 32px; border-radius: 16px; padding: 4px; cursor: pointer; display: flex; box-sizing: border-box; background: var(--chip); border: 2px solid var(--lineC); justify-content: flex-start";
const POMELLO_ACCESO = "width: 24px; height: 24px; border-radius: 50%; background: var(--chipOnInk)";
const POMELLO_SPENTO = "width: 24px; height: 24px; border-radius: 50%; background: var(--lineC)";

type Props = { acceso: boolean; etichetta: string; cambia: () => void };

export function Interruttore({ acceso, etichetta, cambia }: Props) {
  return (
    <button type="button" role="switch" aria-checked={acceso} aria-label={etichetta} onClick={cambia} style={stile(acceso ? ACCESO : SPENTO)}>
      <span style={stile(acceso ? POMELLO_ACCESO : POMELLO_SPENTO)} />
    </button>
  );
}
