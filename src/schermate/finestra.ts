// La misura della finestra. Nella WebView di Android innerWidth e innerHeight sono già in dp (pixel CSS), e quando
// si gira il dispositivo o si apre il pieghevole arriva «resize»: l'app cambia vestito senza ricaricarsi.
// Il verso viene dallo schermo intero (screen), perché la finestra perde l'altezza delle barre di sistema.
// La tastiera di Android rimpicciolisce la finestra: mentre si scrive in un campo l'altezza che cala non conta,
// altrimenti il telefono in verticale scenderebbe sotto i 480 dp, passerebbe alla barra laterale e chiuderebbe il foglio
// aperto (trovato sull'emulatore nella fase A9).
import { useEffect, useState } from "react";

export type Misura = { larghezza: number; altezza: number; verticale?: boolean };

const leggi = (): Misura => ({ larghezza: window.innerWidth, altezza: window.innerHeight, verticale: window.screen.height >= window.screen.width });

const scrivendo = (): boolean => {
  const attivo = document.activeElement;
  return attivo instanceof HTMLInputElement || attivo instanceof HTMLTextAreaElement || attivo instanceof HTMLSelectElement;
};

/** La misura da usare dopo un «resize»: uguale a prima se è solo la tastiera che si è aperta. */
export function misuraNuova(prima: Misura, letta: Misura, tastiera: boolean): Misura {
  const soloAltezzaCalata = letta.larghezza === prima.larghezza && letta.verticale === prima.verticale && letta.altezza < prima.altezza;
  return tastiera && soloAltezzaCalata ? prima : letta;
}

export function useFinestra(): Misura {
  const [misura, setMisura] = useState(leggi);
  useEffect(() => {
    const cambia = () => setMisura((prima) => misuraNuova(prima, leggi(), scrivendo()));
    window.addEventListener("resize", cambia);
    screen.orientation?.addEventListener?.("change", cambia);
    return () => {
      window.removeEventListener("resize", cambia);
      screen.orientation?.removeEventListener?.("change", cambia);
    };
  }, []);
  return misura;
}
