// Categorie e regole del telefono, copiata da Categorie.dc.html del mockup approvato: schede Categorie/Regole,
// «+ Nuova categoria» e «Modifica» in un foglio dal basso, regole con la ×. Le modifiche seguono le regole del PC.
// Aggiunta al mockup: una riga rossa con l'errore (per esempio un colore già usato), che il mockup non mostrava.
import { useState } from "react";
import { creaCategoria, eliminaCategoria, eliminaRegola, modificaCategoria } from "../../casi-uso/modifiche";
import { Foglio, Maniglia } from "../comuni/Foglio";
import { SceltaColore, coloreLibero } from "../comuni/SceltaColore";
import { euro, meseMinuscolo } from "../formato";
import { IconaMatita } from "../icone";
import { categorieDelMese } from "../ordine";
import { useRicordato } from "../Ricordi";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";

const SCHEDA = "min-height: 40px; border-radius: 8px; border: 0; font-size: 14px; font-weight: 600; cursor: pointer; ";
const FOGLIO = "background: var(--card); border-radius: 28px 28px 0 0; padding: 12px 20px 24px; max-height: 720px; overflow-y: auto; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px";
const ETICHETTA = "display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--ink2)";
const CAMPO = "min-height: 48px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 16px";
const ANNULLA = "min-height: 48px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 14px; font-weight: 600; cursor: pointer";
const CONFERMA = "min-height: 48px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; cursor: pointer";
const ERRORE = "font-size: 13px; font-weight: 600; color: var(--neg)";

