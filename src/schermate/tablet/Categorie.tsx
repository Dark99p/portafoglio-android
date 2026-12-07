// Categorie del tablet, copiata da Tablet.dc.html (righe 284-328 e 382-403, calcoli 696-734): elenco delle categorie
// e carta delle regole, affiancate con due colonne. Toccando una categoria sale il foglio «Modifica», con la scelta
// del colore del telefono («+ Altri colori» e tonalità, come chiede la nota del mockup). Le regole si aggiungono con
// il testo, la tendina della categoria (si apre verso l'alto) e «Aggiungi». Le modifiche seguono le regole del PC;
// gli errori (per esempio un colore già usato) compaiono in rosso, come sul telefono.
// Aggiunte al mockup chieste da Leonardo (1/11): «+ Nuova categoria» ed «Elimina», come sul telefono.
import { useState } from "react";
import { aggiungiRegola, creaCategoria, eliminaCategoria, eliminaRegola, modificaCategoria } from "../../casi-uso/modifiche";
import { SceltaColore, coloreLibero } from "../comuni/SceltaColore";
import { IconaGiu } from "../icone";
import { categorieDelMese } from "../ordine";
import { useRicordato } from "../Ricordi";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";
import { CAMPO, ETICHETTA, FoglioGrande, PRIMARIO, Tendina } from "./comuni";

const ERRORE = "font-size: 13px; font-weight: 600; color: var(--neg)";
const NUOVA = "width: 100%; min-height: 48px; margin: 8px 0; border-radius: 10px; border: 1px dashed var(--lineC); background: transparent; color: var(--pos); font-size: 14px; font-weight: 600; cursor: pointer";

