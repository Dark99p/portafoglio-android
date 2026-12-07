// Le modifiche che si fanno sul telefono. Seguono le stesse regole del PC (casi_uso/ del motore):
// ogni modifica cambia i dati del telefono e produce una «modifica» con un numero unico, che nella fase A8
// andrà al PC (che la applica una volta sola). Errori con gli stessi testi del PC.
import { applicaRegole, parolaChiave } from "../dominio/regole";
import type { Modifica } from "../dominio/modifica";
import { COLORE_DA_CONTROLLARE, TRASFERIMENTO, type Dati } from "../dominio/tipi";

export class ErroreModifica extends Error {}

/** Numero unico e ora della modifica: arrivano da fuori, così i test sono ripetibili. */
export type Contesto = { nuovoId(): string; ora(): string };

type Base = { id: string; quando: string };
export type { Modifica } from "../dominio/modifica";

// Omit su un'unione: distribuito su ogni variante
type SenzaBase<T> = T extends Base ? Omit<T, keyof Base> : never;
type Risultato<E = object> = { dati: Dati; modifica: Modifica } & E;

const COLORE_OCCUPATO = "Questo colore è già di un'altra categoria.";
const pulito = (testo: string) => testo.split(/\s+/u).filter(Boolean).join(" ");

function registra(ctx: Contesto, dettagli: SenzaBase<Modifica>): Modifica {
  return { id: ctx.nuovoId(), quando: ctx.ora(), ...dettagli } as Modifica;
}

// Gli stessi limiti delle API del PC (web.py e telefono.py): una modifica che il PC rifiuterebbe non parte nemmeno.
const COLORE = /^#[0-9a-f]{6}$/i;
function controllaNome(nome: string) {
  if (nome.length > 40) throw new ErroreModifica("Il nome può avere al massimo 40 caratteri.");
}
function controllaFormatoColore(colore: string) {
  if (!COLORE.test(colore)) throw new ErroreModifica("Colore non valido.");
}

function controllaCategoria(dati: Dati, nome: string) {
  if (!dati.categorie.some((c) => c.nome === nome)) throw new ErroreModifica("Categoria inesistente.");
}

function controllaColore(dati: Dati, colore: string, tranne?: string) {
  const c = colore.toLowerCase();
  if (c === COLORE_DA_CONTROLLARE || dati.categorie.some((k) => k.colore.toLowerCase() === c && k.nome !== tranne)) throw new ErroreModifica(COLORE_OCCUPATO);
}

/** null = torna «Da controllare». Con creaRegola, la parola del negozio diventa una regola per gli altri movimenti. */
export function cambiaCategoriaMovimento(dati: Dati, impronta: string, categoria: string | null, creaRegola: boolean, ctx: Contesto): Risultato<{ regola: string | null; sistemati: number }> {
  const movimento = dati.movimenti.find((m) => m.impronta === impronta);
  if (!movimento) throw new ErroreModifica("Movimento inesistente.");
  if (categoria !== null) controllaCategoria(dati, categoria);
  let nuovi: Dati = {
    ...dati,
    movimenti: dati.movimenti.map((m) => (m.impronta === impronta ? { ...m, categoria, categoriaManuale: categoria !== null } : m)),
  };
  const regola = creaRegola && categoria ? parolaChiave(movimento.descrizione) : null;
  let sistemati = 0;
  if (regola && categoria) {
    const regole = [...nuovi.regole, { testo: regola, categoria, origine: "da un movimento" }];
    const applicate = applicaRegole(nuovi.movimenti, regole);
    nuovi = { ...nuovi, regole, movimenti: applicate.movimenti };
    sistemati = applicate.cambiati;
  }
  return { dati: nuovi, regola, sistemati, modifica: registra(ctx, { tipo: "categoriaMovimento", impronta, categoria, creaRegola }) };
}

/** Aggiunge la regola e la applica subito ai movimenti da controllare. */
export function aggiungiRegola(dati: Dati, testo: string, categoria: string, ctx: Contesto): Risultato<{ applicataA: number }> {
  const t = pulito(testo);
  if (!t) throw new ErroreModifica("Scrivi il testo della regola.");
  if (t.length > 80) throw new ErroreModifica("Il testo della regola può avere al massimo 80 caratteri.");
  controllaCategoria(dati, categoria);
  const regole = [...dati.regole, { testo: t, categoria, origine: "creata da te" }];
  const applicate = applicaRegole(dati.movimenti, regole);
  return { dati: { ...dati, regole, movimenti: applicate.movimenti }, applicataA: applicate.cambiati, modifica: registra(ctx, { tipo: "aggiungiRegola", testo: t, categoria }) };
}

