// Il nome di questo dispositivo per il suo file delle modifiche (dal-telefono-<nome>.portafoglio): 8 lettere e cifre a caso,
// creato la prima volta e poi sempre quello. Non è un segreto: serve solo a dare a ogni dispositivo il suo file.
const CHIAVE = "portafoglio-dispositivo";
const ALFABETO = "abcdefghijklmnopqrstuvwxyz0123456789";

export function nomeDispositivo(): string {
  try {
    const salvato = localStorage.getItem(CHIAVE);
    if (salvato && /^[a-z0-9]{8}$/.test(salvato)) return salvato;
  } catch {
    // memoria non disponibile: un nome nuovo (le modifiche non ancora arrivate restano nel file vecchio, il PC le legge)
  }
  const nome = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => ALFABETO[b % ALFABETO.length]).join("");
  try {
    localStorage.setItem(CHIAVE, nome);
  } catch {
    // vale finché l'app resta aperta
  }
  return nome;
}
