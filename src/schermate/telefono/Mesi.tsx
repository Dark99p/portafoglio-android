// Mesi del telefono, copiata da Mesi.dc.html del mockup approvato: pillole dei mesi e delle banche, giudizio con i
// due riquadri, uscite per settimana divise per banca (toccabili per il dettaglio), categorie rispetto al mese prima.
// Scostamento dal mockup: le colonne sono quante le settimane vere del mese (5 o 6), non sempre 5.
import { useState } from "react";
import { mesePrecedente, mesiAllIndietro } from "../../dominio/calendario";
import { confrontoMese } from "../../dominio/confronto";
import { contiDelleSpese, riepilogoMese } from "../../dominio/riepilogo";
import { RigaScorrevole } from "../comuni/RigaScorrevole";
import { cifre, euro, MESI, meseMinuscolo, nomeMese } from "../formato";
import { useRicordato } from "../Ricordi";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";

const PILLOLA = "min-height: 40px; padding: 0 16px; border-radius: 20px; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; ";
const PIENA = "border: 1px solid var(--chipOn); background: var(--chipOn); color: var(--chipOnInk)";
const VUOTA = "border: 1px solid var(--lineC); background: var(--card); color: var(--ink2)";
const BANCA = "display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px; border-radius: 20px; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; ";
const CARTA = "background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 12px";
const RIGA_MESI = "display: flex; gap: 8px; overflow-x: auto; cursor: grab; margin: 0 -16px; padding: 0 16px";

