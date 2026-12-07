// Movimenti del telefono, copiata da Movimenti.dc.html del mockup approvato: ricerca, pillole Anno/Mese/Categoria
// con il foglio della scelta, banche, Tutti/Entrate/Uscite, avviso dei da controllare, riepilogo, giorni, e il foglio
// del movimento per cambiare la categoria (con «Anche per i prossimi», che crea la regola come il PC).
import { useState } from "react";
import { cambiaCategoriaMovimento } from "../../casi-uso/modifiche";
import { filtraMovimenti } from "../../dominio/movimenti";
import { categoriaPer, parolaChiave } from "../../dominio/regole";
import { COLORE_DA_CONTROLLARE, DA_CONTROLLARE, TRASFERIMENTO, type Movimento } from "../../dominio/tipi";
import { Foglio, Maniglia } from "../comuni/Foglio";
import { Interruttore } from "../comuni/Interruttore";
import { RigaScorrevole } from "../comuni/RigaScorrevole";
import { euro, giornoLungo, MESI } from "../formato";
import { IconaAttenzione, IconaCerca, IconaGiu, IconaSpunta } from "../icone";
import { useRicordato } from "../Ricordi";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";

type Chiave = "anno" | "mese" | "categoria";
type Voce = { valore: string; nome: string };

const PILLOLA = "display: inline-flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; min-height: 40px; padding: 0 12px 0 16px; border-radius: 20px; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; ";
const PIENA = "border: 1px solid var(--chipOn); background: var(--chipOn); color: var(--chipOnInk)";
const VUOTA = "border: 1px solid var(--lineC); background: var(--card); color: var(--ink)";
const BANCA = "display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px; border-radius: 20px; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; ";
const BANCA_NO = "border: 1px solid var(--lineC); background: var(--card); color: var(--ink2)";
const SEGMENTO = "min-height: 32px; border-radius: 8px; border: 0; font-size: 13px; font-weight: 600; cursor: pointer; ";
const VOCE_MENU = "display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; padding: 0 16px; border: 0; border-radius: 12px; font-size: 15px; text-align: left; cursor: pointer; color: var(--ink); ";

