// Composizione: qui si decide quali adattatori usa l'app.
// - Sul telefono (Capacitor): cassaforte vera (Argon2id + impronta con il Keystore), orologio di Android, FLAG_SECURE.
// - Nel browser del PC (foto di confronto con il mockup): cassaforte di prova («Esempio#2026»).
// Sul telefono i dati sono la copia cifrata del PC nella cartella condivisa (fase A8: cartella dell'app; A9: Syncthing).
import { Capacitor } from "@capacitor/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./stile.css";
import App from "./App.tsx";
import { archivioDiProva } from "./adattatori/archivio-prova";
import { cartellaNativa, sceltaCartellaNativa } from "./adattatori/cartella-nativa";
import { creaCassaforteDiProva } from "./adattatori/cassaforte-prova";
import { cifraturaWeb } from "./adattatori/cifratura-web";
import { depositoLocale } from "./adattatori/deposito-locale";
import { nomeDispositivo } from "./adattatori/dispositivo-locale";
import { nativo } from "./adattatori/nativo";
import { improntaCapacitor } from "./adattatori/impronta-capacitor";
import { orologioCapacitor } from "./adattatori/orologio";
import { preferenzeLocali } from "./adattatori/preferenze-locali";
import { ricordoLocale } from "./adattatori/ricordo-locale";
import { schermoCapacitor } from "./adattatori/schermo-capacitor";
import { creaCassaforte } from "./casi-uso/cassaforte";
import { creaSincronizzazione } from "./casi-uso/sincronizzazione";
import { SEZIONI, type Sezione } from "./schermate/sezioni";

const telefono = Capacitor.isNativePlatform();
const radice = createRoot(document.getElementById("root")!);

if (telefono) {
  radice.render(
    <StrictMode>
      <App
        archivio={creaSincronizzazione({ cartella: cartellaNativa, cifratura: cifraturaWeb, ricordo: ricordoLocale, dispositivo: nomeDispositivo() })}
        preferenze={preferenzeLocali}
        cassaforte={creaCassaforte({ deposito: depositoLocale, cifratura: cifraturaWeb, impronta: improntaCapacitor, orologio: orologioCapacitor })}
        orologio={orologioCapacitor}
        schermo={schermoCapacitor}
        improntaAutomatica
        sceltaCartella={sceltaCartellaNativa}
        lettoreQr={() => nativo.leggiQr()}
      />
    </StrictMode>,
  );
} else {
  // per le foto di confronto con il mockup: #movimenti apre già sbloccata quella schermata (#sblocco lo sblocco),
  // ?tema=scuro il tema scuro, ?misura=1280x800 una misura imposta (per vedere il tablet in una finestra qualsiasi)
  const daIndirizzo = location.hash.slice(1) as Sezione;
  const parametri = new URLSearchParams(location.search);
  const temaDaIndirizzo = parametri.get("tema");
  if (temaDaIndirizzo === "scuro" || temaDaIndirizzo === "chiaro") preferenzeLocali.scrivi({ ...preferenzeLocali.leggi(), tema: temaDaIndirizzo });
  const misura = /^(\d+)x(\d+)$/.exec(parametri.get("misura") ?? "");
  radice.render(
    <StrictMode>
      <App
        archivio={archivioDiProva}
        preferenze={preferenzeLocali}
        cassaforte={creaCassaforteDiProva()}
        sezioneIniziale={SEZIONI.includes(daIndirizzo) ? daIndirizzo : undefined}
        sbloccatoAllInizio={SEZIONI.includes(daIndirizzo)}
        finestra={misura ? { larghezza: Number(misura[1]), altezza: Number(misura[2]) } : undefined}
      />
    </StrictMode>,
  );
}
