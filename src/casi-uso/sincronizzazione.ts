// Sincronizzazione con il PC dalla cartella condivisa (fase A8; nella fase A9 la cartella è quella di Syncthing-Fork).
// - dal-pc.portafoglio: la copia del PC, chiusa con la chiave di sincronizzazione (dato associato «dal-pc»);
// - dal-telefono-<dispositivo>.portafoglio: le modifiche fatte qui e non ancora applicate dal PC (dato associato
//   «dal-telefono»); ogni dispositivo ha il suo file, così ogni file ha un solo autore (niente conflitti di Syncthing).
// La chiave arriva una volta sola con il codice di abbinamento ed è la chiave dei dati della cassaforte del telefono.
// Le modifiche già inviate e non ancora nella copia del PC si rimettono sopra la copia (riapplica), così non spariscono.
// Ogni copia ha un numero che sale sempre: una copia con un numero più basso di una già vista (qualcuno che può scrivere
// nella cartella l'ha rimessa) viene rifiutata (revisione di sicurezza A8).
import { ChiaveSbagliata, type Cifratura } from "../porte/cifratura";
import type { Archivio, EsitoCarica, Istantanea, RicordoCopia } from "../porte/archivio";
import type { Cartella } from "../porte/cartella";
import type { Modifica } from "../dominio/modifica";
import { riapplica } from "./modifiche";

export const FILE_PC = "dal-pc.portafoglio";
/** Il file delle modifiche di questo dispositivo (fase A9): telefono e tablet hanno ognuno il suo. */
export function fileTelefono(dispositivo: string): string {
  if (!/^[a-z0-9]{1,32}$/.test(dispositivo)) throw new Error("Nome di dispositivo non valido.");
  return `dal-telefono-${dispositivo}.portafoglio`;
}

const testo = (v: unknown) => typeof v === "string";
const intero = (v: unknown) => Number.isSafeInteger(v);
const elenco = (v: unknown, valido: (x: Record<string, unknown>) => boolean) => Array.isArray(v) && v.every((x) => x !== null && typeof x === "object" && valido(x as Record<string, unknown>));

/** Controlla la forma della copia: un file del PC diverso da quello atteso non deve rompere le schermate. */
function istantaneaValida(x: unknown): x is Istantanea {
  const i = x as Record<string, unknown> | null;
  const d = i?.dati as Record<string, unknown> | undefined;
  return (
    !!i && !!d && testo(i.oggi) && testo(i.copiaDelPc) && (i.bancheAggiornate === null || testo(i.bancheAggiornate)) &&
    elenco(d.conti, (c) => testo(c.id) && testo(c.banca) && testo(c.nome) && testo(c.tipo) && testo(c.colore) && intero(c.saldoIniziale) && typeof c.risparmio === "boolean") &&
    elenco(d.movimenti, (m) => testo(m.impronta) && testo(m.conto) && testo(m.data) && testo(m.descrizione) && testo(m.nota) && intero(m.importo) && (m.categoria === null || testo(m.categoria)) && typeof m.categoriaManuale === "boolean") &&
    elenco(d.regole, (r) => testo(r.testo) && testo(r.categoria)) &&
    elenco(d.categorie, (c) => testo(c.nome) && testo(c.colore)) &&
    elenco(i.report, (r) => testo(r.settimanaFinoAl) && testo(r.nota)) &&
    elenco(i.copieDiSicurezza, (c) => testo(c.quando) && testo(c.peso)) &&
    elenco(i.email, (e) => testo(e.casella) && testo(e.ultimaLettura) && intero(e.ordiniDelMese)) &&
    (i.applicate === undefined || (Array.isArray(i.applicate) && i.applicate.every(testo))) &&
    intero(i.numero)
  );
}

type Porte = { cartella: Cartella; cifratura: Cifratura; ricordo: RicordoCopia; dispositivo: string };

export function creaSincronizzazione({ cartella, cifratura, ricordo, dispositivo }: Porte): Archivio {
  const FILE_TELEFONO = fileTelefono(dispositivo);
  /** Le modifiche che questo telefono ha già scritto nella cartella; null se il file c'è ma non si apre.
   *  Se il file non si riesce nemmeno a leggere (cartella non raggiungibile) lancia: non va preso per rovinato,
   *  perché il file «rovinato» poi si riscrive e qui si perderebbero modifiche (revisione di sicurezza A9). */
  const proprie = async (chiave: Uint8Array): Promise<Modifica[] | null> => {
    const file = await cartella.leggi(FILE_TELEFONO);
    if (file === null) return [];
    try {
      const contenuto = JSON.parse(await cifratura.apriTesto(chiave, JSON.parse(file), "dal-telefono")) as { modifiche?: unknown };
      return Array.isArray(contenuto.modifiche) ? (contenuto.modifiche as Modifica[]) : null;
    } catch {
      return null;
    }
  };

  return {
    async carica(chiave): Promise<EsitoCarica> {
      if (!chiave) return { ok: false, motivo: "chiave", errore: "Il telefono non è abbinato al PC." };
      let file: string | null;
      try {
        file = await cartella.leggi(FILE_PC);
      } catch {
        return { ok: false, motivo: "cartella", errore: "Non riesco a leggere la cartella condivisa con il PC: scegli di nuovo la cartella in Altro o riprova." };
      }
      if (file === null) return { ok: false, motivo: "vuota", errore: "Aspetto la prima copia dal PC: aprilo e sbloccalo." };
      let istantanea: unknown;
      try {
        istantanea = JSON.parse(await cifratura.apriTesto(chiave, JSON.parse(file), "dal-pc"));
      } catch (e) {
        if (e instanceof ChiaveSbagliata && file.trim().endsWith("}"))
          return { ok: false, motivo: "chiave", errore: "La copia del PC non si apre con la chiave di questo telefono: riabbina il telefono dal PC (Impostazioni > Telefono)." };
        return { ok: false, motivo: "rovinata", errore: "La copia del PC è rovinata o sta ancora arrivando: riprovo tra poco." };
      }
      if (!istantaneaValida(istantanea)) return { ok: false, motivo: "rovinata", errore: "La copia del PC non è nel formato atteso: aggiorna Portafoglio sul PC." };
      const numero = istantanea.numero as number;
      if (numero < (await ricordo.leggi()))
        return { ok: false, motivo: "vecchia", errore: "Nella cartella c'è una copia del PC più vecchia di quella già vista: la ignoro. Se continua, riabbina il telefono." };
      await ricordo.scrivi(numero);
      const applicate = new Set(istantanea.applicate ?? []);
      let lette: Modifica[] | null;
      try {
        lette = await proprie(chiave);
      } catch {
        return { ok: false, motivo: "cartella", errore: "Non riesco a leggere la cartella condivisa con il PC: scegli di nuovo la cartella in Altro o riprova." };
      }
      const inAttesa = (lette ?? []).filter((m) => !applicate.has(m.id)).sort((a, b) => (a.quando < b.quando ? -1 : a.quando > b.quando ? 1 : 0));
      const dati = inAttesa.reduce(riapplica, istantanea.dati);
      return { ok: true, istantanea: { ...istantanea, dati }, inAttesa, modificheIllegibili: lette === null };
    },

    async invia(chiave, coda) {
      if (!chiave) return;
      await cartella.scrivi(FILE_TELEFONO, JSON.stringify(await cifratura.chiudiTesto(chiave, JSON.stringify({ modifiche: coda }), "dal-telefono")));
    },
  };
}
