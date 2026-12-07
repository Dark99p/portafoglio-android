// Dopo lo sblocco, finché la copia del PC non è aperta: «Apro la copia del PC…», oppure il motivo per cui non si apre
// (non c'è ancora, è rovinata o vecchia, la chiave è cambiata) con «Riprova». Se il PC ha cambiato chiave si riabbina
// qui: codice nuovo + password del telefono. Stessa grafica dello sblocco (il mockup non aveva questa schermata).
import { useState } from "react";
import { chiaveDaCodice, CodiceSbagliato } from "../../adattatori/abbinamento";
import { IconaPortafoglio } from "../icone";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";

const MAIN = "flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 32px 24px; text-align: center";
const MAIN_GRANDE = "flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 48px; text-align: center; max-width: 440px; margin: 0 auto; width: 100%; box-sizing: border-box";
const ETICHETTA = "display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--ink2)";
const CAMPO = "min-height: 48px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 16px";
const PRIMARIO = "min-height: 48px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; cursor: pointer";
const SECONDARIO = "min-height: 48px; padding: 0 20px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 14px; font-weight: 600; cursor: pointer";

export function AttesaDati({ grande = false }: { grande?: boolean }) {
  const { caricamento, apriDati, cassaforte, sceltaCartella } = useStatoApp();
  const [codice, setCodice] = useState("");
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState("");

  const scegliDiNuovo = async () => {
    if (!sceltaCartella) return;
    const esito = await sceltaCartella.scegli();
    if (esito.ok) await apriDati();
    else setErrore(esito.errore ?? "Nessuna cartella scelta.");
  };
  const riabbina = async () => {
    try {
      const chiave = await chiaveDaCodice(codice);
      const esito = await cassaforte.riabbina(password, chiave);
      if (!esito.ok) return setErrore(esito.errore);
      setErrore("");
      await apriDati();
    } catch (e) {
      setErrore(e instanceof CodiceSbagliato ? e.message : "Riabbinamento non riuscito: riprova.");
    }
  };

  return (
    <main style={stile(grande ? MAIN_GRANDE : MAIN)}>
      <span aria-hidden="true" style={stile("width: 64px; height: 64px; border-radius: 16px; background: var(--card); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; color: var(--ink)")}>
        <IconaPortafoglio />
      </span>
      <h1 style={stile("margin: 0; font-size: 28px; line-height: 1.2; font-weight: 700; letter-spacing: -0.01em")}>Portafoglio</h1>
      {caricamento?.stato === "errore" ? (
        <>
          <p role="alert" style={stile("margin: 0; font-size: 14px; line-height: 1.5; color: var(--ink2); max-width: 320px")}>{caricamento.errore}</p>
          {caricamento.motivo === "chiave" && (
            <div style={stile("width: 100%; display: flex; flex-direction: column; gap: 12px; margin-top: 8px; text-align: left")}>
              <label style={stile(ETICHETTA)}>
                Codice di abbinamento
                <input type="text" autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false} placeholder="PF1-…" value={codice} onChange={(e) => setCodice(e.currentTarget.value)} style={stile(CAMPO)} />
              </label>
              <label style={stile(ETICHETTA)}>
                Password del telefono
                <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.currentTarget.value)} style={stile(CAMPO)} />
              </label>
              {errore && <span style={stile("font-size: 13px; font-weight: 600; color: var(--neg)")}>{errore}</span>}
              <button type="button" onClick={() => void riabbina()} style={stile(PRIMARIO)}>Riabbina</button>
            </div>
          )}
          {caricamento.motivo === "cartella" && sceltaCartella && (
            <>
              {errore && <span style={stile("font-size: 13px; font-weight: 600; color: var(--neg)")}>{errore}</span>}
              <button type="button" onClick={() => void scegliDiNuovo()} style={stile(PRIMARIO + "; padding: 0 20px")}>Scegli di nuovo la cartella</button>
            </>
          )}
          <button type="button" onClick={() => void apriDati()} style={stile(SECONDARIO)}>Riprova</button>
        </>
      ) : (
        <p role="status" style={stile("margin: 0; font-size: 14px; color: var(--ink2)")}>Apro la copia del PC…</p>
      )}
    </main>
  );
}
