// Mesi del tablet, copiata da Tablet.dc.html (righe 253-282, calcoli 679-694): due carte alte uguali, affiancate con
// due colonne. Nella prima il giudizio sul mese prima e le uscite per settimana divise per conto; nella seconda le
// categorie rispetto al mese prima. Il mese è quello di oggi, il conto quello scelto nell'intestazione.
// Come sul telefono (decisione della fase A4) le colonne sono quante le settimane vere del mese.
import { mesePrecedente } from "../../dominio/calendario";
import { confrontoMese } from "../../dominio/confronto";
import { contiDelleSpese, riepilogoMese } from "../../dominio/riepilogo";
import { cifre, euro, meseMinuscolo } from "../formato";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";

export function Mesi({ conto, dueColonne }: { conto: string | null; dueColonne: boolean }) {
  const { dati, istantanea } = useStatoApp();
  const { oggi } = istantanea;
  const mese = oggi.slice(0, 7);
  const [anno, numero] = mese.split("-").map(Number);
  const prima = mesePrecedente(mese);
  const attuale = riepilogoMese(dati, anno, numero, conto);
  const delPrima = riepilogoMese(dati, Number(prima.slice(0, 4)), Number(prima.slice(5, 7)), conto);
  const confronto = confrontoMese(attuale, delPrima, mese, oggi);
  const nomePrima = meseMinuscolo(prima);

  const visibili = dati.conti.filter((c) => contiDelleSpese(dati, conto).includes(c.id));
  const settimane = attuale.perSettimana.map((s) => {
    const pezzi = visibili.map((c) => ({ id: c.id, colore: c.colore, cent: s.perConto[c.id] ?? 0 }));
    return { inizio: s.inizio, nome: `${Number(s.inizio.slice(8, 10))}–${Number(s.fine.slice(8, 10))}`, pezzi: pezzi.filter((p) => p.cent > 0), totale: pezzi.reduce((t, p) => t + p.cent, 0) };
  });
  const massimo = Math.max(...settimane.map((s) => s.totale), 1);

  return (
    <div style={stile("display: grid; grid-template-columns: " + (dueColonne ? "minmax(0, 1fr) minmax(0, 1fr)" : "minmax(0, 1fr)") + "; gap: 16px; align-items: stretch")}>
      <section style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 24px; display: flex; flex-direction: column; gap: 12px; min-width: 0")}>
        <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>
          {confronto.differenza < 0 ? `Stai spendendo meno di ${nomePrima}: ${euro(-confronto.differenza)} in meno` : `Stai spendendo più di ${nomePrima}: ${euro(confronto.differenza)} in più`}
        </h2>
        <h3 style={stile("margin: 8px 0 0; font-size: 14px; font-weight: 600")}>Uscite per settimana (€)</h3>
        <div style={{ ...stile("display: grid; gap: 16px; align-items: end; height: 260px; padding: 0 8px"), gridTemplateColumns: `repeat(${settimane.length}, minmax(0, 1fr))` }}>
          {settimane.map((s) => (
            <div key={s.inizio} role="img" aria-label={`Settimana ${s.nome}: ${euro(s.totale)}`} style={stile("display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; height: 100%")}>
              <span style={stile("font-size: 12px; font-weight: 600")}>{s.totale ? cifre(s.totale) : "—"}</span>
              <span style={stile("display: flex; flex-direction: column-reverse; gap: 2px; width: 100%; max-width: 44px; border-radius: 8px 8px 0 0; overflow: hidden")}>
                {s.pezzi.map((p) => (
                  <span key={p.id} style={{ width: "100%", background: p.colore, height: `${Math.max(3, Math.round((p.cent / massimo) * 190))}px` }} />
                ))}
              </span>
              <span style={stile("font-size: 12px; color: var(--ink3)")}>{s.nome}</span>
            </div>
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
      </section>
      <section style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 24px 24px 8px; display: flex; flex-direction: column; min-width: 0")}>
        <h2 style={stile("margin: 0 0 8px; font-size: 16px; font-weight: 600")}>{`Categorie, rispetto a ${nomePrima}`}</h2>
        <ul style={stile("list-style: none; margin: 0; padding: 0")}>
          {attuale.perCategoria.map((k) => {
            const delta = k.uscite - (delPrima.perCategoria.find((x) => x.categoria === k.categoria)?.uscite ?? 0);
            return (
              <li key={k.categoria} style={stile("display: grid; grid-template-columns: 10px 1fr auto; gap: 12px; align-items: center; padding: 12px 0; border-top: 1px solid var(--line)")}>
                <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 3px"), background: k.colore }} />
                <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                  <span style={stile("font-size: 14px; font-weight: 500")}>{k.categoria}</span>
                  <span style={stile("font-size: 12px; " + (delta > 0 ? "color: var(--neg); font-weight: 600" : "color: var(--ink3)"))}>
                    {delta === 0 ? `Uguale a ${nomePrima}` : `${delta > 0 ? "+" : "−"}${euro(Math.abs(delta))} rispetto a ${nomePrima}`}
                  </span>
                </span>
                <strong style={stile("font-size: 14px; font-weight: 600")}>{euro(k.uscite)}</strong>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
