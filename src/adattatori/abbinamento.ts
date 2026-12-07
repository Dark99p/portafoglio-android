// Il codice di abbinamento mostrato dal PC (Impostazioni > Telefono): «PF1-» + la chiave di sincronizzazione in base32
// + 4 lettere di controllo, a gruppi di 4. Uguale a telefono.py del PC (stessa normalizzazione e stesso controllo).
// Arriva una volta sola (QR o scritto a mano) e non passa mai dalla cartella di Syncthing.

export class CodiceSbagliato extends Error {}

const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function inBase32(byte: Uint8Array): string {
  let bit = 0;
  let valore = 0;
  let testo = "";
  for (const b of byte) {
    valore = (valore << 8) | b;
    bit += 8;
    while (bit >= 5) {
      testo += ALFABETO[(valore >>> (bit - 5)) & 31];
      bit -= 5;
    }
  }
  if (bit > 0) testo += ALFABETO[(valore << (5 - bit)) & 31];
  return testo;
}

function daBase32(testo: string): Uint8Array {
  let bit = 0;
  let valore = 0;
  const byte: number[] = [];
  for (const c of testo) {
    const indice = ALFABETO.indexOf(c);
    if (indice < 0) throw new CodiceSbagliato("Il codice contiene lettere non valide.");
    valore = (valore << 5) | indice;
    bit += 5;
    if (bit >= 8) {
      byte.push((valore >>> (bit - 8)) & 255);
      bit -= 8;
    }
  }
  return Uint8Array.from(byte);
}

async function controllo(chiave: Uint8Array): Promise<string> {
  const dati = new Uint8Array([...new TextEncoder().encode("portafoglio-abbinamento"), ...chiave]);
  return inBase32(new Uint8Array(await crypto.subtle.digest("SHA-256", dati))).slice(0, 4);
}

export async function codiceAbbinamento(chiave: Uint8Array): Promise<string> {
  const corpo = inBase32(chiave) + (await controllo(chiave));
  return ["PF1", ...(corpo.match(/.{1,4}/g) ?? [])].join("-");
}

export async function chiaveDaCodice(codice: string): Promise<Uint8Array> {
  let pulito = codice.toUpperCase().replace(/\s+/g, "").replaceAll("-", "").replaceAll("0", "O").replaceAll("1", "I").replaceAll("8", "B");
  if (pulito.startsWith("PFI")) pulito = pulito.slice(3); // «PF1» con l'1 diventato I qui sopra
  if (pulito.length !== 56) throw new CodiceSbagliato("Il codice non è completo.");
  const chiave = daBase32(pulito.slice(0, 52)).slice(0, 32);
  if (chiave.length !== 32 || (await controllo(chiave)) !== pulito.slice(52)) throw new CodiceSbagliato("Il codice non torna: controlla di averlo scritto bene.");
  return chiave;
}
