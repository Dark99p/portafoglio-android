// Le cinque sezioni dell'app, uguali su telefono e tablet.
export type Sezione = "panoramica" | "movimenti" | "mesi" | "categorie" | "altro";
export const SEZIONI: Sezione[] = ["panoramica", "movimenti", "mesi", "categorie", "altro"];
export const NOMI_SEZIONI: Record<Sezione, string> = { panoramica: "Panoramica", movimenti: "Movimenti", mesi: "Mesi", categorie: "Categorie", altro: "Altro" };
