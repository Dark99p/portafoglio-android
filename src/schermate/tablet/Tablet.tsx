// Il vestito del tablet (e del pieghevole aperto, e del telefono girato), copiato da Tablet.dc.html: barra laterale,
// intestazione con la data della copia, il titolo e le pillole dei conti, e la sezione aperta in una o due colonne.
// Il conto scelto nell'intestazione vale per Panoramica, Movimenti e Mesi, come nel mockup.
import type { ReactNode } from "react";
import { RigaScorrevole } from "../comuni/RigaScorrevole";
import { giornoCorto, nomeMese } from "../formato";
import { useRicordato } from "../Ricordi";
import type { Sezione } from "../sezioni";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";
import { Altro } from "./Altro";
import { BarraLaterale } from "./BarraLaterale";
import { Categorie } from "./Categorie";
import { chip } from "./comuni";
import { Mesi } from "./Mesi";
import { Movimenti } from "./Movimenti";
import { Panoramica } from "./Panoramica";

type Props = { sezione: Sezione; vai: (sezione: Sezione) => void; dueColonne: boolean };

export function Tablet({ sezione, vai, dueColonne }: Props) {
  const { dati, istantanea, preferenze, cambiaPreferenze } = useStatoApp();
  const [conto, setConto] = useRicordato<string | null>("tablet.conto", null);
  const daControllare = dati.movimenti.filter((m) => m.categoria === null).length;
  const mese = nomeMese(istantanea.oggi.slice(0, 7));
  const titoli: Record<Sezione, string> = { panoramica: mese, movimenti: "Movimenti", mesi: mese, categorie: "Categorie", altro: "Altro" };
  const conBanche = sezione !== "categorie" && sezione !== "altro";
  const schermate: Record<Sezione, ReactNode> = {
    panoramica: <Panoramica conto={conto} dueColonne={dueColonne} vai={vai} />,
    movimenti: <Movimenti conto={conto} dueColonne={dueColonne} />,
    mesi: <Mesi conto={conto} dueColonne={dueColonne} />,
    categorie: <Categorie dueColonne={dueColonne} />,
    altro: <Altro dueColonne={dueColonne} />,
  };

  return (
    <>
      <BarraLaterale aperta={sezione} daControllare={daControllare} vai={vai} scuro={preferenze.tema === "scuro"} cambiaTema={() => cambiaPreferenze({ tema: preferenze.tema === "scuro" ? "chiaro" : "scuro" })} />
      <div style={stile("flex: 1; min-width: 0; overflow-y: auto; padding: 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px")}>
        <header style={stile("display: flex; flex-direction: column; gap: 12px")}>
          <div style={stile("display: flex; flex-direction: column; gap: 4px")}>
            <span style={stile("font-size: 12px; color: var(--ink3)")}>{`Aggiornati al ${giornoCorto(istantanea.oggi)} · copia dal PC delle ${istantanea.copiaDelPc.slice(11, 16)}`}</span>
            <h1 style={stile("margin: 0; font-size: 28px; line-height: 1.2; font-weight: 700; letter-spacing: -0.01em")}>{titoli[sezione]}</h1>
          </div>
          {conBanche && (
            <RigaScorrevole etichetta="Filtra per conto" style={stile("display: flex; gap: 8px; overflow-x: auto; max-width: 100%; cursor: grab")}>
              {[{ id: null as string | null, nome: "Tutti i conti", colore: "#9aa4b2" }, ...dati.conti].map((c) => (
                <button key={c.id ?? "tutti"} type="button" aria-pressed={c.id === conto} onClick={() => setConto(c.id)} style={stile(chip(c.id === conto))}>
                  <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 50%"), background: c.colore }} />
                  {c.nome}
                </button>
              ))}
            </RigaScorrevole>
          )}
        </header>
        {schermate[sezione]}
      </div>
    </>
  );
}
