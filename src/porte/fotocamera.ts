// Porta della fotocamera: legge il QR del codice di abbinamento mostrato dal PC (sul telefono: modulo nativo con ZXing).
export type LettoreQr = () => Promise<{ ok: boolean; testo?: string; errore?: string }>;
