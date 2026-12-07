// Cassaforte di prova (banco sul PC e test delle schermate): la password è quella del mockup, «Esempio#2026», e
// l'impronta riesce sempre. Non protegge niente: i dati di prova sono inventati. Sul telefono c'è quella vera
// (casi-uso/cassaforte.ts).
import type { Cassaforte } from "../porte/cassaforte";

export function creaCassaforteDiProva(passwordIniziale = "Esempio#2026"): Cassaforte {
  let password = passwordIniziale;
  let aperta = false;
  let impronta = true;
  const apri = () => {
    aperta = true;
    return { ok: true } as const;
  };
  return {
    stato: async () => (aperta ? "aperta" : "chiusa"),
    crea: async () => ({ ok: false, errore: "La password esiste già." }),
    riabbina: async (p) => (p === password ? apri() : { ok: false, errore: "La password attuale non è giusta." }),
    sblocca: async (p) => (p === password ? apri() : { ok: false, errore: "Password sbagliata." }),
    sbloccaConImpronta: async () => (impronta ? apri() : { ok: false, errore: "L'impronta non è attiva: usa la password." }),
    cambiaPassword: async (attuale, nuova) => {
      if (attuale !== password) return { ok: false, errore: "La password attuale non è giusta." };
      password = nuova;
      return { ok: true };
    },
    attivaImpronta: async () => {
      impronta = true;
      return { ok: true };
    },
    disattivaImpronta: async () => {
      impronta = false;
    },
    improntaAttiva: async () => impronta,
    blocca: () => {
      aperta = false;
    },
    chiaveDati: () => (aperta ? new Uint8Array(32) : null),
  };
}
