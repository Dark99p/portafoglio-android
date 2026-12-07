// Il banco di prova sul PC (prova.html): la stessa app con i dati e la cassaforte di prova, dentro la cornice.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../stile.css";
import { archivioDiProva } from "../adattatori/archivio-prova";
import { creaCassaforteDiProva } from "../adattatori/cassaforte-prova";
import { preferenzeLocali } from "../adattatori/preferenze-locali";
import { Banco } from "./Banco";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Banco archivio={archivioDiProva} preferenze={preferenzeLocali} cassaforte={creaCassaforteDiProva()} />
  </StrictMode>,
);
