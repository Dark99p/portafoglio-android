// Lo stato condiviso dell'app: la copia dal PC, i dati del telefono con le modifiche fatte qui, la coda
// delle modifiche per il PC e le preferenze. Le schermate lo leggono con useStatoApp().
// Con un archivio (sul telefono: la cartella condivisa con il PC) i dati arrivano solo dopo lo sblocco (apriDati) ed
// escono dalla memoria quando l'app si richiude (chiudiDati). Ogni modifica va subito nel file per il PC.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ErroreModifica, riapplica, type Contesto, type Modifica } from "../casi-uso/modifiche";
import type { Dati } from "../dominio/tipi";
import { creaCassaforteDiProva } from "../adattatori/cassaforte-prova";
import { orologioWeb } from "../adattatori/orologio";
import { creaSchermoFinto } from "../adattatori/schermo-finto";
import type { Archivio, Istantanea, MotivoCarica } from "../porte/archivio";
import type { SceltaCartella } from "../porte/cartella";
import type { LettoreQr } from "../porte/fotocamera";
import type { Cassaforte } from "../porte/cassaforte";
import type { Orologio } from "../porte/orologio";
import type { ArchivioPreferenze, Preferenze } from "../porte/preferenze";
import type { Schermo } from "../porte/schermo";
import { Ricordi } from "./Ricordi";

type Esito<E> = { ok: true; valore: E } | { ok: false; errore: string };
export type Caricamento = null | { stato: "in corso" } | { stato: "errore"; motivo: MotivoCarica; errore: string };

type Valore = {
  istantanea: Istantanea;
  dati: Dati;
  coda: Modifica[];
  esegui<E extends object>(azione: (dati: Dati, ctx: Contesto) => { dati: Dati; modifica: Modifica } & E): Esito<E>;
  preferenze: Preferenze;
  cambiaPreferenze(cambi: Partial<Preferenze>): void;
  cassaforte: Cassaforte;
  orologio: Orologio;
  schermo: Schermo;
  /** sul telefono vero la richiesta dell'impronta di Android parte da sola all'apertura dello sblocco */
  improntaAutomatica: boolean;
  /** i dati ci sono (dopo lo sblocco, o subito nei test e nel banco di prova) */
  datiPronti: boolean;
  caricamento: Caricamento;
  /** legge la copia del PC con la chiave della cassaforte (dopo lo sblocco, e per aggiornare) */
  apriDati(): Promise<void>;
  /** i dati escono dalla memoria (quando l'app si richiude) */
  chiudiDati(): void;
  /** sul telefono vero: la cartella di Syncthing scelta con il selettore di Android (null nel banco e nei test) */
  sceltaCartella: SceltaCartella | null;
  /** sul telefono vero: legge il QR del PC con la fotocamera (null nel banco e nei test) */
  lettoreQr: LettoreQr | null;
};

const ContestoApp = createContext<Valore | null>(null);

const VUOTA: Istantanea = { dati: { conti: [], movimenti: [], regole: [], categorie: [] }, oggi: "2000-01-01", copiaDelPc: "", bancheAggiornate: null, report: [], copieDiSicurezza: [], email: [] };

