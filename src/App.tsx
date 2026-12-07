// Punto di montaggio: apre l'app con gli adattatori scelti in main.tsx (telefono) o nel banco di prova (PC).
import type { Archivio } from "./porte/archivio";
import type { SceltaCartella } from "./porte/cartella";
import type { LettoreQr } from "./porte/fotocamera";
import type { Cassaforte } from "./porte/cassaforte";
import type { Orologio } from "./porte/orologio";
import type { Schermo } from "./porte/schermo";
import type { ArchivioPreferenze } from "./porte/preferenze";
import type { Misura } from "./schermate/finestra";
import { Portafoglio } from "./schermate/Portafoglio";
import type { Sezione } from "./schermate/sezioni";
import { StatoApp } from "./schermate/StatoApp";

type Props = {
  archivio: Archivio;
  preferenze: ArchivioPreferenze;
  cassaforte?: Cassaforte;
  orologio?: Orologio;
  schermo?: Schermo;
  improntaAutomatica?: boolean;
  sceltaCartella?: SceltaCartella;
  lettoreQr?: LettoreQr;
  sezioneIniziale?: Sezione;
  sbloccatoAllInizio?: boolean;
  finestra?: Misura;
};

export default function App({ archivio, preferenze, cassaforte, orologio, schermo, improntaAutomatica, sceltaCartella, lettoreQr, sezioneIniziale, sbloccatoAllInizio, finestra }: Props) {
  // i dati arrivano dall'archivio dopo lo sblocco (sul telefono: la copia cifrata del PC nella cartella condivisa)
  return (
    <StatoApp archivio={archivio} preferenze={preferenze} cassaforte={cassaforte} orologio={orologio} schermo={schermo} improntaAutomatica={improntaAutomatica} sceltaCartella={sceltaCartella} lettoreQr={lettoreQr}>
      <Portafoglio sezioneIniziale={sezioneIniziale} sbloccatoAllInizio={sbloccatoAllInizio} finestra={finestra} />
    </StatoApp>
  );
}
