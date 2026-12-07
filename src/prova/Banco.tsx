// Banco di prova sul PC: la stessa App dentro una cornice grande quanto il dispositivo scelto, in dp.
// Cambiando dispositivo, girando o piegando, l'App resta montata e riceve solo la nuova misura: così si vede che la
// schermata, la ricerca e lo sblocco restano, come sul telefono vero. Serve solo sul PC: non entra nell'APK.
import { useState } from "react";
import App from "../App";
import { scegliDisposizione } from "../disposizione";
import type { Archivio } from "../porte/archivio";
import type { Cassaforte } from "../porte/cassaforte";
import type { ArchivioPreferenze } from "../porte/preferenze";
import { useFinestra } from "../schermate/finestra";
import { DISPOSITIVI } from "./dispositivi";

const ALTEZZA_STRUMENTI = 64;
const MARGINE = 24;

const STRUMENTI: React.CSSProperties = {
  height: ALTEZZA_STRUMENTI, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 12, padding: "0 16px",
  background: "#1f2937", color: "#f9fafb", fontFamily: '"Inter Variable", system-ui, sans-serif', fontSize: 14, flexWrap: "wrap",
};
const PULSANTE: React.CSSProperties = {
  minHeight: 36, padding: "0 14px", borderRadius: 8, border: "1px solid #6b7280", background: "#374151", color: "#f9fafb",
  fontSize: 14, fontWeight: 600, fontFamily: "inherit", cursor: "pointer",
};

type Props = { archivio: Archivio; preferenze: ArchivioPreferenze; cassaforte?: Cassaforte };

export function Banco({ archivio, preferenze, cassaforte }: Props) {
  const [id, setId] = useState(DISPOSITIVI[0].id);
  const [girato, setGirato] = useState(false);
  const [aperto, setAperto] = useState(false);
  const pc = useFinestra();

  const dispositivo = DISPOSITIVI.find((d) => d.id === id) ?? DISPOSITIVI[0];
  const schermo = dispositivo.aperto && aperto ? dispositivo.aperto : dispositivo;
  const larghezza = girato ? schermo.altezza : schermo.larghezza;
  const altezza = girato ? schermo.larghezza : schermo.altezza;
  const verticale = altezza >= larghezza;
  const { barra, dueColonne } = scegliDisposizione(larghezza, altezza, verticale);
  const descrizione = barra === "basso" ? "barra in basso" : `barra di lato, ${dueColonne ? "due colonne" : "una colonna"}`;
  // se il dispositivo non entra nella finestra del PC la cornice si rimpicciolisce; l'app riceve comunque le misure vere
  const scala = Math.min(1, (pc.larghezza - 2 * MARGINE) / larghezza, (pc.altezza - ALTEZZA_STRUMENTI - 2 * MARGINE) / altezza);

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", background: "#e5e7eb" }}>
      <div role="toolbar" aria-label="Banco di prova" style={STRUMENTI}>
        <strong style={{ fontWeight: 700 }}>Prova di Portafoglio</strong>
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          Dispositivo
          <select
            aria-label="Dispositivo"
            value={id}
            onChange={(e) => {
              setId(e.currentTarget.value);
              setGirato(false);
              setAperto(false);
            }}
            style={{ ...PULSANTE, fontWeight: 500 }}
          >
            {DISPOSITIVI.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nome}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => setGirato(!girato)} style={PULSANTE}>
          Gira
        </button>
        <button type="button" disabled={!dispositivo.aperto} onClick={() => setAperto(!aperto)} style={{ ...PULSANTE, ...(dispositivo.aperto ? {} : { opacity: 0.4, cursor: "default" }) }}>
          Piega / apri
        </button>
        <span style={{ color: "#d1d5db" }}>{`${larghezza} × ${altezza} dp · ${descrizione}`}</span>
        {scala < 1 && <span style={{ color: "#9ca3af" }}>{`(mostrato al ${Math.round(scala * 100)}%)`}</span>}
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex", justifyContent: "center", alignItems: "flex-start", padding: MARGINE, overflow: "hidden" }}>
        <div style={{ width: larghezza * scala, height: altezza * scala, flexShrink: 0 }}>
          <div
            style={{
              width: larghezza, height: altezza, transform: `scale(${scala})`, transformOrigin: "top left", position: "relative",
              overflow: "hidden", borderRadius: 24, boxShadow: "0 12px 40px rgba(15,23,42,.35)", background: "#000",
            }}
          >
            <App archivio={archivio} preferenze={preferenze} cassaforte={cassaforte} finestra={{ larghezza, altezza, verticale }} />
          </div>
        </div>
      </div>
    </div>
  );
}
