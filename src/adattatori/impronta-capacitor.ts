// Impronta vera: BiometricPrompt + chiave del Keystore nel modulo nativo (Impronta.java).
import type { FallitaImpronta, Impronta, MotivoImpronta } from "../porte/impronta";
import { daBase64, inBase64, nativo } from "./nativo";

const MOTIVI: MotivoImpronta[] = ["annullata", "non-attiva", "invalidata", "riavvio", "non-disponibile", "errore"];
const fallita = (r: { motivo: string; errore: string }): FallitaImpronta => ({ ok: false, motivo: MOTIVI.includes(r.motivo as MotivoImpronta) ? (r.motivo as MotivoImpronta) : "errore", errore: r.errore });

export const improntaCapacitor: Impronta = {
  disponibile: async () => (await nativo.improntaDisponibile()).disponibile,
  async attiva(chiave) {
    const r = await nativo.attivaImpronta({ chiave: inBase64(chiave) });
    return r.ok ? { ok: true } : fallita(r);
  },
  async apri() {
    const r = await nativo.apriConImpronta();
    return r.ok ? { ok: true, chiave: daBase64(r.chiave) } : fallita(r);
  },
  disattiva: () => nativo.disattivaImpronta(),
  ricordaAvvio: () => nativo.ricordaAvvio(),
};
