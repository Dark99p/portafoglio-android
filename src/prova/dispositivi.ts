// I dispositivi del banco di prova, con le misure dello schermo in dp (come le vede l'app nella WebView).
export type Dispositivo = {
  id: string;
  nome: string;
  larghezza: number;
  altezza: number;
  /** solo per il pieghevole: lo schermo interno, quando è aperto */
  aperto?: { larghezza: number; altezza: number };
};

export const DISPOSITIVI: Dispositivo[] = [
  { id: "s24", nome: "Samsung Galaxy S24 Ultra", larghezza: 384, altezza: 832 },
  { id: "piccolo", nome: "Telefono piccolo", larghezza: 360, altezza: 640 },
  { id: "grande", nome: "Telefono grande", larghezza: 430, altezza: 932 },
  { id: "xperia", nome: "Sony Xperia 21:9", larghezza: 411, altezza: 960 },
  { id: "pad7", nome: "Xiaomi Pad 7", larghezza: 854, altezza: 1280 },
  { id: "pieghevole", nome: "Pieghevole (Pixel 9 Pro Fold)", larghezza: 390, altezza: 844, aperto: { larghezza: 851, altezza: 882 } },
];
