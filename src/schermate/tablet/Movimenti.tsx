// Movimenti del tablet, copiata da Tablet.dc.html (righe 180-251, calcoli 593-677): ricerca, pillole a tendina
// (Anno, Mese, Settimana, Categoria), Tutti/Entrate/Uscite, periodo e totali, avviso dei da controllare, elenco con la
// pillola della categoria. Toccando la pillola si apre il pannello per cambiarla: a destra con due colonne, sopra
// l'elenco con una. Salvando nasce anche la regola, come dice il mockup (stesse regole del PC).
// Ricerca, filtri e movimento aperto sono gli stessi del telefono (useRicordato), così restano girando il tablet.
import { useState } from "react";
import { cambiaCategoriaMovimento } from "../../casi-uso/modifiche";
import { settimaneDelMese } from "../../dominio/calendario";
import { filtraMovimenti } from "../../dominio/movimenti";
import { COLORE_DA_CONTROLLARE, DA_CONTROLLARE, TRASFERIMENTO, type Movimento } from "../../dominio/tipi";
import { euro, giornoCorto, MESI } from "../formato";
import { IconaCerca, IconaGiu } from "../icone";
import { categorieDelMese } from "../ordine";
import { useRicordato } from "../Ricordi";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";
import { chip, pillola, segmento, Tendina } from "./comuni";

type Chiave = "anno" | "mese" | "settimana" | "categoria";
type Voce = { valore: string; nome: string; colore?: string | null };
const TITOLI: Record<Chiave, string> = { anno: "Anno", mese: "Mese", settimana: "Settimana", categoria: "Categoria" };