export function Categorie() {
  const { dati, istantanea, esegui } = useStatoApp();
  const mese = istantanea.oggi.slice(0, 7);
  const [scheda, setScheda] = useRicordato<"categorie" | "regole">("categorie.scheda", "categorie");
  const [nuova, setNuova] = useState(false);
  const [nome, setNome] = useState("");
  const [colore, setColore] = useState("#be185d");
  const [parole, setParole] = useState("");
  const [inModifica, setInModifica] = useState<string | null>(null);
  const [nomeModifica, setNomeModifica] = useState("");
  const [coloreModifica, setColoreModifica] = useState("");
  const [errore, setErrore] = useState("");

  const categorie = categorieDelMese(dati, mese);
  const categoriaInModifica = dati.categorie.find((c) => c.nome === inModifica);

  const apriNuova = () => {
    setNuova(true);
    setNome("");
    setColore(coloreLibero(dati.categorie.map((c) => c.colore)));
    setParole("");
    setErrore("");
  };
  const crea = () => {
    const esito = esegui((d, ctx) => creaCategoria(d, nome, colore, parole.split(","), ctx));
    if (esito.ok) setNuova(false);
    else setErrore(esito.errore);
  };
  const apriModifica = (n: string, c: string) => {
    setInModifica(n);
    setNomeModifica(n);
    setColoreModifica(c);
    setErrore("");
  };
  const salvaModifica = () => {
    if (!inModifica) return;
    const esito = esegui((d, ctx) => modificaCategoria(d, inModifica, { nome: nomeModifica, colore: coloreModifica }, ctx));
    if (esito.ok) setInModifica(null);
    else setErrore(esito.errore);
  };
  const elimina = () => {
    if (!inModifica) return;
    const esito = esegui((d, ctx) => eliminaCategoria(d, inModifica, ctx));
    if (esito.ok) setInModifica(null);
    else setErrore(esito.errore);
  };

  return (
    <>
      <header style={stile("display: flex; flex-direction: column; gap: 12px; padding: 16px 16px 8px; flex-shrink: 0")}>
        <h1 style={stile("margin: 0; font-size: 28px; line-height: 1.2; font-weight: 700; letter-spacing: -0.01em")}>Categorie</h1>
        <div role="tablist" aria-label="Categorie o regole" style={stile("display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 12px; border: 1px solid var(--lineC); background: var(--card)")}>
          {([["categorie", "Categorie"], ["regole", "Regole"]] as const).map(([id, n]) => (
            <button key={id} type="button" role="tab" aria-selected={id === scheda} onClick={() => setScheda(id)} style={stile(SCHEDA + (id === scheda ? "background: var(--chipOn); color: var(--chipOnInk)" : "background: transparent; color: var(--ink2)"))}>
              {n}
            </button>
          ))}
        </div>
      </header>

      <main style={stile("flex: 1; overflow-y: auto; padding: 8px 16px 24px; display: flex; flex-direction: column; gap: 16px")}>
        {scheda === "categorie" && (
          <>
            <button type="button" onClick={apriNuova} style={stile("min-height: 48px; border-radius: 10px; border: 1px dashed var(--lineC); background: transparent; color: var(--pos); font-size: 14px; font-weight: 600; cursor: pointer")}>
              + Nuova categoria
            </button>
            <ul style={stile("list-style: none; margin: 0; padding: 0 16px; background: var(--card); border: 1px solid var(--line); border-radius: 16px")}>
              {categorie.map((k, i) => (
                <li key={k.nome}>
                  <button
                    type="button"
                    aria-label={`Modifica ${k.nome}`}
                    onClick={() => apriModifica(k.nome, k.colore)}
                    style={{ ...stile("display: grid; grid-template-columns: 14px 1fr auto 44px; gap: 12px; align-items: center; width: 100%; padding: 8px 0; min-height: 56px; border: 0; background: transparent; color: var(--ink); text-align: left; font-family: inherit; cursor: pointer"), ...(i ? stile("border-top: 1px solid var(--line)") : {}) }}
                  >
                    <span aria-hidden="true" style={{ ...stile("width: 14px; height: 14px; border-radius: 50%"), background: k.colore }} />
                    <span style={stile("display: flex; flex-direction: column; gap: 2px; min-width: 0")}>
                      <span style={stile("font-size: 14px; font-weight: 500")}>{k.nome}</span>
                      <span style={stile("font-size: 12px; color: var(--ink3)")}>{`${k.quanti} ${k.quanti === 1 ? "movimento" : "movimenti"} a ${meseMinuscolo(mese)}${k.predefinita ? "" : " · creata da te"}`}</span>
                    </span>
                    <strong style={stile("font-size: 14px; font-weight: 600")}>{euro(k.totale)}</strong>
                    <span aria-hidden="true" style={stile("width: 44px; height: 44px; border: 0; background: transparent; color: var(--ink3); cursor: pointer; display: flex; align-items: center; justify-content: center")}>
                      <IconaMatita />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {scheda === "regole" && (
          <>
            <p style={stile("margin: 0; font-size: 14px; color: var(--ink2); line-height: 1.5")}>Se la descrizione contiene il testo, il movimento va nella categoria. Le regole nascono anche quando cambi la categoria di un movimento.</p>
            <ul style={stile("list-style: none; margin: 0; padding: 0 16px; background: var(--card); border: 1px solid var(--line); border-radius: 16px")}>
              {dati.regole.map((r, i) => (
                <li key={`${r.testo}|${r.categoria}|${i}`} style={{ ...stile("display: grid; grid-template-columns: 1fr 44px; gap: 8px; align-items: center; padding: 8px 0; min-height: 56px"), ...(i ? stile("border-top: 1px solid var(--line)") : {}) }}>
                  <span style={stile("display: flex; flex-direction: column; gap: 2px; min-width: 0")}>
                    <span style={stile("font-size: 14px; font-weight: 500")}>{`contiene «${r.testo}»`}</span>
                    <span style={stile("font-size: 12px; color: var(--ink3)")}>{`→ ${r.categoria} · ${r.origine ?? "di partenza"}`}</span>
                  </span>
                  <button type="button" aria-label={`Elimina la regola ${r.testo}`} onClick={() => esegui((d, ctx) => eliminaRegola(d, r.testo, r.categoria, ctx))} style={stile("width: 44px; height: 44px; border: 0; background: transparent; color: var(--ink3); cursor: pointer; font-size: 20px")}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>

      {nuova && (
        <Foglio etichetta="Nuova categoria" chiudi={() => setNuova(false)} stileFoglio={FOGLIO}>
          <Maniglia />
          <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Nuova categoria</h2>
          <label style={stile(ETICHETTA)}>
            Nome
            <input type="text" placeholder="Per esempio: Palestra" value={nome} onChange={(e) => setNome(e.currentTarget.value)} style={stile(CAMPO)} />
          </label>
          <div style={stile("display: flex; flex-direction: column; gap: 8px")}>
            <span style={stile("font-size: 13px; color: var(--ink2)")}>Colore</span>
            <SceltaColore colore={colore} scegli={setColore} />
          </div>
          <label style={stile(ETICHETTA)}>
            Parole che la riconoscono (separate da virgola)
            <input type="text" placeholder="palestra, mcfit" value={parole} onChange={(e) => setParole(e.currentTarget.value)} style={stile(CAMPO)} />
          </label>
          <span style={stile("font-size: 12px; color: var(--ink3)")}>Sposta anche i movimenti passati che contengono queste parole.</span>
          {errore && <span role="alert" style={stile(ERRORE)}>{errore}</span>}
          <div style={stile("display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px")}>
            <button type="button" onClick={() => setNuova(false)} style={stile(ANNULLA)}>Annulla</button>
            <button type="button" onClick={crea} style={stile(CONFERMA)}>Crea</button>
          </div>
        </Foglio>
      )}

      {categoriaInModifica && (
        <Foglio etichetta="Modifica categoria" chiudi={() => setInModifica(null)} stileFoglio={FOGLIO}>
          <Maniglia />
          <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>{`Modifica «${categoriaInModifica.nome}»`}</h2>
          <label style={stile(ETICHETTA)}>
            Nome
            <input type="text" value={nomeModifica} onChange={(e) => setNomeModifica(e.currentTarget.value)} style={stile(CAMPO)} />
          </label>
          <SceltaColore colore={coloreModifica} scegli={setColoreModifica} />
          <span style={stile("font-size: 12px; color: var(--ink3)")}>
            {categoriaInModifica.predefinita ? "Le categorie di partenza si possono ricolorare, non rinominare né eliminare." : "Eliminandola, i suoi movimenti tornano da controllare."}
          </span>
          {errore && <span role="alert" style={stile(ERRORE)}>{errore}</span>}
          <div style={stile("display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px")}>
            <button
              type="button"
              onClick={elimina}
              disabled={categoriaInModifica.predefinita}
              style={stile("min-height: 48px; border-radius: 10px; background: var(--card); font-size: 14px; font-weight: 600; " + (categoriaInModifica.predefinita ? "border: 1px solid var(--line); color: var(--ink3); opacity: 0.6" : "border: 1px solid var(--neg); color: var(--neg); cursor: pointer"))}
            >
              Elimina
            </button>
            <button type="button" onClick={salvaModifica} style={stile(CONFERMA)}>Salva</button>
          </div>
        </Foglio>
      )}
    </>
  );
}
