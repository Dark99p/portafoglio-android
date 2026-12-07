// Panoramica del tablet, copiata da Tablet.dc.html (righe 79-178, calcoli 523-591): griglia da 12 colonne con saldo,
// entrate e uscite del mese, «Dove vanno i soldi» con la torta, ultimi movimenti e saldo mese per mese.
// Con due colonne le carte stanno affiancate (5+7, 6+6); con una sola ognuna prende tutta la riga.
import { data, giorniDelMese, mesePrecedente } from "../../dominio/calendario";
import { filtraMovimenti } from "../../dominio/movimenti";
import { riepilogoMese } from "../../dominio/riepilogo";
import { saldiMensili, saldo } from "../../dominio/saldi";
import { DA_CONTROLLARE, TRASFERIMENTO } from "../../dominio/tipi";
import { euro, euroTondo, giornoCorto, meseCorto, meseMinuscolo } from "../formato";
import { useRicordato } from "../Ricordi";
import type { Sezione } from "../sezioni";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";

const CARTA = "background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 24px; display: flex; flex-direction: column; min-width: 0; ";
const CIFRA_GRANDE = "margin: 0; font-size: 32px; line-height: 1.1; font-weight: 700";

type Props = { conto: string | null; dueColonne: boolean; vai: (sezione: Sezione) => void };

