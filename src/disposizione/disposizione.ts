// La disposizione dell'app dalle misure della finestra in dp (PROGETTO-ANDROID.md §3.4).
// Le soglie 600 e 840 sono le classi di larghezza di Android; «in verticale sempre una colonna» è di Leonardo (28/10),
// e vale per tablet e pieghevole aperto.
// Il verso (verticale o orizzontale) lo decide lo schermo intero, non la finestra: lo schermo interno di un pieghevole
// è quasi quadrato (per esempio 851×882 dp) e, tolte le barre di sistema, la finestra risulterebbe più larga che alta.
export type Disposizione = { barra: "basso" | "lato"; dueColonne: boolean };

export function scegliDisposizione(larghezza: number, altezza: number, verticale = altezza >= larghezza): Disposizione {
  const bassa = altezza < 480; // telefono girato: la barra in basso ruberebbe troppo spazio
  if (larghezza < 600 && !bassa) return { barra: "basso", dueColonne: false };
  return { barra: "lato", dueColonne: !bassa && !verticale && larghezza >= 840 };
}
