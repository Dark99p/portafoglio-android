// Prova in comune telefono ↔ PC (fase A8): il motore vero del PC (app/scripts/sincronizzazione_pc.py) prepara una cartella con
// la copia e il codice di abbinamento; il telefono la apre, fa delle modifiche e le scrive; il PC le applica una volta
// sola e lo dice nella copia nuova. Solo dati inventati, in una cartella temporanea.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { chiaveDaCodice } from "../adattatori/abbinamento";
import { cifraturaWeb } from "../adattatori/cifratura-web";
import type { Modifica } from "../dominio/modifica";
import type { Cartella } from "../porte/cartella";
import { aggiungiRegola, cambiaCategoriaMovimento, chiediAggiornamento, type Contesto } from "./modifiche";
import { creaSincronizzazione } from "./sincronizzazione";

const PYTHON = "python";
const SCRIPT = join(import.meta.dirname, "..", "..", "scripts", "sincronizzazione_pc.py");
const cartellaPc = mkdtempSync(join(tmpdir(), "portafoglio-sincro-"));
afterAll(() => rmSync(cartellaPc, { recursive: true, force: true }));

const pc = (comando: string) => JSON.parse(execFileSync(PYTHON, [SCRIPT, comando, cartellaPc], { encoding: "utf-8" }));
const cartella: Cartella = {
  leggi: async (nome) => (existsSync(join(cartellaPc, nome)) ? readFileSync(join(cartellaPc, nome), "utf-8") : null),
  scrivi: async (nome, testo) => writeFileSync(join(cartellaPc, nome), testo, "utf-8"),
};
let n = 0;
const ctx: Contesto = { nuovoId: () => `telefono-${++n}`, ora: () => `2026-10-27T11:0${n}` };

describe.skipIf(!existsSync(PYTHON))("telefono e PC veri, con la stessa cartella", () => {
  it("abbina, legge la copia, manda modifiche che il PC applica una volta sola", async () => {
    const { codice } = pc("prepara");
    const chiave = await chiaveDaCodice(codice);
    let visto = 0;
    const sincro = creaSincronizzazione({ cartella, cifratura: cifraturaWeb, dispositivo: "emulatore", ricordo: { leggi: async () => visto, scrivi: async (n) => void (visto = n) } });

    const primo = await sincro.carica(chiave);
    if (!primo.ok) throw new Error(primo.errore);
    expect(primo.istantanea.dati.movimenti.length).toBeGreaterThan(0);
    expect(primo.istantanea.oggi).toBe("2026-10-27");

    let dati = primo.istantanea.dati;
    const coda: Modifica[] = [];
    const r1 = aggiungiRegola(dati, "farmacia di prova", "Altro", ctx);
    dati = r1.dati;
    coda.push(r1.modifica);
    const movimento = dati.movimenti.find((m) => !m.categoriaManuale)!;
    const r2 = cambiaCategoriaMovimento(dati, movimento.impronta, "Trasporti", false, ctx);
    coda.push(r2.modifica);
    coda.push(chiediAggiornamento(r2.dati, ctx).modifica);
    await sincro.invia(chiave, coda);

    // prima che il PC le applichi: le modifiche restano in attesa e si vedono già sul telefono
    const inAttesa = await sincro.carica(chiave);
    expect(inAttesa.ok && inAttesa.inAttesa.map((m) => m.id)).toEqual(coda.map((m) => m.id));

    const esito = pc("applica");
    expect(esito).toMatchObject({ applicate: 3, saltate: [], richieste: ["aggiornamento"], errore: "" });
    expect(esito.regole).toContain("farmacia di prova");
    expect(pc("applica").applicate).toBe(0); // una volta sola

    const dopo = await sincro.carica(chiave);
    if (!dopo.ok) throw new Error(dopo.errore);
    expect(dopo.inAttesa).toEqual([]);
    expect(dopo.istantanea.numero).toBeGreaterThan(primo.istantanea.numero!); // ogni copia del PC ha un numero più alto
    expect(dopo.istantanea.applicate).toEqual(expect.arrayContaining(coda.map((m) => m.id)));
    expect(dopo.istantanea.dati.movimenti.find((m) => m.impronta === movimento.impronta)).toMatchObject({ categoria: "Trasporti", categoriaManuale: true });
  }, 60_000); // il PC vero crea un database di prova cifrato: qualche secondo
});
