// La cassaforte del telefono, con lo stesso schema a buste del PC (cassaforte.py):
// - una chiave dei dati casuale (32 byte), che non si salva mai in chiaro;
// - la busta della password: Argon2id + AES-GCM, nel formato del PC;
// - la busta dell'impronta: la tiene il modulo nativo (chiave del Keystore che si apre solo con un'impronta forte).
// Tentativi come il PC: dopo 5 errori si aspetta 2^(errori−5) secondi, al massimo 60. L'attesa la misurano sia
// l'ora del telefono sia l'orologio che non si sposta; un'attesa più lunga del massimo vuol dire un orologio spostato
// (o un riavvio) e non si conta. Le operazioni passano in fila, una alla volta, come il lucchetto del PC.
import { controllaPasswordNuova, type Cassaforte, type EsitoSblocco } from "../porte/cassaforte";
import { ChiaveSbagliata, type Busta, type Cifratura, type ParametriArgon2 } from "../porte/cifratura";
import type { Deposito } from "../porte/deposito";
import type { Impronta } from "../porte/impronta";
import type { Orologio } from "../porte/orologio";

/** Come il PC: 64 MiB, 3 passaggi, 4 corsie (OWASP). */
export const PARAMETRI_PRODUZIONE: ParametriArgon2 = { time_cost: 3, memory_cost: 64 * 1024, parallelism: 4 };
const ERRORI_PRIMA_DI_ASPETTARE = 5;
const ATTESA_MASSIMA_MS = 60_000;
const ROVINATA = "La cassaforte del telefono è rovinata: va riabbinato il PC.";
const INATTESO: EsitoSblocco = { ok: false, errore: "Il telefono non è riuscito a usare la cassaforte: chiudi e riapri l'app." };

type Registro = { versione: 1; busta_password: Busta; impronta: boolean; errori: number; bloccato_fino: number; bloccato_fino_mono: number };

type Porte = { deposito: Deposito; cifratura: Cifratura; impronta: Impronta; orologio: Orologio; parametri?: ParametriArgon2 };

function leggiRegistro(testo: string): Registro | null {
  try {
    const r = JSON.parse(testo);
    const b = r?.busta_password;
    const ok = r?.versione === 1 && typeof b?.sale === "string" && typeof b?.nonce === "string" && typeof b?.cifrato === "string" && typeof b?.argon2 === "object";
    if (!ok) return null;
    return { versione: 1, busta_password: b, impronta: r.impronta === true, errori: Number(r.errori) || 0, bloccato_fino: Number(r.bloccato_fino) || 0, bloccato_fino_mono: Number(r.bloccato_fino_mono) || 0 };
  } catch {
    return null;
  }
}