const due = (n: number) => String(n).padStart(2, "0");
const contestoVero: Contesto = {
  nuovoId: () => crypto.randomUUID(),
  ora: () => {
    const d = new Date();
    return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}T${due(d.getHours())}:${due(d.getMinutes())}`;
  },
};

type Props = {
  /** dati già pronti (test, schermate di prova); altrimenti arrivano dall'archivio dopo lo sblocco */
  istantanea?: Istantanea;
  archivio?: Archivio;
  preferenze: ArchivioPreferenze;
  cassaforte?: Cassaforte;
  orologio?: Orologio;
  schermo?: Schermo;
  improntaAutomatica?: boolean;
  sceltaCartella?: SceltaCartella;
  lettoreQr?: LettoreQr;
  children: ReactNode;
};

export function StatoApp({ istantanea: iniziale, archivio, preferenze: archivioPreferenze, cassaforte: cassaforteData, orologio = orologioWeb, schermo: schermoDato, improntaAutomatica = false, sceltaCartella, lettoreQr, children }: Props) {
  // senza cassaforte (test, prova) si usa quella di prova
  const [cassaforte] = useState(() => cassaforteData ?? creaCassaforteDiProva());
  const [schermo] = useState(() => schermoDato ?? creaSchermoFinto());
  const [istantanea, setIstantanea] = useState<Istantanea | null>(iniziale ?? null);
  const [dati, setDati] = useState<Dati>(iniziale?.dati ?? VUOTA.dati);
  const [coda, setCoda] = useState<Modifica[]>([]);
  const [caricamento, setCaricamento] = useState<Caricamento>(null);
  const [preferenze, setPreferenze] = useState(() => archivioPreferenze.leggi());
  const codaAttuale = useRef<Modifica[]>([]);
  codaAttuale.current = coda;

  const invia = useCallback((nuovaCoda: Modifica[]) => {
    // scritta subito: se la cartella non risponde la coda resta in memoria e si riscrive alla modifica dopo
    if (archivio) void archivio.invia(cassaforte.chiaveDati(), nuovaCoda).catch(() => undefined);
  }, [archivio, cassaforte]);

  const esegui = useCallback(
    <E extends object>(azione: (d: Dati, ctx: Contesto) => { dati: Dati; modifica: Modifica } & E): Esito<E> => {
      try {
        const { dati: nuovi, modifica, ...resto } = azione(dati, contestoVero);
        const nuovaCoda = [...coda, modifica];
        setDati(nuovi);
        setCoda(nuovaCoda);
        invia(nuovaCoda);
        return { ok: true, valore: resto as unknown as E };
      } catch (e) {
        if (e instanceof ErroreModifica) return { ok: false, errore: e.message };
        throw e;
      }
    },
    [dati, coda, invia],
  );

  const apriDati = useCallback(async () => {
    if (!archivio) return;
    setCaricamento({ stato: "in corso" });
    const esito = await archivio.carica(cassaforte.chiaveDati()).catch(() => ({ ok: false as const, motivo: "cartella" as const, errore: "Non riesco ad aprire la copia del PC: riprova." }));
    if (!esito.ok) {
      setCaricamento({ stato: "errore", motivo: esito.motivo, errore: esito.errore });
      return;
    }
    // le modifiche fatte qui e non ancora nel file (scrittura a metà) si tengono e si rimettono sopra
    const applicate = new Set(esito.istantanea.applicate ?? []);
    const nelFile = new Set(esito.inAttesa.map((m) => m.id));
    const inPiu = codaAttuale.current.filter((m) => !applicate.has(m.id) && !nelFile.has(m.id));
    const nuovaCoda = [...esito.inAttesa, ...inPiu];
    setIstantanea(esito.istantanea);
    setDati(inPiu.reduce(riapplica, esito.istantanea.dati));
    setCoda(nuovaCoda);
    setCaricamento(null);
    if (inPiu.length || esito.modificheIllegibili) invia(nuovaCoda);
  }, [archivio, cassaforte, invia]);

  const chiudiDati = useCallback(() => {
    if (!archivio) return;
    setIstantanea(null);
    setDati(VUOTA.dati);
    setCoda([]);
    setCaricamento(null);
  }, [archivio]);

  const cambiaPreferenze = useCallback(
    (cambi: Partial<Preferenze>) => {
      setPreferenze((p) => {
        const nuove = { ...p, ...cambi };
        archivioPreferenze.scrivi(nuove);
        return nuove;
      });
    },
    [archivioPreferenze],
  );

  // all'avvio: l'interruttore dell'impronta segue la cassaforte (è lei a sapere se l'impronta è attiva) e lo schermo
  // si nasconde se lo dicono le preferenze
  useEffect(() => {
    let attivo = true;
    void cassaforte.improntaAttiva().then((si) => {
      if (attivo && si !== archivioPreferenze.leggi().impronta) cambiaPreferenze({ impronta: si });
    });
    void schermo.nascondi(archivioPreferenze.leggi().nascondiNelleRecenti);
    return () => {
      attivo = false;
    };
  }, [cassaforte, schermo, archivioPreferenze, cambiaPreferenze]);

  const valore = useMemo(
    () => ({
      istantanea: istantanea ?? VUOTA, dati, coda, esegui, preferenze, cambiaPreferenze, cassaforte, orologio, schermo, improntaAutomatica,
      datiPronti: istantanea !== null, caricamento, apriDati, chiudiDati, sceltaCartella: sceltaCartella ?? null, lettoreQr: lettoreQr ?? null,
    }),
    [istantanea, dati, coda, esegui, preferenze, cambiaPreferenze, cassaforte, orologio, schermo, improntaAutomatica, caricamento, apriDati, chiudiDati, sceltaCartella, lettoreQr],
  );
  return (
    <ContestoApp.Provider value={valore}>
      <Ricordi>{children}</Ricordi>
    </ContestoApp.Provider>
  );
}

export function useStatoApp(): Valore {
  const valore = useContext(ContestoApp);
  if (!valore) throw new Error("useStatoApp va usato dentro <StatoApp>");
  return valore;
}
