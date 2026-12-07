// Il guscio dell'app, uguale su ogni dispositivo: sblocco, «Blocca dopo», sezione aperta. Dalla misura della finestra
// sceglie il vestito (telefono con la barra in basso, tablet con la barra di lato, una o due colonne). Cambiando
// vestito non si ricarica niente: lo stato delle schermate resta in <Ricordi>.
// I dati del PC si aprono dopo lo sblocco (con la chiave della cassaforte), si riaprono quando l'app torna in primo piano e
// ogni minuto (arrivano copie nuove dal PC), ed escono dalla memoria quando l'app si richiude.
import { useEffect, useRef, useState } from "react";
import { scegliDisposizione } from "../disposizione";
import type { BloccaDopo } from "../porte/preferenze";
import { useFinestra, type Misura } from "./finestra";
import type { Sezione } from "./sezioni";
import { AttesaDati } from "./comuni/AttesaDati";
import { useStatoApp } from "./StatoApp";
import { stile } from "./stile";
import { Tablet } from "./tablet/Tablet";
import { Sblocco } from "./telefono/Sblocco";
import { Telefono } from "./telefono/Telefono";

// quanti millisecondi può restare in sottofondo prima di chiedere di nuovo lo sblocco
const ATTESA: Record<BloccaDopo, number> = { Subito: 0, "1 minuto": 60_000, "5 minuti": 300_000, "15 minuti": 900_000 };

const COLONNA = "position: relative; width: 100%; height: 100%; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box";
const RIGA = "position: relative; width: 100%; height: 100%; display: flex; overflow: hidden; box-sizing: border-box";

type Props = { sezioneIniziale?: Sezione; sbloccatoAllInizio?: boolean; /** misura imposta (test e prova sul PC) */ finestra?: Misura };

export function Portafoglio({ sezioneIniziale = "panoramica", sbloccatoAllInizio = false, finestra }: Props) {
  const { preferenze, cassaforte, orologio, datiPronti, caricamento, apriDati, chiudiDati } = useStatoApp();
  const vera = useFinestra();
  const { larghezza, altezza, verticale } = finestra ?? vera;
  const disposizione = scegliDisposizione(larghezza, altezza, verticale);
  const [sezione, setSezione] = useState<Sezione>(sezioneIniziale);
  const [sbloccato, setSbloccato] = useState(sbloccatoAllInizio);
  const nascostaDa = useRef<number | null>(null);
  const aperto = useRef({ sbloccato, datiPronti });
  aperto.current = { sbloccato, datiPronti };

  // dopo lo sblocco: si apre la copia del PC (una volta; se non riesce si riprova dalla schermata d'attesa)
  useEffect(() => {
    if (sbloccato && !datiPronti && caricamento === null) void apriDati();
  }, [sbloccato, datiPronti, caricamento, apriDati]);

  // ogni minuto, ad app aperta: la copia nuova del PC (se è arrivata)
  useEffect(() => {
    if (!sbloccato || !datiPronti) return;
    const giro = setInterval(() => void apriDati(), 60_000);
    return () => clearInterval(giro);
  }, [sbloccato, datiPronti, apriDati]);

  useEffect(() => {
    const blocca = () => {
      cassaforte.blocca(); // la chiave dei dati esce dalla memoria
      chiudiDati(); // e anche i dati
      setSbloccato(false);
    };
    // «Blocca dopo»: quando l'app torna in primo piano, se è rimasta in sottofondo più del tempo scelto si richiude.
    // Il tempo viene dall'orologio di Android che non si può spostare (elapsedRealtime); un orologio che torna
    // indietro conta comunque come «troppo tempo»: meglio chiuso che aperto.
    const cambia = async () => {
      if (document.visibilityState === "hidden") {
        if (ATTESA[preferenze.bloccaDopo] === 0) blocca();
        nascostaDa.current = await orologio.monotono();
      } else if (nascostaDa.current !== null) {
        const da = nascostaDa.current;
        nascostaDa.current = null;
        const trascorso = (await orologio.monotono()) - da;
        if (trascorso < 0 || trascorso >= ATTESA[preferenze.bloccaDopo]) blocca();
        else if (aperto.current.sbloccato && aperto.current.datiPronti) void apriDati(); // torna in primo piano: copia nuova?
      }
    };
    // se l'orologio non risponde non si sa quanto è passato: si chiude
    const ascolta = () => void cambia().catch(blocca);
    document.addEventListener("visibilitychange", ascolta);
    return () => document.removeEventListener("visibilitychange", ascolta);
  }, [preferenze.bloccaDopo, cassaforte, orologio, chiudiDati, apriDati]);

  const tablet = disposizione.barra === "lato";
  return (
    <div className={`app${preferenze.tema === "scuro" ? " scuro" : ""}`} style={stile(sbloccato && datiPronti && tablet ? RIGA : COLONNA)}>
      {!sbloccato ? (
        <Sblocco grande={tablet} sbloccato={() => setSbloccato(true)} />
      ) : !datiPronti ? (
        <AttesaDati grande={tablet} />
      ) : tablet ? (
        <Tablet sezione={sezione} vai={setSezione} dueColonne={disposizione.dueColonne} />
      ) : (
        <Telefono sezione={sezione} vai={setSezione} />
      )}
    </div>
  );
}