export function creaCassaforte({ deposito, cifratura, impronta, orologio, parametri = PARAMETRI_PRODUZIONE }: Porte): Cassaforte {
  let chiave: Uint8Array | null = null;
  let fila: Promise<unknown> = Promise.resolve();
  const inFila = <T>(azione: () => Promise<T>): Promise<T> => {
    const risultato = fila.then(azione, azione);
    fila = risultato.catch(() => undefined);
    return risultato;
  };
  // un errore inatteso (memoria che manca per Argon2id, deposito che non salva, modulo nativo) non deve lasciare
  // l'app a metà: diventa un messaggio, e la chiave resta com'era (si assegna solo alla fine)
  const sicura = (azione: () => Promise<EsitoSblocco>): Promise<EsitoSblocco> => inFila(() => azione().catch(() => INATTESO));

  const carica = async (): Promise<Registro | "manca" | "rovinata"> => {
    const testo = await deposito.leggi();
    if (testo === null) return "manca";
    return leggiRegistro(testo) ?? "rovinata";
  };
  const salva = (r: Registro) => deposito.scrivi(JSON.stringify(r));

  const attesa = async (r: Registro): Promise<number> => {
    const valida = (ms: number) => (ms > 0 && ms <= ATTESA_MASSIMA_MS ? ms : 0);
    return Math.max(valida(r.bloccato_fino - orologio.ora()), valida(r.bloccato_fino_mono - (await orologio.monotono())));
  };
  const troppi = (ms: number): EsitoSblocco => ({ ok: false, errore: `Troppi tentativi: riprova tra ${Math.max(1, Math.round(ms / 1000))} secondi.` });

  /** Apre la busta della password contando i tentativi; restituisce la chiave oppure l'esito da mostrare.
   *  Se riesce azzera gli errori nel registro: tocca a chi chiama salvarlo (così c'è una sola scrittura). */
  const conTentativi = async (r: Registro, password: string, erroreSbagliata: string): Promise<{ chiave: Uint8Array; daSalvare: boolean } | EsitoSblocco> => {
    const resta = await attesa(r);
    if (resta > 0) return troppi(resta);
    try {
      const aperta = await cifratura.apriConSegreto(password, r.busta_password, "password");
      const daSalvare = Boolean(r.errori || r.bloccato_fino || r.bloccato_fino_mono);
      r.errori = 0;
      r.bloccato_fino = 0;
      r.bloccato_fino_mono = 0;
      return { chiave: aperta, daSalvare };
    } catch (e) {
      if (!(e instanceof ChiaveSbagliata)) throw e;
      r.errori += 1;
      if (r.errori >= ERRORI_PRIMA_DI_ASPETTARE) {
        const ms = Math.min(ATTESA_MASSIMA_MS, 2 ** (r.errori - ERRORI_PRIMA_DI_ASPETTARE) * 1000);
        r.bloccato_fino = orologio.ora() + ms;
        r.bloccato_fino_mono = (await orologio.monotono()) + ms;
      }
      await salva(r);
      return { ok: false, errore: erroreSbagliata };
    }
  };

  return {
    stato: () => inFila(async () => (chiave ? "aperta" : (await carica()) === "manca" ? "nuova" : "chiusa")).catch(() => "chiusa" as const),

    crea: (password, ripetuta, chiaveDelPc) =>
      sicura(async () => {
        if ((await carica()) !== "manca") return { ok: false, errore: "La password esiste già." };
        const problema = controllaPasswordNuova(password, ripetuta);
        if (problema) return { ok: false, errore: problema };
        if (chiaveDelPc && chiaveDelPc.length !== 32) return { ok: false, errore: "Il codice di abbinamento non è valido." };
        const nuova = chiaveDelPc ? new Uint8Array(chiaveDelPc) : cifratura.casuali(32);
        const busta = await cifratura.chiudiConSegreto(password, nuova, "password", parametri);
        await salva({ versione: 1, busta_password: busta, impronta: false, errori: 0, bloccato_fino: 0, bloccato_fino_mono: 0 });
        chiave = nuova;
        await impronta.ricordaAvvio();
        return { ok: true };
      }),

    sblocca: (password) =>
      sicura(async () => {
        const r = await carica();
        if (r === "manca") return { ok: false, errore: "Prima scegli la password." };
        if (r === "rovinata") return { ok: false, errore: ROVINATA };
        const esito = await conTentativi(r, password, "Password sbagliata.");
        if (!("chiave" in esito)) return esito;
        if (esito.daSalvare) await salva(r);
        chiave = esito.chiave;
        await impronta.ricordaAvvio();
        return { ok: true };
      }),

    sbloccaConImpronta: () =>
      sicura(async () => {
        const r = await carica();
        if (r === "manca") return { ok: false, errore: "Prima scegli la password." };
        if (r === "rovinata") return { ok: false, errore: ROVINATA };
        if (!r.impronta) return { ok: false, errore: "L'impronta non è attiva: usa la password." };
        const esito = await impronta.apri();
        if (esito.ok) {
          chiave = new Uint8Array(esito.chiave);
          return { ok: true };
        }
        if (esito.motivo === "invalidata") {
          await impronta.disattiva();
          r.impronta = false;
          await salva(r);
          return { ok: false, errore: "È cambiata un'impronta del telefono: usa la password e riattiva l'impronta in Altro." };
        }
        return { ok: false, errore: esito.errore };
      }),

    cambiaPassword: (attuale, nuova) =>
      sicura(async () => {
        const r = await carica();
        if (r === "manca" || r === "rovinata") return { ok: false, errore: ROVINATA };
        const problema = controllaPasswordNuova(nuova, nuova);
        if (problema) return { ok: false, errore: problema };
        const esito = await conTentativi(r, attuale, "La password attuale non è giusta.");
        if (!("chiave" in esito)) return esito;
        // una sola scrittura alla fine: se l'app si chiude a metà resta valida la password vecchia
        r.busta_password = await cifratura.chiudiConSegreto(nuova, esito.chiave, "password", parametri);
        await salva(r);
        return { ok: true };
      }),

    riabbina: (password, nuovaChiave) =>
      sicura(async () => {
        const r = await carica();
        if (r === "manca" || r === "rovinata") return { ok: false, errore: ROVINATA };
        if (nuovaChiave.length !== 32) return { ok: false, errore: "Il codice di abbinamento non è valido." };
        const esito = await conTentativi(r, password, "La password attuale non è giusta.");
        if (!("chiave" in esito)) return esito;
        // l'impronta chiudeva la chiave vecchia: si spegne, e si riattiva in Altro
        if (r.impronta) await impronta.disattiva();
        r.impronta = false;
        r.busta_password = await cifratura.chiudiConSegreto(password, nuovaChiave, "password", parametri);
        await salva(r);
        chiave?.fill(0);
        chiave = new Uint8Array(nuovaChiave);
        await impronta.ricordaAvvio();
        return { ok: true };
      }),

    attivaImpronta: () =>
      sicura(async () => {
        const r = await carica();
        if (!chiave || r === "manca" || r === "rovinata") return { ok: false, errore: "Prima sblocca con la password." };
        if (!(await impronta.disponibile())) return { ok: false, errore: "Sul telefono non c'è un'impronta registrata: aggiungila nelle impostazioni di Android." };
        const esito = await impronta.attiva(chiave);
        if (!esito.ok) return { ok: false, errore: esito.errore };
        r.impronta = true;
        await salva(r);
        return { ok: true };
      }),

    disattivaImpronta: () =>
      inFila(async () => {
        await impronta.disattiva();
        const r = await carica();
        if (r !== "manca" && r !== "rovinata" && r.impronta) {
          r.impronta = false;
          await salva(r);
        }
      }),

    improntaAttiva: () =>
      inFila(async () => {
        const r = await carica();
        return r !== "manca" && r !== "rovinata" && r.impronta;
      }).catch(() => false),

    blocca: () => {
      chiave?.fill(0);
      chiave = null;
    },

    chiaveDati: () => chiave,
  };
}