export function Movimenti() {
  const { dati, istantanea, esegui } = useStatoApp();
  const annoOggi = istantanea.oggi.slice(0, 4);
  const meseOggi = istantanea.oggi.slice(5, 7);
  const [tipo, setTipo] = useRicordato<"tutti" | "entrate" | "uscite">("movimenti.tipo", "tutti");
  const [testo, setTesto] = useRicordato("movimenti.testo", "");
  const [anno, setAnno] = useRicordato("movimenti.anno", annoOggi);
  const [mese, setMese] = useRicordato("movimenti.mese", meseOggi);
  const [conto, setConto] = useState("tutti");
  const [categoria, setCategoria] = useRicordato("movimenti.categoria", "tutte");
  const [, setSettimana] = useRicordato("movimenti.settimana", "tutto"); // la settimana la sceglie solo il tablet
  const [menu, setMenu] = useState<Chiave | null>(null);
  // testo, filtri e movimento aperto sono gli stessi del tablet: girando restano
  const [aperto, setAperto] = useRicordato<string | null>("movimenti.aperto", null);
  const [scelta, setScelta] = useState<string | null>(() => dati.movimenti.find((x) => x.impronta === aperto)?.categoria ?? null);
  const [regola, setRegola] = useState(true);

  const nomeConto = (id: string) => dati.conti.find((c) => c.id === id)?.nome ?? id;
  const coloreCategoria = (nome: string | null) => (nome === null ? COLORE_DA_CONTROLLARE : dati.categorie.find((c) => c.nome === nome)?.colore ?? "#a8a49c");
  const categorieOrdinate = [...dati.categorie].sort((a, b) => a.nome.localeCompare(b.nome, "it"));
  const daControllare = dati.movimenti.filter((m) => m.categoria === null).length;
  const trasf = (m: Movimento) => m.categoria === TRASFERIMENTO;

  const visibili = filtraMovimenti(dati, {
    anno: Number(anno),
    mese: mese === "tutti" ? undefined : Number(mese),
    conto: conto === "tutti" ? undefined : conto,
    categoria: categoria === "tutte" ? undefined : categoria === "da-controllare" ? DA_CONTROLLARE : categoria,
    testo: testo.trim() || undefined,
  }).filter((m) => tipo === "tutti" || (!trasf(m) && (tipo === "entrate" ? m.importo > 0 : m.importo < 0)));

  const giorni: { titolo: string; righe: Movimento[] }[] = [];
  for (const m of visibili) {
    const titolo = giornoLungo(m.data, mese === "tutti" || anno !== annoOggi);
    const ultimo = giorni.at(-1);
    if (ultimo && ultimo.titolo === titolo) ultimo.righe.push(m);
    else giorni.push({ titolo, righe: [m] });
  }
  const entrate = visibili.filter((m) => !trasf(m) && m.importo > 0).reduce((t, m) => t + m.importo, 0);
  const uscite = visibili.filter((m) => !trasf(m) && m.importo < 0).reduce((t, m) => t + m.importo, 0);

  const anni = [...new Set(dati.movimenti.map((m) => m.data.slice(0, 4)))].sort().reverse();
  const ultimoMese = anno === annoOggi ? Number(meseOggi) : 12;
  const elenchi: Record<Chiave, { titolo: string; voci: Voce[] }> = {
    anno: { titolo: "Anno", voci: anni.map((a) => ({ valore: a, nome: a })) },
    mese: {
      titolo: "Mese",
      voci: [{ valore: "tutti", nome: "Tutti i mesi" }].concat(
        Array.from({ length: ultimoMese }, (_, i) => ({ valore: String(ultimoMese - i).padStart(2, "0"), nome: MESI[ultimoMese - i - 1] })),
      ),
    },
    categoria: {
      titolo: "Categoria",
      voci: [{ valore: "tutte", nome: "Tutte le categorie" }, { valore: "da-controllare", nome: DA_CONTROLLARE }].concat(categorieOrdinate.map((c) => ({ valore: c.nome, nome: c.nome }))),
    },
  };
  const valori: Record<Chiave, string> = { anno, mese, categoria };
  const imposta = (chiave: Chiave, valore: string) => {
    setMenu(null);
    if (chiave === "anno") {
      setAnno(valore);
      setMese(valore === annoOggi ? meseOggi : "tutti");
      setSettimana("tutto");
    } else if (chiave === "mese") {
      setMese(valore);
      setSettimana("tutto");
    }
    else setCategoria(valore);
  };

  const m = aperto ? dati.movimenti.find((x) => x.impronta === aperto) : undefined;
  const parola = m ? parolaChiave(m.descrizione) : null;
  const simili = m && parola && scelta
    ? dati.movimenti.filter((x) => x.impronta !== m.impronta && x.categoria === null && !x.categoriaManuale && categoriaPer(x.descrizione, [{ testo: parola, categoria: scelta }])).length
    : 0;
  const salva = () => {
    if (m && scelta) esegui((d, ctx) => cambiaCategoriaMovimento(d, m.impronta, scelta, regola, ctx));
    setAperto(null);
  };
  const nomePeriodo = mese === "tutti" ? `Tutto il ${anno}` : `${MESI[Number(mese) - 1]} ${anno}`;
  const soloDaControllare = categoria === "da-controllare";

  return (
    <>
      <div style={stile("flex: 1; overflow-y: auto; display: flex; flex-direction: column")}>
        <header style={stile("display: flex; flex-direction: column; gap: 12px; padding: 16px 0 8px; flex-shrink: 0")}>
          <h1 style={stile("margin: 0; padding: 0 16px; font-size: 28px; line-height: 1.2; font-weight: 700; letter-spacing: -0.01em")}>Movimenti</h1>
          <label style={stile("display: flex; align-items: center; gap: 8px; min-height: 40px; margin: 0 16px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink3)")}>
            <IconaCerca />
            <span className="nascosto">Cerca</span>
            <input type="search" placeholder="Cerca negozio o nota" value={testo} onInput={(e) => setTesto(e.currentTarget.value)} onChange={(e) => setTesto(e.currentTarget.value)} style={stile("flex: 1; min-width: 0; border: 0; outline: none; background: transparent; color: var(--ink); font-size: 15px")} />
          </label>
          <div role="group" aria-label="Filtri" style={stile("display: grid; grid-template-columns: auto auto minmax(0, 1fr); gap: 8px; padding: 0 16px")}>
            {(["anno", "mese", "categoria"] as Chiave[]).map((chiave) => {
              const voce = elenchi[chiave].voci.find((v) => v.valore === valori[chiave]) ?? elenchi[chiave].voci[0];
              const attivo = chiave === "categoria" && categoria !== "tutte";
              return (
                <button key={chiave} type="button" aria-haspopup="dialog" aria-label={`${elenchi[chiave].titolo}: ${voce.nome}`} onClick={() => setMenu(chiave)} style={stile(PILLOLA + (attivo ? PIENA : VUOTA))}>
                  <span style={stile("min-width: 0; overflow: hidden; text-overflow: ellipsis")}>{chiave === "categoria" && categoria === "tutte" ? "Categoria" : voce.nome}</span>
                  <IconaGiu />
                </button>
              );
            })}
          </div>
          <RigaScorrevole etichetta="Scegli la banca" style={stile("display: flex; gap: 8px; overflow-x: auto; padding: 0 16px")}>
            {[{ id: "tutti", nome: "Tutti i conti", colore: "#9aa4b2" }, ...dati.conti].map((b) => (
              <button key={b.id} type="button" aria-pressed={b.id === conto} onClick={() => setConto(b.id)} style={stile(BANCA + (b.id === conto ? PIENA : BANCA_NO))}>
                <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 50%"), background: b.colore }} />
                {b.nome}
              </button>
            ))}
          </RigaScorrevole>
          <div role="group" aria-label="Tipo di movimento" style={stile("display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px; margin: 0 16px; padding: 2px; border-radius: 10px; background: var(--chip)")}>
            {([["tutti", "Tutti"], ["entrate", "Entrate"], ["uscite", "Uscite"]] as const).map(([id, nome]) => (
              <button key={id} type="button" aria-pressed={id === tipo} onClick={() => setTipo(id)} style={stile(SEGMENTO + (id === tipo ? "background: var(--card); color: var(--ink); box-shadow: 0 1px 2px rgba(15,23,42,.12)" : "background: transparent; color: var(--ink2)"))}>
                {nome}
              </button>
            ))}
          </div>
          {(daControllare > 0 || soloDaControllare) && (
            <section aria-label="Da controllare" style={{ ...stile("display: flex; align-items: center; gap: 12px; margin: 0 16px; padding: 12px; border-radius: 16px; background: var(--chip)"), border: `1px solid ${soloDaControllare ? "var(--ink)" : "var(--line)"}` }}>
              <span aria-hidden="true" style={stile("width: 36px; height: 36px; flex-shrink: 0; border-radius: 10px; background: var(--card); color: var(--avvisoInk); display: flex; align-items: center; justify-content: center")}>
                <IconaAttenzione />
              </span>
              <span style={stile("flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0")}>
                <strong style={stile("font-size: 14px; font-weight: 600")}>
                  {soloDaControllare ? (daControllare ? "Stai vedendo solo i da controllare" : "Tutto controllato") : `${daControllare} ${daControllare === 1 ? "movimento da controllare" : "movimenti da controllare"}`}
                </strong>
                <span style={stile("font-size: 12px; color: var(--ink2)")}>
                  {soloDaControllare ? (daControllare ? "Di tutti i mesi. Toccane uno per scegliere la categoria." : "Ogni movimento ha la sua categoria.") : "Spese o entrate che nessuna regola riconosce"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  if (soloDaControllare) {
                    setCategoria("tutte");
                    setMese(meseOggi);
                    setAnno(annoOggi);
                  } else {
                    setCategoria("da-controllare");
                    setMese("tutti");
                    setAnno(annoOggi);
                    setConto("tutti");
                    setTipo("tutti");
                  }
                }}
                style={stile("min-height: 40px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 13px; font-weight: 600; white-space: nowrap; cursor: pointer")}
              >
                {soloDaControllare ? "Mostra tutti" : "Controlla"}
              </button>
            </section>
          )}
          <section aria-label="Riepilogo" style={stile("display: flex; flex-direction: column; gap: 4px; margin: 0 16px; padding: 12px 16px; background: var(--card); border: 1px solid var(--line); border-radius: 16px")}>
            <strong style={stile("font-size: 14px; font-weight: 600")}>{`${nomePeriodo} · ${visibili.length} ${visibili.length === 1 ? "movimento" : "movimenti"}`}</strong>
            <dl style={stile("margin: 0; display: grid; grid-template-columns: 1fr auto; gap: 2px 16px; font-size: 13px")}>
              <dt style={stile("color: var(--ink2)")}>Entrate</dt>
              <dd style={stile("margin: 0; text-align: right; font-weight: 600; color: var(--pos)")}>{euro(entrate, true)}</dd>
              <dt style={stile("color: var(--ink2)")}>Uscite</dt>
              <dd style={stile("margin: 0; text-align: right; font-weight: 600; color: var(--ink)")}>{euro(uscite, true)}</dd>
            </dl>
          </section>
        </header>

        <main style={stile("padding: 0 16px 16px; display: flex; flex-direction: column; gap: 16px")}>
          {giorni.map((g) => (
            <section key={g.titolo} style={stile("display: flex; flex-direction: column; gap: 4px")}>
              <h2 style={stile("margin: 0; padding: 4px; font-size: 13px; font-weight: 600; color: var(--ink2)")}>{g.titolo}</h2>
              <ul style={stile("list-style: none; margin: 0; padding: 0 16px; background: var(--card); border: 1px solid var(--line); border-radius: 16px")}>
                {g.righe.map((r, i) => {
                  const nulla = r.categoria === null;
                  return (
                    <li key={r.impronta} style={i ? stile("border-top: 1px solid var(--line)") : undefined}>
                      <button
                        type="button"
                        onClick={() => {
                          setAperto(r.impronta);
                          setScelta(r.categoria);
                          setRegola(true);
                        }}
                        style={stile("display: grid; grid-template-columns: 36px 1fr auto; gap: 12px; align-items: center; width: 100%; padding: 12px 0; min-height: 48px; border: 0; background: transparent; text-align: left; font-family: inherit; color: var(--ink); cursor: pointer")}
                      >
                        <span aria-hidden="true" style={stile("width: 36px; height: 36px; border-radius: 10px; background: var(--chip); display: flex; align-items: center; justify-content: center")}>
                          <span style={{ ...stile("width: 12px; height: 12px; border-radius: 50%"), background: coloreCategoria(r.categoria) }} />
                        </span>
                        <span style={stile("display: flex; flex-direction: column; gap: 2px; min-width: 0")}>
                          <span style={stile("font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis")}>{r.descrizione}</span>
                          <span style={stile("font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; " + (nulla ? "color: var(--avvisoInk); font-weight: 600" : "color: var(--ink3)"))}>
                            {`${r.categoria ?? DA_CONTROLLARE} · ${nomeConto(r.conto)}`}
                          </span>
                        </span>
                        <span style={{ ...stile("font-size: 14px; font-weight: 600; white-space: nowrap"), color: trasf(r) ? "var(--ink3)" : r.importo > 0 ? "var(--pos)" : "var(--ink)" }}>{euro(r.importo, true)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {giorni.length === 0 && <p style={stile("margin: 24px 0; text-align: center; font-size: 14px; color: var(--ink3)")}>Nessun movimento con questi filtri.</p>}
        </main>
      </div>

      {menu && (
        <Foglio etichetta={elenchi[menu].titolo} etichettaVelo="Chiudi il menu" chiudi={() => setMenu(null)} stileFoglio="background: var(--card); border-radius: 28px 28px 0 0; padding: 12px 12px 24px; max-height: 560px; display: flex; flex-direction: column; gap: 4px">
          <Maniglia conSpazio />
          <h2 style={stile("margin: 0 8px 8px; font-size: 16px; font-weight: 600")}>{elenchi[menu].titolo}</h2>
          <div style={stile("overflow-y: auto; display: flex; flex-direction: column; gap: 2px")}>
            {elenchi[menu].voci.map((v) => {
              const sc = v.valore === valori[menu];
              return (
                <button key={v.valore} type="button" aria-pressed={sc} onClick={() => imposta(menu, v.valore)} style={stile(VOCE_MENU + (sc ? "background: var(--chip); font-weight: 600" : "background: transparent; font-weight: 400"))}>
                  <span>{v.nome}</span>
                  {sc && <IconaSpunta />}
                </button>
              );
            })}
          </div>
        </Foglio>
      )}

      {m && (
        <Foglio etichetta="Movimento" chiudi={() => setAperto(null)} livello={6} stileFoglio="background: var(--card); border-radius: 28px 28px 0 0; padding: 12px 20px 24px; max-height: 720px; overflow-y: auto; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px">
          <Maniglia />
          <div style={stile("display: flex; justify-content: space-between; align-items: flex-start; gap: 12px")}>
            <div style={stile("display: flex; flex-direction: column; gap: 4px; min-width: 0")}>
              <h2 style={stile("margin: 0; font-size: 20px; font-weight: 600")}>{m.descrizione}</h2>
              <span style={stile("font-size: 13px; color: var(--ink2)")}>{`${giornoLungo(m.data)} · ${nomeConto(m.conto)}`}</span>
            </div>
            <strong style={stile("font-size: 22px; font-weight: 700; white-space: nowrap")}>{euro(m.importo, true)}</strong>
          </div>
          <div style={stile("display: flex; flex-direction: column; gap: 8px")}>
            <h3 style={stile("margin: 0; font-size: 13px; font-weight: 600; color: var(--ink2)")}>Categoria</h3>
            <div role="group" aria-label="Scegli la categoria" style={stile("display: flex; flex-wrap: wrap; gap: 8px")}>
              {categorieOrdinate.map((k) => (
                <button key={k.nome} type="button" aria-pressed={k.nome === scelta} onClick={() => setScelta(k.nome)} style={stile("display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px; border-radius: 20px; font-size: 14px; font-weight: 600; cursor: pointer; " + (k.nome === scelta ? PIENA : BANCA_NO))}>
                  <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 50%"), background: k.colore }} />
                  {k.nome}
                </button>
              ))}
            </div>
          </div>
          <div style={stile("display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 56px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line)")}>
            <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
              <span style={stile("font-size: 14px; font-weight: 500")}>Anche per i prossimi</span>
              <span style={stile("font-size: 12px; color: var(--ink3)")}>
                {!regola
                  ? "Cambia solo questo movimento"
                  : parola
                    ? `Crea la regola «${parola}» → ${scelta ?? "la categoria scelta"}${simili ? ` e sistema ${simili} ${simili === 1 ? "movimento simile" : "movimenti simili"}` : ""}`
                    : "Nella descrizione non c'è una parola per la regola: cambia solo questo movimento"}
              </span>
            </span>
            <Interruttore acceso={regola} etichetta="Crea una regola per i movimenti simili" cambia={() => setRegola(!regola)} />
          </div>
          <div style={stile("display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px")}>
            <button type="button" onClick={() => setAperto(null)} style={stile("min-height: 48px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 14px; font-weight: 600; cursor: pointer")}>Annulla</button>
            <button type="button" onClick={salva} style={stile("min-height: 48px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; cursor: pointer")}>Salva</button>
          </div>
        </Foglio>
      )}
    </>
  );
}
