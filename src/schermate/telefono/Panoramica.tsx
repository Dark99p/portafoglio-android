// Panoramica del telefono, copiata da Main.dc.html del mockup approvato: mese con le frecce, pillole dei conti,
// saldo, entrate e uscite, «Dove vanno i soldi», ultimi movimenti, grafico mese per mese.
import { useState } from "react";
import { data, giorniDelMese, mesiAllIndietro } from "../../dominio/calendario";
import { filtraMovimenti } from "../../dominio/movimenti";
import { riepilogoMese } from "../../dominio/riepilogo";
import { saldiMensili, saldo } from "../../dominio/saldi";
import { DA_CONTROLLARE, TRASFERIMENTO } from "../../dominio/tipi";
import { RigaScorrevole } from "../comuni/RigaScorrevole";
import { euro, euroTondo, giornoCorto, meseCorto, meseMinuscolo, nomeMese } from "../formato";
import { IconaAvanti, IconaIndietro } from "../icone";
import { useRicordato } from "../Ricordi";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";
import type { Sezione } from "../sezioni";

const CARTA = "background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 12px";
const CHIP = "display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px; border-radius: 20px; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; ";
const CHIP_SI = "border: 1px solid var(--chipOn); background: var(--chipOn); color: var(--chipOnInk);";
const CHIP_NO = "border: 1px solid var(--lineC); background: var(--card); color: var(--ink2);";
const FRECCIA = "width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: var(--card); ";
const FRECCIA_SI = "border: 1px solid var(--lineC); color: var(--ink); cursor: pointer";
const FRECCIA_NO = "border: 1px solid var(--line); color: var(--ink3); opacity: 0.5";
const LINK = "align-self: flex-start; min-height: 44px; display: inline-flex; align-items: center; gap: 4px; padding: 0 12px; margin-left: -12px; border-radius: 10px; font-size: 13px; font-weight: 600; text-decoration: none; border: 0; background: transparent; color: var(--pos); cursor: pointer; font-family: inherit";