export function Panoramica({ conto, dueColonne, vai }: Props) {
  const { dati, istantanea } = useStatoApp();
  const [, setAperto] = useRicordato<string | null>("movimenti.aperto", null);
  const { oggi } = istantanea;
  const [anno, numero] = oggi.split("-").map(Number);
  const prima = mesePrecedente(oggi.slice(0, 7));
  const finePrima = data(Number(prima.slice(0, 4)), Number(prima.slice(5, 7)), giorniDelMese(Number(prima.slice(0, 4)), Number(prima.slice(5, 7))));

  const mostrati = conto === null ? dati.conti : dati.conti.filter((c) => c.id === conto);
  const saldoA = (fine: string) => mostrati.reduce((t, c) => t + saldo(dati, c.id, fine), 0);
  const saldoOra = saldoA(oggi);
  const r = riepilogoMese(dati, anno, numero, conto);
  const totaleUscite = Math.max(1, r.uscite);
  const nomeConto = (id: string) => dati.conti.find((c) => c.id === id)?.nome ?? id;
  const ultimi = filtraMovimenti(dati, { conto: conto ?? undefined }).slice(0, 6);

  let partenza = 0;
  const fette = r.perCategoria.map((k) => {
    const da = partenza;
    partenza += (k.uscite / totaleUscite) * 100;
    return `${k.colore} ${da.toFixed(2)}% ${partenza.toFixed(2)}%`;
  });

  // grafico: saldo di fine mese per conto negli ultimi 6 mesi, aree una sopra l'altra
  const saldi = saldiMensili(dati, oggi, 6);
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
  const ultimoTotale = totali[5];

  const span = (due: number) => `grid-column: span ${dueColonne ? due : 12}; `;
  const cifra = "display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 12px 0; border-top: 1px solid var(--line)";
  const voceCifra = "font-size: 20px; font-weight: 600; color: var(--ink)";
  const larghezza = (v: number) => `${Math.round((v / Math.max(r.entrate, r.uscite, 1)) * 100)}%`;

  return (
    <div style={stile("display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 16px; align-items: stretch")}>
      <section aria-label="Saldo" style={stile(span(5) + CARTA + "gap: 8px")}>
        <div style={stile(dueColonne ? "display: flex; flex-direction: column; gap: 8px" : "display: flex; justify-content: space-between; align-items: center; gap: 16px")}>
          <span style={stile(dueColonne ? "font-size: 13px; color: var(--ink2)" : "font-size: 20px; font-weight: 600; color: var(--ink)")}>
            {conto === null ? `Saldo totale (${dati.conti.length} conti)` : `Saldo ${mostrati[0]?.nome}`}
          </span>
          <span style={stile("display: flex; flex-direction: column; gap: 8px; align-items: " + (dueColonne ? "flex-start" : "flex-end; text-align: right"))}>
            <strong style={stile("font-size: 40px; line-height: 1.1; font-weight: 700; letter-spacing: -0.02em")}>{euro(saldoOra)}</strong>
            <span style={stile("font-size: 13px; color: var(--ink2)")}>{`${euro(saldoOra - saldoA(finePrima), true)} rispetto a fine ${meseCorto(prima)}`}</span>
          </span>
        </div>
        <ul style={stile("list-style: none; margin: 8px 0 0; padding: 0; border-top: 1px solid var(--lineC); display: flex; flex-direction: column")}>
          {mostrati.map((c, i) => (
            <li key={c.id} style={stile("display: grid; grid-template-columns: 10px 1fr auto; gap: 8px; align-items: center; min-height: 44px; font-size: " + (dueColonne ? "14px" : "16px") + (i ? "; border-top: 1px solid var(--lineC)" : ""))}>
              <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 3px"), background: c.colore }} />
              <span style={stile(dueColonne ? "color: var(--ink2)" : "font-size: 16px; font-weight: 500; color: var(--ink)")}>{c.nome}</span>
              <strong style={stile("font-weight: 600")}>{euro(saldo(dati, c.id, oggi))}</strong>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Entrate e uscite del mese" style={stile(span(7) + CARTA + "gap: 20px")}>
        <div style={stile("display: flex; flex-direction: column; gap: 4px")}>
          <h2 style={stile("margin: 0; font-size: 18px; font-weight: 700")}>{`${meseMinuscolo(oggi.slice(0, 7)).replace(/^./, (l) => l.toUpperCase())}: entrate e uscite`}</h2>
          <span style={stile("font-size: 13px; color: var(--ink3)")}>I trasferimenti tra i tuoi conti non contano</span>
        </div>
        <dl style={stile("margin: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 0")}>
          <div style={stile(cifra)}><dt style={stile(voceCifra)}>Entrate</dt><dd style={stile(CIFRA_GRANDE + "; color: var(--pos)")}>{euro(r.entrate, true)}</dd></div>
          <div style={stile(cifra)}><dt style={stile(voceCifra)}>Uscite</dt><dd style={stile(CIFRA_GRANDE + "; color: var(--neg)")}>{euro(-r.uscite)}</dd></div>
          <div style={stile(cifra)}><dt style={stile(voceCifra)}>Ti restano</dt><dd style={stile(CIFRA_GRANDE)}>{euro(r.differenza, true)}</dd></div>
        </dl>
        <div role="img" aria-label={`Entrate ${euro(r.entrate)}, uscite ${euro(r.uscite)}`} style={stile("display: flex; flex-direction: column; gap: 8px")}>
          {[["Entrate", r.entrate, "var(--pos)"], ["Uscite", r.uscite, "var(--neg)"]].map(([nome, valore, colore]) => (
            <div key={nome} style={stile("display: grid; grid-template-columns: 64px 1fr; gap: 12px; align-items: center")}>
              <span style={stile("font-size: 12px; color: var(--ink2)")}>{nome}</span>
              <span style={stile("height: 14px; border-radius: 7px; background: var(--chip); overflow: hidden")}>
                <span style={{ ...stile("display: block; height: 100%; border-radius: 7px"), background: colore as string, width: larghezza(valore as number) }} />
              </span>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Dove vanno i soldi" style={stile(span(6) + CARTA + "gap: 16px")}>
        <div style={stile("display: flex; flex-direction: column; gap: 4px")}>
          <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Dove vanno i soldi</h2>
          <span style={stile("font-size: 14px; color: var(--ink2)")}>
            {r.perCategoria.length
              ? `La voce più grande è ${r.perCategoria[0].categoria.toLowerCase()}: ${Math.round((r.perCategoria[0].uscite / totaleUscite) * 100)}% delle uscite`
              : "Nessuna uscita su questo conto"}
          </span>
        </div>
        <div style={stile("display: flex; flex-wrap: wrap; align-items: center; gap: 24px")}>
          <div
            role="img"
            aria-label={`Uscite di ${meseMinuscolo(oggi.slice(0, 7))} per categoria: ${r.perCategoria.map((k) => `${k.categoria} ${euro(k.uscite)}`).join(", ")}`}
            style={{ ...stile("flex-shrink: 0; width: 200px; height: 200px; border-radius: 50%; display: flex; align-items: center; justify-content: center"), background: fette.length ? `conic-gradient(${fette.join(", ")})` : "var(--chip)" }}
          >
            <div style={stile("width: 120px; height: 120px; border-radius: 50%; background: var(--card); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px")}>
              <span style={stile("font-size: 12px; color: var(--ink3)")}>Uscite</span>
              <strong style={stile("font-size: 18px; font-weight: 700")}>{euro(r.uscite)}</strong>
            </div>
          </div>
          <ul style={stile("flex: 1; min-width: 200px; list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px")}>
            {r.perCategoria.map((k) => (
              <li key={k.categoria} style={stile("display: grid; grid-template-columns: 10px 1fr auto 40px; gap: 8px; align-items: center; font-size: 14px")}>
                <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 3px"), background: k.colore }} />
                <span>{k.categoria}</span>
                <strong style={stile("font-weight: 600")}>{euro(k.uscite)}</strong>
                <span style={stile("font-size: 13px; color: var(--ink3); text-align: right")}>{`${Math.round((k.uscite / totaleUscite) * 100)}%`}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-label="Ultimi movimenti" style={stile(span(6) + "background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 24px 24px 8px; display: flex; flex-direction: column; min-width: 0")}>
        <div style={stile("display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px")}>
          <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Ultimi movimenti</h2>
          <button type="button" onClick={() => vai("movimenti")} style={stile("min-height: 44px; padding: 0 8px; margin-right: -8px; border: 0; border-radius: 10px; background: transparent; color: var(--pos); font-size: 13px; font-weight: 600; cursor: pointer")}>Vedi tutti ›</button>
        </div>
        <ul style={stile("list-style: none; margin: 0; padding: 0")}>
          {ultimi.map((m) => (
            <li key={m.impronta} style={stile("border-top: 1px solid var(--line)")}>
              <button
                type="button"
                onClick={() => {
                  setAperto(m.impronta);
                  vai("movimenti");
                }}
                style={stile("display: grid; grid-template-columns: 1fr auto; gap: 12px; align-items: center; width: 100%; padding: 12px 0; border: 0; background: transparent; text-align: left; color: var(--ink); cursor: pointer")}
              >
                <span style={stile("display: flex; flex-direction: column; gap: 2px; min-width: 0")}>
                  <span style={stile("font-size: 14px; font-weight: 500")}>{m.descrizione}</span>
                  <span style={stile("font-size: 12px; color: var(--ink3)")}>{`${giornoCorto(m.data)} · ${m.categoria ?? DA_CONTROLLARE} · ${nomeConto(m.conto)}`}</span>
                </span>
                <span style={{ ...stile("font-size: 14px; font-weight: 600; white-space: nowrap"), color: m.categoria === TRASFERIMENTO ? "var(--ink3)" : m.importo > 0 ? "var(--pos)" : "var(--ink)" }}>{euro(m.importo, true)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Saldo mese per mese" style={stile("grid-column: span 12; " + CARTA + "gap: 12px")}>
        <div style={stile("display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 8px 16px")}>
          <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Quanto hai sui conti, mese per mese</h2>
          <span style={stile("font-size: 14px; color: var(--ink2)")}>{`Oggi ${euro(ultimoTotale)} · ${euro(ultimoTotale - totali[4], true)} da ${meseMinuscolo(saldi[4].mese)}, ${euro(ultimoTotale - totali[0], true)} da ${meseMinuscolo(saldi[0].mese)}`}</span>
        </div>
        <ul aria-label="Legenda" style={stile("list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 13px; color: var(--ink2)")}>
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
        <div style={stile("display: grid; grid-template-columns: 64px 1fr; gap: 8px")}>
          <div aria-hidden="true" style={stile("display: flex; flex-direction: column; justify-content: space-between; height: 220px; font-size: 12px; color: var(--ink3); text-align: right")}>
            {[massimo, massimo / 2, 0].map((v, i) => (
              <span key={i}>{euroTondo(v)}</span>
            ))}
          </div>
          <div style={stile("position: relative; height: 220px; border-left: 1px solid var(--line); border-bottom: 1px solid var(--line)")}>
            <svg role="img" aria-label={`Saldo a fine mese da ${meseMinuscolo(saldi[0].mese)} a ${meseMinuscolo(saldi[5].mese)}: da ${euro(totali[0])} a ${euro(ultimoTotale)}`} viewBox="0 0 600 220" preserveAspectRatio="none" style={stile("position: absolute; inset: 0; width: 100%; height: 100%")}>
              {aree.map((a, i) => (
                <polygon key={i} points={a.punti} fill={a.colore} />
              ))}
              {aree.slice(0, -1).map((a, i) => (
                <polyline key={i} points={a.bordo} fill="none" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" style={stile("stroke: var(--separaGrafico)")} />
              ))}
              <polyline points={totali.map((v, k) => `${gx(k)},${gy(v)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" style={stile("color: var(--ink)")} />
            </svg>
            <span style={{ ...stile("position: absolute; right: 0; padding: 2px 8px; border-radius: 8px; background: var(--card); font-size: 13px; font-weight: 700; box-shadow: 0 1px 3px rgba(15,23,42,.15)"), top: `calc(${(100 - (ultimoTotale / massimo) * 100).toFixed(1)}% - 28px)` }}>
              {euro(ultimoTotale)}
            </span>
          </div>
          <span />
          <div style={stile("display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); font-size: 12px; color: var(--ink3)")}>
            {saldi.map((s, k) => (
              <span key={s.mese} style={{ textAlign: k === 0 ? "left" : k === 5 ? "right" : "center", ...(k === 5 ? { fontWeight: 600, color: "var(--ink)" } : {}) }}>
                {meseCorto(s.mese)}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