export function Mesi() {
  const { dati, istantanea } = useStatoApp();
  const { oggi } = istantanea;
  const mesi = mesiAllIndietro(oggi, dati.movimenti.reduce((min, m) => (m.data < min ? m.data : min), oggi));
  const [mese, setMese] = useRicordato("mesi.mese", mesi[0]);
  const [banca, setBanca] = useRicordato<string | null>("mesi.banca", null);
  const [settimana, setSettimana] = useState<number | null>(null);

  const [anno, numero] = mese.split("-").map(Number);
  const prima = mesePrecedente(mese);
  const attuale = riepilogoMese(dati, anno, numero, banca);
  const delPrima = riepilogoMese(dati, Number(prima.slice(0, 4)), Number(prima.slice(5, 7)), banca);
  const confronto = confrontoMese(attuale, delPrima, mese, oggi);
  const nomePrima = meseMinuscolo(prima);
  const maiuscola = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

  const banche = dati.conti.filter((c) => contiDelleSpese(dati, null).includes(c.id));
  const visibili = banca === null ? banche : banche.filter((c) => c.id === banca);
  const settimane = attuale.perSettimana.map((s) => {
    const pezzi = visibili.map((c) => ({ id: c.id, nome: c.nome, colore: c.colore, cent: s.perConto[c.id] ?? 0 }));
    return { ...s, nome: `${Number(s.inizio.slice(8, 10))}–${Number(s.fine.slice(8, 10))}`, pezzi, totale: pezzi.reduce((t, p) => t + p.cent, 0), futura: s.inizio > oggi };
  });
  const massimoVero = Math.max(...settimane.map((s) => s.totale), 0);
  const massimo = massimoVero || 1;
  const piuCara = Math.max(0, settimane.findIndex((s) => s.totale === massimoVero));
  const scelta = settimana !== null ? settimane[settimana] : undefined;

  return (
    <>
      <header style={stile("display: flex; flex-direction: column; gap: 12px; padding: 16px 16px 8px; flex-shrink: 0")}>
        <h1 style={stile("margin: 0; font-size: 28px; line-height: 1.2; font-weight: 700; letter-spacing: -0.01em")}>{nomeMese(mese)}</h1>
        <RigaScorrevole etichetta="Scegli il mese" style={stile(RIGA_MESI)}>
          {mesi.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={m === mese}
              onClick={() => {
                setMese(m);
                setSettimana(null);
              }}
              style={stile(PILLOLA + (m === mese ? PIENA : VUOTA))}
            >
              {MESI[Number(m.slice(5, 7)) - 1]}
            </button>
          ))}
        </RigaScorrevole>
        <RigaScorrevole etichetta="Scegli la banca" style={stile(RIGA_MESI)}>
          {[{ id: null as string | null, nome: "Tutte le banche", colore: "#9aa4b2" }, ...banche].map((b) => (
            <button
              key={b.id ?? "tutte"}
              type="button"
              aria-pressed={b.id === banca}
              onClick={() => {
                setBanca(b.id);
                setSettimana(null);
              }}
              style={stile(BANCA + (b.id === banca ? PIENA : VUOTA))}
            >
              <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 50%"), background: b.colore }} />
              {b.nome}
            </button>
          ))}
        </RigaScorrevole>
      </header>

      <main style={stile("flex: 1; overflow-y: auto; padding: 8px 16px 24px; display: flex; flex-direction: column; gap: 16px")}>
        <section style={stile(CARTA)}>
          <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>
            {confronto.differenza < 0
              ? `Stai spendendo meno di ${nomePrima}: ${euro(-confronto.differenza)} in meno`
              : `Stai spendendo più di ${nomePrima}: ${euro(confronto.differenza)} in più`}
          </h2>
          <div style={stile("display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px")}>
            <div style={stile("display: flex; flex-direction: column; gap: 4px; padding: 12px; border-radius: 12px; background: var(--chip)")}>
              <span style={stile("font-size: 12px; color: var(--ink2)")}>{maiuscola(meseMinuscolo(mese))}</span>
              <strong style={stile("font-size: 22px; font-weight: 700")}>{euro(confronto.oraAttuale)}</strong>
            </div>
            <div style={stile("display: flex; flex-direction: column; gap: 4px; padding: 12px; border-radius: 12px; border: 1px solid var(--line)")}>
              <span style={stile("font-size: 12px; color: var(--ink2)")}>{maiuscola(nomePrima)}</span>
              <strong style={stile("font-size: 22px; font-weight: 700; color: var(--ink2)")}>{euro(confronto.oraPrima)}</strong>
            </div>
          </div>
          <span style={stile("font-size: 12px; color: var(--ink3)")}>
            {confronto.completo ? "Uscite di tutto il mese, confrontate con tutto il mese prima." : `Uscite fino al giorno ${confronto.contati}, confrontate con lo stesso giorno del mese prima.`}
          </span>
        </section>

        <section style={stile(CARTA)}>
          <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Uscite per settimana (€)</h2>
          <span style={stile("font-size: 14px; color: var(--ink2)")}>{`La settimana più cara è ${settimane[piuCara]?.nome} con ${euro(massimoVero)}`}</span>
          <div style={{ ...stile("display: grid; gap: 8px; align-items: end; height: 176px"), gridTemplateColumns: `repeat(${settimane.length}, minmax(0, 1fr))` }}>
            {settimane.map((s, i) => {
              const pezzi = s.pezzi.filter((p) => p.cent > 0);
              const sc = settimana === i;
              return (
                <button
                  key={s.inizio}
                  type="button"
                  aria-pressed={sc}
                  aria-label={`Settimana ${s.nome}: ${euro(s.totale)}`}
                  onClick={() => {
                    if (banca === null) setSettimana(sc ? null : i);
                  }}
                  style={{
                    ...stile("display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; height: 100%; padding: 0; border: 0; border-radius: 6px; background: transparent; outline-offset: 2px"),
                    cursor: banca === null ? "pointer" : "default",
                    ...(s.futura ? { opacity: 0.6 } : {}),
                    ...(sc ? { boxShadow: "0 0 0 2px var(--ink)" } : {}),
                  }}
                >
                  <span style={stile("font-size: 12px; font-weight: 600; color: var(--ink)")}>{s.totale ? cifre(s.totale) : "—"}</span>
                  <span style={stile("display: flex; flex-direction: column-reverse; gap: 2px; width: 100%; max-width: 26px; border-radius: 6px 6px 0 0; overflow: hidden")}>
                    {pezzi.map((p, k) => (
                      <span key={p.id} style={{ width: "100%", background: p.colore, height: `${Math.max(2, Math.round((p.cent / massimo) * 128))}px`, borderRadius: k === pezzi.length - 1 ? "4px 4px 0 0" : "0" }} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
          <div style={{ ...stile("display: grid; gap: 8px"), gridTemplateColumns: `repeat(${settimane.length}, minmax(0, 1fr))` }}>
            {settimane.map((s) => (
              <span key={s.inizio} style={stile("font-size: 12px; color: var(--ink3); text-align: center")}>{s.nome}</span>
            ))}
          </div>
          <ul aria-label="Legenda" style={stile("list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 13px; color: var(--ink2)")}>
            {visibili.map((c) => (
              <li key={c.id} style={stile("display: inline-flex; align-items: center; gap: 6px")}>
                <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 3px"), background: c.colore }} />
                {c.nome}
              </li>
            ))}
          </ul>
          {banca === null && scelta && (
            <div role="status" style={stile("display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 12px; background: var(--chip)")}>
              <strong style={stile("font-size: 14px; font-weight: 600")}>{`Settimana ${scelta.nome}: ${euro(scelta.totale)}`}</strong>
              {scelta.pezzi.map((p) => (
                <div key={p.id} style={stile("display: grid; grid-template-columns: 10px 1fr auto; gap: 8px; align-items: center; font-size: 14px")}>
                  <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 3px"), background: p.colore }} />
                  <span>{p.nome}</span>
                  <strong style={stile("font-weight: 600")}>{euro(p.cent)}</strong>
                </div>
              ))}
            </div>
          )}
          {banca === null && !scelta && <span style={stile("font-size: 12px; color: var(--ink3)")}>Tocca una settimana per vedere quanto hai speso con ogni banca.</span>}
        </section>

        <section style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px 20px 8px; display: flex; flex-direction: column")}>
          <h2 style={stile("margin: 0 0 8px; font-size: 16px; font-weight: 600")}>Categorie, rispetto al mese prima</h2>
          <ul style={stile("list-style: none; margin: 0; padding: 0")}>
            {attuale.perCategoria.map((k) => {
              const primaCent = delPrima.perCategoria.find((x) => x.categoria === k.categoria)?.uscite ?? 0;
              const delta = k.uscite - primaCent;
              return (
                <li key={k.categoria} style={stile("display: grid; grid-template-columns: 10px 1fr auto; gap: 12px; align-items: center; padding: 12px 0; border-top: 1px solid var(--line)")}>
                  <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 3px"), background: k.colore }} />
                  <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                    <span style={stile("font-size: 14px; font-weight: 500")}>{k.categoria}</span>
                    <span style={stile("font-size: 12px; " + (delta > 0 ? "color: var(--neg); font-weight: 600" : "color: var(--ink3)"))}>
                      {delta === 0 ? "Uguale al mese prima" : `${delta > 0 ? "+" : "−"}${euro(Math.abs(delta))} rispetto a ${nomePrima}`}
                    </span>
                  </span>
                  <strong style={stile("font-size: 14px; font-weight: 600")}>{euro(k.uscite)}</strong>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </>
  );
}
