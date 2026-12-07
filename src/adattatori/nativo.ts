// Il modulo nativo PortafoglioNativo (Java, in android/.../nativo), registrato una volta sola per tutti gli adattatori.
import { registerPlugin } from "@capacitor/core";
import type { InformazioniSchermo } from "../porte/schermo";

type Fallita = { ok: false; motivo: string; errore: string };

export interface PortafoglioNativo {
  informazioni(): Promise<InformazioniSchermo>;
  improntaDisponibile(): Promise<{ disponibile: boolean }>;
  attivaImpronta(opzioni: { chiave: string }): Promise<{ ok: true } | Fallita>;
  apriConImpronta(): Promise<{ ok: true; chiave: string } | Fallita>;
  disattivaImpronta(): Promise<void>;
  ricordaAvvio(): Promise<void>;
  orologio(): Promise<{ monotono: number }>;
  nascondi(opzioni: { nascondi: boolean }): Promise<void>;
  scegliCartella(): Promise<{ ok: boolean; nome?: string; errore?: string }>;
  leggiQr(): Promise<{ ok: boolean; testo?: string; errore?: string }>;
  statoCartella(): Promise<{ scelta: boolean; nome: string | null }>;
  leggiFile(opzioni: { nome: string }): Promise<{ testo: string | null }>;
  scriviFile(opzioni: { nome: string; testo: string }): Promise<void>;
}

export const nativo = registerPlugin<PortafoglioNativo>("PortafoglioNativo");

export const inBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
export const daBase64 = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