export function Panoramica({ vai }: { vai: (sezione: Sezione) => void }) {
  const { dati, istantanea } = useStatoApp();
  const { oggi } = istantanea;
  const [conto, setConto] = useRicordato<string | null>("panoramica.conto", null);
  const [indice, setIndice] = useState(0); // 0 = il mese di oggi
  const mesi = mesiAllIndietro(oggi, dati.movimenti.reduce((min, m) => (m.data < min ? m.data : min), oggi));
  const mese = mesi[indice];
  const [anno, numero] = mese.split("-").map(Number);
  const fineMese = indice === 0 ? oggi : data(anno, numero, giorniDelMese(anno, numero));
  const mesePrima = mesi[indice + 1];

  const mostrati = conto === null ? dati.conti : dati.conti.filter((c) => c.id === conto);
  const saldoA = (fine: string) => mostrati.reduce((t, c) => t + saldo(dati, c.id, fine), 0);
  const saldoOra = saldoA(fineMese);
  const saldoPrima = mesePrima ? saldoA(data(Number(mesePrima.slice(0, 4)), Number(mesePrima.slice(5, 7)), giorniDelMese(Number(mesePrima.slice(0, 4)), Number(mesePrima.slice(5, 7))))) : null;
  const r = riepilogoMese(dati, anno, numero, conto);
  const delMese = filtraMovimenti(dati, { anno, mese: numero, conto: conto ?? undefined });
  const totale = r.uscite || 1;
  const nomeConto = (id: string) => dati.conti.find((c) => c.id === id)?.nome ?? id;
  const breve = meseMinuscolo(mese);

  // grafico: saldo di fine mese per conto negli ultimi 6 mesi, aree una sopra l'altra
  const saldi = saldiMensili(dati, fineMese, 6);
  const storia = mostrati.map((c) => ({ nome: c.nome, colore: c.colore, valori: saldi.map((s) => s.perConto[c.id] ?? 0) }));
  const totali = saldi.map((_, k) => storia.reduce((t, c) => t + c.valori[k], 0));
  const massimo = Math.max(...totali) * 1.15 || 1;
  const gx = (k: number) => ((k * 600) / 5).toFixed(1);
  const gy = (v: number) => (220 - (v / massimo) * 220).toFixed(1);
  const sotto = saldi.map(() => 0);
  const aree = storia.map((c) => {
    const sopra = sotto.map((v, k) => v + c.valori[k]);
    const punti = saldi.map((_, k) => `${gx(k)},${gy(sopra[k])}`).concat(saldi.map((_, k) => `${gx(5 - k)},${gy(sotto[5 - k])}`)).join(" ");
    const bordo = saldi.map((_, k) => `${gx(k)},${gy(sopra[k])}`).join(" ");
    for (let k = 0; k < sotto.length; k++) sotto[k] = sopra[k];
    return { colore: c.colore, punti, bordo };
  });
  const ultimoTotale = totali[totali.length - 1];

  return (
    <>
      <header style={stile("display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 16px 16px 8px")}>
        <div style={stile("display: flex; flex-direction: column; gap: 4px")}>
          <span style={stile("font-size: 12px; color: var(--ink3)")}>{`Aggiornati al ${giornoCorto(oggi)} · copia dal PC delle ${istantanea.copiaDelPc.slice(11, 16)}`}</span>
          <h1 style={stile("margin: 0; font-size: 28px; line-height: 1.2; font-weight: 700; letter-spacing: -0.01em")}>{nomeMese(mese)}</h1>
        </div>
        <div style={stile("display: flex; gap: 4px")}>
          <button type="button" aria-label="Mese precedente" onClick={() => setIndice(Math.min(mesi.length - 1, indice + 1))} disabled={indice === mesi.length - 1} style={stile(FRECCIA + (indice < mesi.length - 1 ? FRECCIA_SI : FRECCIA_NO))}>
            <IconaIndietro misura={20} />
          </button>
          <button type="button" aria-label="Mese successivo" onClick={() => setIndice(Math.max(0, indice - 1))} disabled={indice === 0} style={stile(FRECCIA + (indice > 0 ? FRECCIA_SI : FRECCIA_NO))}>
            <IconaAvanti misura={20} />
          </button>
        </div>
      </header>

      <RigaScorrevole etichetta="Filtra per conto" style={stile("display: flex; gap: 8px; padding: 8px 16px; overflow-x: auto; flex-shrink: 0")}>
        {[{ id: null as string | null, nome: "Tutti i conti", colore: "#9aa4b2" }, ...dati.conti].map((c) => (
          <button key={c.id ?? "tutti"} type="button" aria-pressed={c.id === conto} onClick={() => setConto(c.id)} style={stile(CHIP + (c.id === conto ? CHIP_SI : CHIP_NO))}>
            <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 50%"), background: c.colore }} />
            {c.nome}
          </button>
        ))}
      </RigaScorrevole>

      <main style={stile("flex: 1; overflow-y: auto; padding: 8px 16px 24px; display: flex; flex-direction: column; gap: 16px")}>
        <section aria-label="Saldo" style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 8px")}>
          <span style={stile("font-size: 13px; color: var(--ink2)")}>{conto === null ? `Saldo totale (${dati.conti.length} conti) a fine ${breve}` : `Saldo ${mostrati[0]?.nome} a fine ${breve}`}</span>
          <strong style={stile("font-size: 40px; line-height: 1.1; font-weight: 700; letter-spacing: -0.02em")}>{euro(saldoOra)}</strong>
          <span style={stile("font-size: 13px; color: var(--ink2)")}>{saldoPrima === null ? "Primo mese con i dati" : `${euro(saldoOra - saldoPrima, true)} rispetto al mese prima`}</span>
          {conto === null && (
            <ul style={stile("list-style: none; margin: 4px 0 0; padding: 12px 0 0; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 8px")}>
              {dati.conti.map((c) => (
                <li key={c.id} style={stile("display: grid; grid-template-columns: 10px 1fr auto; gap: 8px; align-items: center; font-size: 14px")}>
                  <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 3px"), background: c.colore }} />
                  <span style={stile("color: var(--ink2)")}>
                    {c.nome}
                    <span style={stile("color: var(--ink3); font-size: 12px")}>{c.risparmio ? " · risparmio" : c.tipo === "manuale" ? " · aggiornato a mano" : ""}</span>
                  </span>
                  <strong style={stile("font-weight: 600")}>{euro(saldo(dati, c.id, fineMese))}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Il mese" style={stile(CARTA)}>
          <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>{`Entrate e uscite di ${breve}${conto === null ? "" : ` · ${nomeConto(conto)}`}`}</h2>
          <dl style={stile("margin: 0; display: flex; flex-direction: column; gap: 8px")}>
            <div style={stile("display: flex; justify-content: space-between; align-items: baseline")}><dt style={stile("font-size: 13px; color: var(--ink2)")}>Entrate</dt><dd style={stile("margin: 0; font-size: 22px; font-weight: 700; color: var(--pos)")}>{euro(r.entrate, true)}</dd></div>
            <div style={stile("display: flex; justify-content: space-between; align-items: baseline")}><dt style={stile("font-size: 13px; color: var(--ink2)")}>Uscite</dt><dd style={stile("margin: 0; font-size: 22px; font-weight: 700; color: var(--neg)")}>{euro(-r.uscite)}</dd></div>
            <div style={stile("display: flex; justify-content: space-between; align-items: baseline; border-top: 1px solid var(--line); padding-top: 8px")}><dt style={stile("font-size: 13px; color: var(--ink2)")}>Differenza</dt><dd style={stile("margin: 0; font-size: 22px; font-weight: 700")}>{euro(r.differenza, true)}</dd></div>
          </dl>
          <span style={stile("font-size: 12px; color: var(--ink3)")}>{`${delMese.length} movimenti. I trasferimenti tra i tuoi conti non contano.`}</span>
        </section>

        <section aria-label="Dove vanno i soldi" style={stile(CARTA)}>
          <div style={stile("display: flex; flex-direction: column; gap: 4px")}>
            <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Dove vanno i soldi</h2>
            <span style={stile("font-size: 14px; color: var(--ink2)")}>
              {r.perCategoria.length
                ? `La voce più grande è ${r.perCategoria[0].categoria.toLowerCase()}: ${Math.round((r.perCategoria[0].uscite * 100) / totale)}% delle uscite`
                : "Nessuna uscita in questo mese su questo conto."}
            </span>
          </div>
          {r.perCategoria.length > 0 && (
            <>
              <div role="img" aria-label="Uscite del mese divise per categoria" style={stile("display: flex; height: 16px; border-radius: 8px; overflow: hidden; gap: 2px")}>
                {r.perCategoria.map((k) => (
                  <span key={k.categoria} style={{ flex: k.uscite, background: k.colore }} />
                ))}
              </div>
              <ul style={stile("list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px")}>
                {r.perCategoria.slice(0, 4).map((k) => (
                  <li key={k.categoria} style={stile("display: grid; grid-template-columns: 10px 1fr auto 40px; gap: 8px; align-items: center; font-size: 14px")}>
                    <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 3px"), background: k.colore }} />
                    <span>{k.categoria}</span>
                    <strong style={stile("font-weight: 600")}>{euro(k.uscite)}</strong>
                    <span style={stile("color: var(--ink3); font-size: 13px; text-align: right")}>{`${Math.round((k.uscite * 100) / totale)}%`}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button type="button" onClick={() => vai("mesi")} style={stile(LINK)}>
            Apri il mese<span aria-hidden="true">›</span>
          </button>
        </section>

        <section aria-label="Ultimi movimenti" style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px 20px 8px; display: flex; flex-direction: column")}>
          <div style={stile("display: flex; justify-content: space-between; align-items: center")}>
            <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Ultimi movimenti</h2>
            <button type="button" onClick={() => vai("movimenti")} style={stile("min-height: 44px; display: inline-flex; align-items: center; padding: 0 8px; margin-right: -8px; font-size: 13px; font-weight: 600; text-decoration: none; border: 0; background: transparent; color: var(--pos); cursor: pointer; font-family: inherit")}>
              Vedi tutti
            </button>
          </div>
          <ul style={stile("list-style: none; margin: 0; padding: 0")}>
            {delMese.slice(0, 5).map((m) => {
              const trasf = m.categoria === TRASFERIMENTO;
              return (
                <li key={m.impronta} style={stile("display: grid; grid-template-columns: 1fr auto; gap: 12px; align-items: center; padding: 12px 0; border-top: 1px solid var(--line)")}>
                  <span style={stile("display: flex; flex-direction: column; gap: 2px; min-width: 0")}>
                    <span style={stile("font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis")}>{m.descrizione}</span>
                    <span style={stile("font-size: 12px; color: var(--ink3)")}>{`${giornoCorto(m.data)} · ${m.categoria ?? DA_CONTROLLARE}${conto === null ? ` · ${nomeConto(m.conto)}` : ""}`}</span>
                  </span>
                  <span style={{ ...stile("font-size: 14px; font-weight: 600; white-space: nowrap"), color: trasf ? "var(--ink3)" : m.importo > 0 ? "var(--pos)" : "var(--ink)" }}>{euro(m.importo, true)}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="Saldo mese per mese" style={stile(CARTA + "; min-width: 0")}>
          <div style={stile("display: flex; flex-direction: column; gap: 4px")}>
            <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Quanto hai sui conti, mese per mese</h2>
            <span style={stile("font-size: 14px; color: var(--ink2)")}>{`${indice === 0 ? "Oggi" : `A fine ${breve}`} ${euro(ultimoTotale)} · ${euro(ultimoTotale - totali[0], true)} da ${meseMinuscolo(saldi[0].mese)}`}</span>
          </div>
          <ul aria-label="Legenda" style={stile("list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px 12px; font-size: 12px; color: var(--ink2)")}>
            {storia.map((c) => (
              <li key={c.nome} style={stile("display: inline-flex; align-items: center; gap: 6px")}>
                <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 3px"), background: c.colore }} />
                {c.nome}
              </li>
            ))}
            <li style={stile("display: inline-flex; align-items: center; gap: 6px")}>
              <span aria-hidden="true" style={stile("width: 16px; height: 3px; border-radius: 2px; background: var(--ink)")} />
              Totale
            </li>
          </ul>
          <div style={stile("display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 8px")}>
            <div aria-hidden="true" style={stile("display: flex; flex-direction: column; justify-content: space-between; height: 180px; font-size: 11px; color: var(--ink3); text-align: right")}>
              {[massimo, massimo / 2, 0].map((v, i) => (
                <span key={i}>{euroTondo(v)}</span>
              ))}
            </div>
            <div style={stile("position: relative; height: 180px; border-left: 1px solid var(--line); border-bottom: 1px solid var(--line)")}>
              <svg role="img" aria-label={`Saldo a fine mese da ${meseMinuscolo(saldi[0].mese)} a ${breve}: da ${euro(totali[0])} a ${euro(ultimoTotale)}`} viewBox="0 0 600 220" preserveAspectRatio="none" style={stile("position: absolute; inset: 0; width: 100%; height: 100%")}>
                {aree.map((a, i) => (
                  <polygon key={i} points={a.punti} fill={a.colore} />
                ))}
                {aree.slice(0, -1).map((a, i) => (
                  <polyline key={i} points={a.bordo} fill="none" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" style={stile("stroke: var(--separaGrafico)")} />
                ))}
                <polyline points={totali.map((v, k) => `${gx(k)},${gy(v)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" style={stile("color: var(--ink)")} />
              </svg>
              <span style={{ ...stile("position: absolute; right: 0; padding: 2px 6px; border-radius: 8px; background: var(--card); font-size: 12px; font-weight: 700; box-shadow: 0 1px 3px rgba(15,23,42,.15)"), top: `calc(${(100 - (ultimoTotale / massimo) * 100).toFixed(1)}% - 28px)` }}>
                {euro(ultimoTotale)}
              </span>
            </div>
            <span />
            <div style={stile("display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); font-size: 11px; color: var(--ink3)")}>
              {saldi.map((s, k) => (
                <span key={s.mese} style={{ textAlign: k === 0 ? "left" : k === saldi.length - 1 ? "right" : "center", ...(k === saldi.length - 1 ? { fontWeight: 600, color: "var(--ink)" } : {}) }}>
                  {meseCorto(s.mese)}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