/** Toglie la prima regola con questo testo e questa categoria; se non c'è, non è un errore. */
export function eliminaRegola(dati: Dati, testo: string, categoria: string, ctx: Contesto): Risultato {
  const indice = dati.regole.findIndex((r) => r.testo === testo && r.categoria === categoria);
  const regole = indice < 0 ? dati.regole : dati.regole.filter((_, i) => i !== indice);
  return { dati: { ...dati, regole }, modifica: registra(ctx, { tipo: "eliminaRegola", testo, categoria }) };
}

/** Crea la categoria e le sue regole (prima delle altre); i movimenti non scelti a mano vengono ricontrollati. */
export function creaCategoria(dati: Dati, nome: string, colore: string, parole: string[], ctx: Contesto): Risultato<{ nome: string; spostati: number }> {
  const n = pulito(nome);
  if (!n) throw new ErroreModifica("Scrivi il nome della categoria.");
  controllaNome(n);
  if (dati.categorie.some((c) => c.nome.toLowerCase() === n.toLowerCase())) throw new ErroreModifica(`Esiste già una categoria "${n}".`);
  controllaFormatoColore(colore);
  controllaColore(dati, colore);
  if (parole.length > 50) throw new ErroreModifica("Al massimo 50 parole.");
  if (parole.some((p) => pulito(p).length > 80)) throw new ErroreModifica("Ogni parola può avere al massimo 80 caratteri.");
  const nuoveRegole = parole.map(pulito).filter(Boolean).map((p) => ({ testo: p, categoria: n, origine: `parola della categoria ${n}` }));
  // come il PC: ogni parola nuova va in cima, quindi l'ultima scritta è la prima
  const regole = [...nuoveRegole.reverse(), ...dati.regole];
  const azzerati = dati.movimenti.map((m) => (!m.categoriaManuale && m.categoria !== TRASFERIMENTO ? { ...m, categoria: null } : m));
  const applicate = applicaRegole(azzerati, regole);
  const spostati = applicate.movimenti.filter((m, i) => m.categoria !== dati.movimenti[i].categoria).length;
  return {
    dati: { ...dati, categorie: [...dati.categorie, { nome: n, colore: colore.toLowerCase() }], regole, movimenti: applicate.movimenti },
    nome: n,
    spostati,
    modifica: registra(ctx, { tipo: "creaCategoria", nome: n, colore: colore.toLowerCase(), parole: nuoveRegole.map((r) => r.testo).reverse() }),
  };
}

/** Cambia nome e/o colore; il nome nuovo vale anche per i movimenti e le regole di quella categoria. */
export function modificaCategoria(dati: Dati, nome: string, cambi: { nome?: string; colore?: string }, ctx: Contesto): Risultato {
  const categoria = dati.categorie.find((c) => c.nome === nome);
  if (!categoria) throw new ErroreModifica("Categoria inesistente.");
  const nuovoNome = cambi.nome !== undefined ? pulito(cambi.nome) : nome;
  if (!nuovoNome) throw new ErroreModifica("Scrivi il nome della categoria.");
  controllaNome(nuovoNome);
  // il PC riconosce le categorie di partenza dal nome: si ricolorano, ma il nome resta quello
  if (categoria.predefinita && nuovoNome !== nome) throw new ErroreModifica("Le categorie di partenza si possono ricolorare, non rinominare.");
  if (nuovoNome.toLowerCase() !== nome.toLowerCase() && dati.categorie.some((c) => c.nome.toLowerCase() === nuovoNome.toLowerCase())) {
    throw new ErroreModifica(`Esiste già una categoria "${nuovoNome}".`);
  }
  const colore = (cambi.colore ?? categoria.colore).toLowerCase();
  controllaFormatoColore(colore);
  controllaColore(dati, colore, nome);
  const rinomina = (c: string | null) => (c === nome ? nuovoNome : c);
  return {
    dati: {
      ...dati,
      categorie: dati.categorie.map((c) => (c.nome === nome ? { ...c, nome: nuovoNome, colore } : c)),
      movimenti: dati.movimenti.map((m) => (m.categoria === nome ? { ...m, categoria: rinomina(m.categoria) } : m)),
      regole: dati.regole.map((r) => (r.categoria === nome ? { ...r, categoria: nuovoNome } : r)),
    },
    modifica: registra(ctx, { tipo: "modificaCategoria", nome, nuovoNome, colore }),
  };
}