export function Movimenti({ conto, dueColonne }: { conto: string | null; dueColonne: boolean }) {
  const { dati, istantanea, esegui } = useStatoApp();
  const annoOggi = istantanea.oggi.slice(0, 4);
  const meseOggi = istantanea.oggi.slice(5, 7);
  const [testo, setTesto] = useRicordato("movimenti.testo", "");
  const [anno, setAnno] = useRicordato("movimenti.anno", annoOggi);
  const [mese, setMese] = useRicordato("movimenti.mese", meseOggi);
  const [settimana, setSettimana] = useRicordato("movimenti.settimana", "tutto");
  const [categoria, setCategoria] = useRicordato("movimenti.categoria", "tutte");
  const [tipo, setTipo] = useRicordato<"tutti" | "entrate" | "uscite">("movimenti.tipo", "tutti");
  const [aperto, setAperto] = useRicordato<string | null>("movimenti.aperto", null);
  const [menu, setMenu] = useState<Chiave | null>(null);
  const [sceltaCategoria, setSceltaCategoria] = useState<string | null>(null);

  const nomeConto = (id: string) => dati.conti.find((c) => c.id === id)?.nome ?? id;
  const coloreCategoria = (nome: string | null) => (nome === null ? COLORE_DA_CONTROLLARE : dati.categorie.find((c) => c.nome === nome)?.colore ?? "#a8a49c");
  const ordinate = categorieDelMese(dati, istantanea.oggi.slice(0, 7));
  const trasf = (m: Movimento) => m.categoria === TRASFERIMENTO;
  const daControllare = dati.movimenti.filter((m) => m.categoria === null).length;
  const soloDaControllare = categoria === "da-controllare" && mese === "tutti";

  const settimaneDelMeseScelto = mese === "tutti" ? [] : settimaneDelMese(Number(anno), Number(mese));
  const righe = filtraMovimenti(dati, {
    anno: Number(anno),
    mese: mese === "tutti" ? undefined : Number(mese),
    settimanaInizio: mese === "tutti" || settimana === "tutto" ? undefined : settimana,
    conto: conto ?? undefined,
    categoria: categoria === "tutte" ? undefined : categoria === "da-controllare" ? DA_CONTROLLARE : categoria,
    testo: testo.trim() || undefined,
  }).filter((m) => tipo === "tutti" || (!trasf(m) && (tipo === "entrate" ? m.importo > 0 : m.importo < 0)));
  const entrate = righe.filter((m) => !trasf(m) && m.importo > 0).reduce((t, m) => t + m.importo, 0);
  const uscite = righe.filter((m) => !trasf(m) && m.importo < 0).reduce((t, m) => t + m.importo, 0);

  const anni = [...new Set(dati.movimenti.map((m) => m.data.slice(0, 4)))].sort().reverse();
  const ultimoMese = anno === annoOggi ? Number(meseOggi) : 12;
  const elenchi: Record<Chiave, Voce[]> = {
    anno: anni.map((a) => ({ valore: a, nome: a })),
    mese: [{ valore: "tutti", nome: "Tutti i mesi" }].concat(Array.from({ length: ultimoMese }, (_, i) => ({ valore: String(ultimoMese - i).padStart(2, "0"), nome: MESI[ultimoMese - i - 1] }))),
    settimana: [{ valore: "tutto", nome: "Tutto il mese" }].concat(
      settimaneDelMeseScelto.map((s) => ({ valore: s.inizio, nome: `${Number(s.inizio.slice(8, 10))}–${Number(s.fine.slice(8, 10))} ${MESI[Number(mese) - 1].slice(0, 3).toLowerCase()}` })),
    ),
    categoria: [
      { valore: "tutte", nome: "Tutte le categorie" },
      { valore: "da-controllare", nome: DA_CONTROLLARE, colore: "var(--avvisoInk)" },
      ...ordinate.map((c) => ({ valore: c.nome, nome: c.nome, colore: c.colore })),
    ],
  };
  const valori: Record<Chiave, string> = { anno, mese, settimana, categoria };
  const nomeVoce = (chiave: Chiave) => (elenchi[chiave].find((v) => v.valore === valori[chiave]) ?? elenchi[chiave][0]).nome;
  const imposta = (chiave: Chiave, valore: string) => {
    setMenu(null);
    if (chiave === "anno") {
      setAnno(valore);
      setMese(valore === annoOggi ? meseOggi : "tutti");
      setSettimana("tutto");
    } else if (chiave === "mese") {
      setMese(valore);
      setSettimana("tutto");
    } else if (chiave === "settimana") setSettimana(valore);
    else setCategoria(valore);
  };
  const filtri: Chiave[] = mese === "tutti" ? ["anno", "mese", "categoria"] : ["anno", "mese", "settimana", "categoria"];

  const scelto = aperto ? righe.find((m) => m.impronta === aperto) : undefined;
  const sceltaCat = sceltaCategoria ?? scelto?.categoria ?? null;
  const salva = () => {
    if (!scelto || !sceltaCat) return;
    const esito = esegui((d, ctx) => cambiaCategoriaMovimento(d, scelto.impronta, sceltaCat, true, ctx));
    if (esito.ok) {
      setAperto(null);
      setSceltaCategoria(null);
    }
  };
  const periodo = soloDaControllare
    ? "Da controllare, tutti i mesi"
    : mese === "tutti"
      ? `Tutto il ${anno}`
      : settimana !== "tutto"
        ? `Settimana ${nomeVoce("settimana")} ${anno}`
        : `${MESI[Number(mese) - 1]} ${anno}`;

  return (
    <div style={stile("display: grid; grid-template-columns: " + (scelto && dueColonne ? "minmax(0, 3fr) minmax(0, 2fr)" : "minmax(0, 1fr)") + "; gap: 16px; align-items: start")}>
      <section style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 16px; display: flex; flex-direction: column; gap: 12px; min-width: 0")}>
        <label style={stile("display: flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink3)")}>
          <IconaCerca />
          <span className="nascosto">Cerca</span>
          <input type="search" placeholder="Cerca negozio o nota" value={testo} onChange={(e) => setTesto(e.currentTarget.value)} style={stile("flex: 1; min-width: 0; border: 0; outline: none; background: transparent; color: var(--ink); font-size: 15px")} />
        </label>
        <div style={stile("display: flex; flex-wrap: wrap; align-items: center; gap: 8px")}>
          {filtri.map((chiave) => {
            const attiva = (chiave === "categoria" && categoria !== "tutte") || (chiave === "settimana" && settimana !== "tutto");
            const etichetta = chiave === "categoria" && categoria === "tutte" ? "Categoria" : chiave === "settimana" && settimana === "tutto" ? "Settimana" : nomeVoce(chiave);
            return (
              <div key={chiave} style={stile("position: relative")}>
                <button type="button" aria-haspopup="listbox" aria-expanded={menu === chiave} aria-label={`${TITOLI[chiave]}: ${nomeVoce(chiave)}`} onClick={() => setMenu(menu === chiave ? null : chiave)} style={stile(pillola(attiva))}>
                  <span>{etichetta}</span>
                  <IconaGiu />
                </button>
                {menu === chiave && (
                  <Tendina titolo={TITOLI[chiave]} voci={elenchi[chiave]} scelta={valori[chiave]} scegli={(v) => imposta(chiave, v)} chiudi={() => setMenu(null)} larghezza={chiave === "categoria" ? "240px" : "200px"} />
                )}
              </div>
            );
          })}
          <div role="group" aria-label="Tipo di movimento" style={stile("display: flex; gap: 2px; padding: 2px; margin-left: auto; border-radius: 10px; background: var(--chip)")}>
            {([["tutti", "Tutti"], ["entrate", "Entrate"], ["uscite", "Uscite"]] as const).map(([id, nome]) => (
              <button key={id} type="button" aria-pressed={id === tipo} onClick={() => setTipo(id)} style={stile(segmento(id === tipo))}>
                {nome}
              </button>
            ))}
          </div>
        </div>
        <div style={stile("display: flex; justify-content: space-between; gap: 12px; padding: 0 4px; font-size: 13px; color: var(--ink2)")}>
          <strong style={stile("color: var(--ink)")}>{`${periodo} · ${righe.length} ${righe.length === 1 ? "movimento" : "movimenti"}`}</strong>
          <span>{`Entrate ${euro(entrate, true)} · Uscite ${euro(uscite, true)}`}</span>
        </div>
        {(daControllare > 0 || soloDaControllare) && (
          <div style={stile("display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 12px; background: var(--chip)")}>
            <strong style={stile("flex: 1; font-size: 14px; font-weight: 600")}>
              {soloDaControllare ? (daControllare ? "Solo i da controllare" : "Tutto controllato") : `${daControllare} ${daControllare === 1 ? "movimento da controllare" : "movimenti da controllare"}`}
            </strong>
            <button
              type="button"
              onClick={() => {
                setSceltaCategoria(null);
                if (soloDaControllare) {
                  setCategoria("tutte");
                  setAnno(annoOggi);
                  setMese(meseOggi);
                } else {
                  setCategoria("da-controllare");
                  setAnno(annoOggi);
                  setMese("tutti");
                }
                setSettimana("tutto");
              }}
              style={stile("min-height: 40px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 13px; font-weight: 600; cursor: pointer")}
            >
              {soloDaControllare ? "Mostra tutti" : "Controlla"}
            </button>
          </div>
        )}
        <ul style={stile("list-style: none; margin: 0; padding: 0")}>
          {righe.map((m, i) => {
            const qui = scelto?.impronta === m.impronta;
            return (
              <li key={m.impronta} style={stile("display: grid; grid-template-columns: 12px minmax(0, 1fr) auto; gap: 12px; align-items: center; min-height: 64px; padding: 8px 12px; border-radius: 12px; color: var(--ink); " + (qui ? "background: var(--chip)" : "background: transparent") + (i ? "; border-top: 1px solid var(--line)" : ""))}>
                <span aria-hidden="true" style={{ ...stile("width: 12px; height: 12px; border-radius: 50%"), background: coloreCategoria(m.categoria) }} />
                <span style={stile("display: flex; flex-direction: column; align-items: flex-start; gap: 4px; min-width: 0")}>
                  <span style={stile("font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%")}>{m.descrizione}</span>
                  <span style={stile("display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12px; color: var(--ink3)")}>
                    <span>{`${giornoCorto(m.data)} · ${nomeConto(m.conto)}`}</span>
                    <button
                      type="button"
                      aria-pressed={qui}
                      aria-label={`Categoria di ${m.descrizione}: ${m.categoria ?? "da controllare"}. Tocca per cambiarla`}
                      onClick={() => {
                        setAperto(m.impronta);
                        setSceltaCategoria(null);
                      }}
                      style={stile("display: inline-flex; align-items: center; gap: 4px; min-height: 28px; padding: 0 8px 0 10px; border-radius: 14px; font-size: 12px; font-weight: 600; cursor: pointer; " + (m.categoria ? "border: 1px solid var(--line); background: var(--card); color: var(--ink2)" : "border: 1px solid var(--avvisoInk); background: var(--card); color: var(--avvisoInk)"))}
                    >
                      {m.categoria ?? DA_CONTROLLARE}
                      <IconaGiu misura={14} />
                    </button>
                  </span>
                </span>
                <span style={{ ...stile("font-size: 14px; font-weight: 600; white-space: nowrap"), color: trasf(m) ? "var(--ink3)" : m.importo > 0 ? "var(--pos)" : "var(--ink)" }}>{euro(m.importo, true)}</span>
              </li>
            );
          })}
        </ul>
        {righe.length === 0 && <p style={stile("margin: 24px 0; text-align: center; font-size: 14px; color: var(--ink3)")}>Nessun movimento con questi filtri.</p>}
      </section>

      {scelto && (
        <section aria-label="Da controllare: scegli la categoria" style={stile((dueColonne ? "position: sticky; top: 0; z-index: 1; " : "order: -1; ") + "background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 24px; display: flex; flex-direction: column; gap: 16px; align-self: start; min-width: 0")}>
          <div style={stile("display: flex; justify-content: space-between; align-items: center; gap: 12px")}>
            <span style={stile("font-size: 13px; font-weight: 600; color: " + (scelto.categoria ? "var(--ink2)" : "var(--avvisoInk)"))}>{scelto.categoria ? "Cambia categoria" : DA_CONTROLLARE}</span>
            <button
              type="button"
              aria-label="Chiudi"
              onClick={() => {
                setAperto(null);
                setSceltaCategoria(null);
              }}
              style={stile("width: 44px; height: 44px; margin: -12px -12px -12px 0; border: 0; border-radius: 10px; background: transparent; color: var(--ink2); font-size: 22px; cursor: pointer")}
            >
              ×
            </button>
          </div>
          <div style={stile("display: flex; justify-content: space-between; gap: 12px")}>
            <div style={stile("display: flex; flex-direction: column; gap: 4px")}>
              <h2 style={stile("margin: 0; font-size: 20px; font-weight: 600")}>{scelto.descrizione}</h2>
              <span style={stile("font-size: 13px; color: var(--ink2)")}>{`${giornoCorto(scelto.data)} · ${nomeConto(scelto.conto)}`}</span>
            </div>
            <strong style={stile("font-size: 22px; font-weight: 700; white-space: nowrap")}>{euro(scelto.importo, true)}</strong>
          </div>
          <h3 style={stile("margin: 0; font-size: 13px; font-weight: 600; color: var(--ink2)")}>Categoria</h3>
          <div role="group" aria-label="Scegli la categoria" style={stile("display: flex; flex-wrap: wrap; gap: 8px")}>
            {ordinate.map((k) => (
              <button key={k.nome} type="button" aria-pressed={k.nome === sceltaCat} onClick={() => setSceltaCategoria(k.nome)} style={stile(chip(k.nome === sceltaCat))}>
                <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 50%"), background: k.colore }} />
                {k.nome}
              </button>
            ))}
          </div>
          <span style={stile("font-size: 12px; color: var(--ink3)")}>Salvando si crea anche la regola per i movimenti con la stessa descrizione.</span>
          <button type="button" onClick={salva} style={stile("align-self: flex-start; min-height: 44px; padding: 0 24px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; cursor: pointer")}>Salva</button>
        </section>
      )}
    </div>
  );
}