export function Categorie({ dueColonne }: { dueColonne: boolean }) {
  const { dati, istantanea, esegui } = useStatoApp();
  const [inModifica, setInModifica] = useRicordato<string | null>("categorie.inModifica", null);
  const [nome, setNome] = useRicordato("categorie.nome", "");
  const [colore, setColore] = useRicordato("categorie.colore", "");
  const [errore, setErrore] = useState("");
  const [nuova, setNuova] = useRicordato("categorie.nuova", false);
  const [nomeNuova, setNomeNuova] = useRicordato("categorie.nomeNuova", "");
  const [coloreNuova, setColoreNuova] = useRicordato("categorie.coloreNuova", "#be185d");
  const [paroleNuova, setParoleNuova] = useRicordato("categorie.paroleNuova", "");
  const [testoRegola, setTestoRegola] = useState("");
  const [categoriaRegola, setCategoriaRegola] = useState<string | null>(null);
  const [menuRegola, setMenuRegola] = useState(false);
  const [erroreRegola, setErroreRegola] = useState("");

  const ordinate = categorieDelMese(dati, istantanea.oggi.slice(0, 7));
  const categoria = dati.categorie.find((c) => c.nome === inModifica);
  const perRegola = dati.categorie.find((c) => c.nome === categoriaRegola) ?? ordinate[0];
  const apri = (n: string, c: string) => {
    setInModifica(n);
    setNome(n);
    setColore(c);
    setErrore("");
  };
  const salva = () => {
    if (!inModifica) return;
    const esito = esegui((d, ctx) => modificaCategoria(d, inModifica, { nome, colore }, ctx));
    if (esito.ok) setInModifica(null);
    else setErrore(esito.errore);
  };
  const apriNuova = () => {
    setNuova(true);
    setNomeNuova("");
    setColoreNuova(coloreLibero(dati.categorie.map((c) => c.colore)));
    setParoleNuova("");
    setErrore("");
  };
  const crea = () => {
    const esito = esegui((d, ctx) => creaCategoria(d, nomeNuova, coloreNuova, paroleNuova.split(","), ctx));
    if (esito.ok) setNuova(false);
    else setErrore(esito.errore);
  };
  const elimina = () => {
    if (!inModifica) return;
    const esito = esegui((d, ctx) => eliminaCategoria(d, inModifica, ctx));
    if (esito.ok) setInModifica(null);
    else setErrore(esito.errore);
  };
  const aggiungi = () => {
    const testo = testoRegola.trim().toLowerCase();
    if (!testo || !perRegola) return;
    const esito = esegui((d, ctx) => aggiungiRegola(d, testo, perRegola.nome, ctx));
    if (esito.ok) {
      setTestoRegola("");
      setErroreRegola("");
    } else setErroreRegola(esito.errore);
  };

  return (
    <>
      <div style={stile("display: grid; grid-template-columns: " + (dueColonne ? "minmax(0, 1fr) minmax(0, 1fr)" : "minmax(0, 1fr)") + "; gap: 16px; align-items: stretch")}>
        <div style={stile("display: contents")}>
          <section style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 8px 16px")}>
            <button type="button" onClick={apriNuova} style={stile(NUOVA)}>
              + Nuova categoria
            </button>
            <ul style={stile("list-style: none; margin: 0; padding: 0")}>
              {ordinate.map((k, i) => {
                const aperta = k.nome === inModifica;
                const quanti = dati.movimenti.filter((m) => m.categoria === k.nome).length;
                return (
                  <li key={k.nome}>
                    <button
                      type="button"
                      aria-pressed={aperta}
                      onClick={() => apri(k.nome, k.colore)}
                      style={{
                        ...stile("display: grid; grid-template-columns: 14px 1fr auto; gap: 12px; align-items: center; width: 100%; height: 52px; padding: 0 12px; border: 0; border-radius: 12px; text-align: left; color: var(--ink); cursor: pointer; " + (i ? "border-top: 1px solid var(--line); " : "")),
                        ...(aperta ? { background: "var(--chip)", boxShadow: `inset 4px 0 0 ${k.colore}` } : { background: "transparent" }),
                      }}
                    >
                      <span aria-hidden="true" style={{ ...stile("width: 14px; height: 14px; border-radius: 50%"), background: k.colore }} />
                      <span style={stile("font-size: 14px; font-weight: 500")}>{k.nome}</span>
                      <span style={stile("font-size: 13px; color: var(--ink3)")}>{`${quanti} mov.`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          <section aria-label="Regole" style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 12px")}>
            <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Regole</h2>
            <p style={stile("margin: 0; font-size: 13px; color: var(--ink2)")}>Se la descrizione contiene il testo, il movimento va nella categoria. Nascono anche quando scegli la categoria di un movimento.</p>
            <ul style={stile("list-style: none; margin: 0; padding: 0")}>
              {dati.regole.map((r, i) => (
                <li key={`${r.testo}|${r.categoria}|${i}`} style={stile("display: grid; grid-template-columns: 1fr 44px; gap: 8px; align-items: center; min-height: 52px; border-top: 1px solid var(--line)")}>
                  <span style={stile("display: flex; flex-direction: column; gap: 2px; min-width: 0")}>
                    <span style={stile("font-size: 14px; font-weight: 500")}>{`contiene «${r.testo}»`}</span>
                    <span style={stile("font-size: 12px; color: var(--ink3)")}>{`→ ${r.categoria} · ${r.origine ?? "di partenza"}`}</span>
                  </span>
                  <button type="button" aria-label={`Elimina la regola ${r.testo}`} onClick={() => esegui((d, ctx) => eliminaRegola(d, r.testo, r.categoria, ctx))} style={stile("width: 44px; height: 44px; border: 0; border-radius: 10px; background: transparent; color: var(--ink3); font-size: 20px; cursor: pointer")}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <div style={stile("display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 200px) auto; gap: 8px")}>
              <label style={stile("position: relative; display: flex")}>
                <span className="nascosto">Testo della nuova regola</span>
                <input type="text" placeholder="Testo da cercare, es. farmacia" value={testoRegola} onChange={(e) => setTestoRegola(e.currentTarget.value)} style={stile("flex: 1; min-width: 0; min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 15px")} />
              </label>
              <div style={stile("position: relative; display: flex; min-width: 0")}>
                <button type="button" aria-haspopup="listbox" aria-expanded={menuRegola} aria-label={`Categoria della nuova regola: ${perRegola?.nome}`} onClick={() => setMenuRegola(!menuRegola)} style={stile("flex: 1; min-width: 0; min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 14px; display: flex; align-items: center; gap: 8px; cursor: pointer; text-align: left")}>
                  <span aria-hidden="true" style={{ ...stile("flex-shrink: 0; width: 10px; height: 10px; border-radius: 50%"), background: perRegola?.colore }} />
                  <span style={stile("flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap")}>{perRegola?.nome}</span>
                  <IconaGiu />
                </button>
                {menuRegola && (
                  <Tendina
                    titolo="Categoria della nuova regola"
                    voci={ordinate.map((c) => ({ valore: c.nome, nome: c.nome, colore: c.colore }))}
                    scelta={perRegola?.nome ?? ""}
                    scegli={(v) => {
                      setCategoriaRegola(v);
                      setMenuRegola(false);
                    }}
                    chiudi={() => setMenuRegola(false)}
                    versoAlto
                    larghezza="100%"
                  />
                )}
              </div>
              <button type="button" onClick={aggiungi} style={stile("min-height: 44px; padding: 0 16px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 13px; font-weight: 600; white-space: nowrap; cursor: pointer")}>Aggiungi</button>
            </div>
            {erroreRegola && <span role="alert" style={stile(ERRORE)}>{erroreRegola}</span>}
          </section>
        </div>
      </div>

      {categoria && (
        <FoglioGrande titolo={`Modifica «${categoria.nome}»`} chiudi={() => setInModifica(null)}>
          <label style={stile(ETICHETTA)}>
            Nome
            <input type="text" value={nome} onChange={(e) => setNome(e.currentTarget.value)} style={stile(CAMPO)} />
          </label>
          <SceltaColore colore={colore} scegli={setColore} />
          <span style={stile("font-size: 12px; color: var(--ink3)")}>
            {categoria.predefinita ? "Le categorie di partenza si possono ricolorare, non rinominare né eliminare." : "Eliminandola, i suoi movimenti tornano da controllare."}
          </span>
          {errore && <span role="alert" style={stile(ERRORE)}>{errore}</span>}
          <div style={stile("display: flex; gap: 8px")}>
            <button type="button" onClick={salva} style={stile(PRIMARIO)}>Salva</button>
            <button
              type="button"
              onClick={elimina}
              disabled={categoria.predefinita}
              style={stile("min-height: 44px; padding: 0 24px; border-radius: 10px; background: var(--card); font-size: 14px; font-weight: 600; " + (categoria.predefinita ? "border: 1px solid var(--line); color: var(--ink3); opacity: 0.6" : "border: 1px solid var(--neg); color: var(--neg); cursor: pointer"))}
            >
              Elimina
            </button>
          </div>
        </FoglioGrande>
      )}

      {nuova && (
        <FoglioGrande titolo="Nuova categoria" chiudi={() => setNuova(false)}>
          <label style={stile(ETICHETTA)}>
            Nome
            <input type="text" placeholder="Per esempio: Palestra" value={nomeNuova} onChange={(e) => setNomeNuova(e.currentTarget.value)} style={stile(CAMPO)} />
          </label>
          <SceltaColore colore={coloreNuova} scegli={setColoreNuova} />
          <label style={stile(ETICHETTA)}>
            Parole che la riconoscono (separate da virgola)
            <input type="text" placeholder="palestra, mcfit" value={paroleNuova} onChange={(e) => setParoleNuova(e.currentTarget.value)} style={stile(CAMPO)} />
          </label>
          <span style={stile("font-size: 12px; color: var(--ink3)")}>Sposta anche i movimenti passati che contengono queste parole.</span>
          {errore && <span role="alert" style={stile(ERRORE)}>{errore}</span>}
          <button type="button" onClick={crea} style={stile(PRIMARIO)}>Crea</button>
        </FoglioGrande>
      )}
    </>
  );
}
