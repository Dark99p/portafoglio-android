// Il vestito del telefono: la schermata aperta e la barra in basso. Sblocco e sezione li tiene Portafoglio.
import type { ReactNode } from "react";
import type { Sezione } from "../sezioni";
import { useStatoApp } from "../StatoApp";
import { BarraInBasso } from "./BarraInBasso";
import { Altro } from "./Altro";
import { Categorie } from "./Categorie";
import { Mesi } from "./Mesi";
import { Movimenti } from "./Movimenti";
import { Panoramica } from "./Panoramica";

export function Telefono({ sezione, vai }: { sezione: Sezione; vai: (sezione: Sezione) => void }) {
  const { dati } = useStatoApp();
  const daControllare = dati.movimenti.filter((m) => m.categoria === null).length;
  const schermate: Record<Sezione, ReactNode> = {
    panoramica: <Panoramica vai={vai} />,
    movimenti: <Movimenti />,
    mesi: <Mesi />,
    categorie: <Categorie />,
    altro: <Altro />,
  };
  return (
    <>
      {schermate[sezione]}
      <BarraInBasso aperta={sezione} daControllare={daControllare} vai={vai} />
    </>
  );
}