/** Toglie la categoria e le sue regole; i suoi movimenti tornano da controllare (e le regole rimaste li riprovano). */
export function eliminaCategoria(dati: Dati, nome: string, ctx: Contesto): Risultato {
  const categoria = dati.categorie.find((c) => c.nome === nome);
  if (!categoria) throw new ErroreModifica("Categoria inesistente.");
  if (categoria.predefinita) throw new ErroreModifica("Le categorie di partenza non si possono eliminare.");
  const regole = dati.regole.filter((r) => r.categoria !== nome);
  const liberati = dati.movimenti.map((m) => (m.categoria === nome ? { ...m, categoria: null, categoriaManuale: false } : m));
  return {
    dati: { ...dati, categorie: dati.categorie.filter((c) => c.nome !== nome), regole, movimenti: applicaRegole(liberati, regole).movimenti },
    modifica: registra(ctx, { tipo: "eliminaCategoria", nome }),
  };
}

/** Nome da mostrare, colore nei grafici e «è un risparmio» di un conto. */
export function modificaConto(dati: Dati, id: string, cambi: { nome?: string; colore?: string; risparmio?: boolean }, ctx: Contesto): Risultato {
  const conto = dati.conti.find((c) => c.id === id);
  if (!conto) throw new ErroreModifica("Conto inesistente.");
  if (cambi.nome !== undefined) controllaNome(pulito(cambi.nome));
  if (cambi.colore !== undefined) {
    controllaFormatoColore(cambi.colore);
    if (dati.conti.some((c) => c.id !== id && c.colore.toLowerCase() === cambi.colore!.toLowerCase())) throw new ErroreModifica("Questo colore è già di un altro conto.");
  }
  const nuovo = { ...conto, nome: cambi.nome !== undefined ? pulito(cambi.nome) || conto.banca : conto.nome, colore: cambi.colore ?? conto.colore, risparmio: cambi.risparmio ?? conto.risparmio };
  return {
    dati: { ...dati, conti: dati.conti.map((c) => (c.id === id ? nuovo : c)) },
    modifica: registra(ctx, { tipo: "conto", conto: id, nome: nuovo.nome, colore: nuovo.colore, risparmio: nuovo.risparmio }),
  };
}

/** Chiede al PC di aggiornare dalle banche appena è acceso: i dati del telefono non cambiano. */
export function chiediAggiornamento(dati: Dati, ctx: Contesto): Risultato {
  return { dati, modifica: registra(ctx, { tipo: "aggiornamento" }) };
}

/** Chiede al PC di leggere subito le email degli ordini appena è acceso. */
export function chiediLetturaEmail(dati: Dati, ctx: Contesto): Risultato {
  return { dati, modifica: registra(ctx, { tipo: "leggiEmail" }) };
}

/**
 * Rifà sui dati una modifica già fatta (stesso numero, stessa ora): serve quando arriva una copia nuova dal PC e alcune
 * modifiche del telefono non ci sono ancora. Se non è più valida (per esempio la categoria non c'è più) si salta: il PC
 * la salterà allo stesso modo.
 */
export function riapplica(dati: Dati, m: Modifica): Dati {
  const ctx: Contesto = { nuovoId: () => m.id, ora: () => m.quando };
  try {
    switch (m.tipo) {
      case "categoriaMovimento":
        return cambiaCategoriaMovimento(dati, m.impronta, m.categoria, m.creaRegola, ctx).dati;
      case "aggiungiRegola":
        return aggiungiRegola(dati, m.testo, m.categoria, ctx).dati;
      case "eliminaRegola":
        return eliminaRegola(dati, m.testo, m.categoria, ctx).dati;
      case "creaCategoria":
        return creaCategoria(dati, m.nome, m.colore, m.parole, ctx).dati;
      case "modificaCategoria":
        return modificaCategoria(dati, m.nome, { nome: m.nuovoNome, colore: m.colore }, ctx).dati;
      case "eliminaCategoria":
        return eliminaCategoria(dati, m.nome, ctx).dati;
      case "conto":
        return modificaConto(dati, m.conto, { nome: m.nome, colore: m.colore, risparmio: m.risparmio }, ctx).dati;
      default:
        return dati; // aggiornamento e lettura delle email non cambiano i dati del telefono
    }
  } catch (e) {
    if (e instanceof ErroreModifica) return dati;
    throw e;
  }
}
