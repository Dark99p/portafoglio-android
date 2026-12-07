// Importi in centesimi interi, mai con la virgola mobile. Stesso formato del PC e del mockup.

export class ImportoNonValido extends Error {}

/** Controlla che l'importo sia un numero intero di centesimi (sicuro in JavaScript). */
export function centesimi(valore: number): number {
  if (!Number.isSafeInteger(valore)) throw new ImportoNonValido(`Importo non valido: ${valore}`);
  return valore;
}

/** -123456 → "−1.234,56 €"; con segno=true i positivi hanno "+". */
export function euro(valore: number, segno = false): string {
  const assoluto = Math.abs(centesimi(valore));
  const interi = Math.floor(assoluto / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const testo = `${interi},${String(assoluto % 100).padStart(2, "0")} €`;
  if (valore < 0) return `−${testo}`;
  return segno && valore > 0 ? `+${testo}` : testo;
}
