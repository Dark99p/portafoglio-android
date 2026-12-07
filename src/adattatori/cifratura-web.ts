// Cifratura con WebCrypto (AES-GCM 256) e hash-wasm (Argon2id in WebAssembly): funziona nella WebView di Android,
// sul PC e nei test. Stesso formato del PC: dato associato = il tipo della busta («password»), tag in coda.
import { argon2id } from "hash-wasm";
import { ChiaveSbagliata, type Busta, type Cifratura, type FileCifrato, type ParametriArgon2 } from "../porte/cifratura";

// limiti ai parametri letti da una busta: una busta manomessa non deve poter chiedere gigabyte di memoria
const MASSIMI: ParametriArgon2 = { time_cost: 10, memory_cost: 256 * 1024, parallelism: 8 };

// a pezzi: con «...b» un file di qualche MB (la copia del PC) supererebbe i limiti degli argomenti di una funzione
function inBase64(b: Uint8Array): string {
  let testo = "";
  for (let i = 0; i < b.length; i += 0x8000) testo += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(testo);
}
function daBase64(testo: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(testo), (c) => c.charCodeAt(0));
}
// WebCrypto vuole byte su un ArrayBuffer vero: si copia (le chiavi sono piccole)
const copia = (b: Uint8Array): Uint8Array<ArrayBuffer> => new Uint8Array(b);

function validi(p: ParametriArgon2): boolean {
  return (["time_cost", "memory_cost", "parallelism"] as const).every((k) => Number.isInteger(p?.[k]) && p[k] >= 1 && p[k] <= MASSIMI[k]) && p.memory_cost >= 8 * p.parallelism;
}

async function kek(segreto: string, sale: Uint8Array, p: ParametriArgon2): Promise<CryptoKey> {
  const grezza = await argon2id({ password: segreto, salt: sale, iterations: p.time_cost, memorySize: p.memory_cost, parallelism: p.parallelism, hashLength: 32, outputType: "binary" });
  return crypto.subtle.importKey("raw", copia(grezza), "AES-GCM", false, ["encrypt", "decrypt"]);
}

const chiaveAes = (chiave: Uint8Array) => crypto.subtle.importKey("raw", copia(chiave), "AES-GCM", false, ["encrypt", "decrypt"]);

export const cifraturaWeb: Cifratura = {
  casuali: (quanti) => crypto.getRandomValues(new Uint8Array(quanti)),

  async chiudiConSegreto(segreto, dati, tipo, parametri) {
    const sale = crypto.getRandomValues(new Uint8Array(16));
    const nonce = crypto.getRandomValues(new Uint8Array(12));
    const chiave = await kek(segreto, sale, parametri);
    const cifrato = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, additionalData: new TextEncoder().encode(tipo) }, chiave, copia(dati)));
    return { sale: inBase64(sale), argon2: { ...parametri }, nonce: inBase64(nonce), cifrato: inBase64(cifrato) };
  },

  async apriConSegreto(segreto, busta: Busta, tipo) {
    try {
      if (!validi(busta.argon2)) throw new ChiaveSbagliata();
      const chiave = await kek(segreto, daBase64(busta.sale), busta.argon2);
      const aperto = await crypto.subtle.decrypt({ name: "AES-GCM", iv: daBase64(busta.nonce), additionalData: new TextEncoder().encode(tipo) }, chiave, daBase64(busta.cifrato));
      return new Uint8Array(aperto);
    } catch {
      throw new ChiaveSbagliata();
    }
  },

  async chiudiTesto(chiave, testo, tipo): Promise<FileCifrato> {
    const nonce = crypto.getRandomValues(new Uint8Array(12));
    const cifrato = await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, additionalData: new TextEncoder().encode(tipo) }, await chiaveAes(chiave), new TextEncoder().encode(testo));
    return { versione: 1, nonce: inBase64(nonce), cifrato: inBase64(new Uint8Array(cifrato)) };
  },

  async apriTesto(chiave, file, tipo) {
    try {
      const f = file as FileCifrato;
      if (!f || f.versione !== 1 || typeof f.nonce !== "string" || typeof f.cifrato !== "string") throw new ChiaveSbagliata();
      const aperto = await crypto.subtle.decrypt({ name: "AES-GCM", iv: daBase64(f.nonce), additionalData: new TextEncoder().encode(tipo) }, await chiaveAes(chiave), daBase64(f.cifrato));
      return new TextDecoder("utf-8", { fatal: true }).decode(aperto);
    } catch {
      throw new ChiaveSbagliata();
    }
  },
};
