// Sblocco, copiata da Accesso.dc.html del mockup approvato: impronta nel foglio dal basso, oppure password con l'occhio.
// Con «grande» (tablet e pieghevole aperto) è quella di TabletAccesso.dc.html: colonna di 440 px al centro e finestra
// dell'impronta al centro dello schermo.
// Alla prima apertura (cassaforte nuova) chiede il codice di abbinamento mostrato dal PC (fase A8: la chiave dei dati è
// quella del PC) e poi di scegliere la password, con i campi di «Cambia password»: il mockup non aveva queste schermate. Sul telefono vero la richiesta dell'impronta di Android parte da sola.
// Nel banco di prova sul PC la cassaforte di prova accetta «Esempio#2026».
import { useEffect, useRef, useState } from "react";
import { chiaveDaCodice, CodiceSbagliato } from "../../adattatori/abbinamento";
import { IconaImpronta, IconaOcchio, IconaOcchioChiuso, IconaPortafoglio } from "../icone";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";

const MAIN = "flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 32px 24px; text-align: center";
const MAIN_GRANDE = "flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 48px; text-align: center; max-width: 440px; margin: 0 auto; width: 100%; box-sizing: border-box";
const VELO = "position: absolute; inset: 0; background: var(--velo); display: flex; flex-direction: column; justify-content: flex-end";
const VELO_GRANDE = "position: absolute; inset: 0; background: var(--velo); display: flex; align-items: center; justify-content: center";
const FINESTRA = "background: var(--card); border-radius: 28px 28px 0 0; padding: 24px 24px 32px; display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center";
const FINESTRA_GRANDE = "width: 400px; background: var(--card); border-radius: 28px; padding: 32px; box-shadow: 0 16px 48px rgba(15,23,42,.25); display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center";
const PULSANTE = "min-height: 48px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 14px; font-weight: 600; cursor: pointer";

export function Sblocco({ sbloccato, grande = false }: { sbloccato: () => void; grande?: boolean }) {
  const dispositivo = grande ? "dispositivo" : "telefono";
  const { cassaforte, preferenze, cambiaPreferenze, improntaAutomatica, sceltaCartella, lettoreQr } = useStatoApp();
  const [modo, setModo] = useState<"impronta" | "password" | "crea">(preferenze.impronta ? "impronta" : "password");
  const [vedi, setVedi] = useState(false);
  const [password, setPassword] = useState("");
  const [ripetuta, setRipetuta] = useState("");
  const [codice, setCodice] = useState("");
  const [chiaveDelPc, setChiaveDelPc] = useState<Uint8Array | null>(null);
  const [cartellaPronta, setCartellaPronta] = useState(!sceltaCartella);
  const [errore, setErrore] = useState("");
  const avviata = useRef(false);

  const conImpronta = async () => {
    const esito = await cassaforte.sbloccaConImpronta();
    if (esito.ok) return sbloccato();
    setModo("password");
    setErrore(esito.errore);
    // se Android ha annullato l'impronta (impronta nuova nelle impostazioni) si spegne anche l'interruttore
    if (!(await cassaforte.improntaAttiva())) cambiaPreferenze({ impronta: false });
  };
  useEffect(() => {
    let attivo = true;
    void (async () => {
      const stato = await cassaforte.stato();
      if (!attivo) return;
      if (stato === "nuova") return setModo("crea");
      // decide la cassaforte, non le preferenze (potrebbero essere rimaste indietro): senza impronta, la password
      const attiva = await cassaforte.improntaAttiva();
      if (!attivo) return;
      if (!attiva) {
        setModo("password");
        if (preferenze.impronta) cambiaPreferenze({ impronta: false });
      } else if (improntaAutomatica && !avviata.current) {
        avviata.current = true;
        setModo("impronta");
        void conImpronta();
      }
    })();
    return () => {
      attivo = false;
    };
    // solo all'apertura dello sblocco
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const continua = async (testo = codice) => {
    try {
      const chiave = await chiaveDaCodice(testo);
      if (sceltaCartella) setCartellaPronta((await sceltaCartella.stato()).scelta);
      setChiaveDelPc(chiave);
      setErrore("");
    } catch (e) {
      setErrore(e instanceof CodiceSbagliato ? e.message : "Codice non valido.");
    }
  };
  const inquadra = async () => {
    if (!lettoreQr) return;
    const letto = await lettoreQr();
    if (!letto.ok || !letto.testo) return setErrore(letto.errore ?? "Lettura del QR annullata.");
    setCodice(letto.testo);
    await continua(letto.testo);
  };
  const scegliCartella = async () => {
    if (!sceltaCartella) return;
    const esito = await sceltaCartella.scegli();
    if (esito.ok) {
      setCartellaPronta(true);
      setErrore("");
    } else setErrore(esito.errore ?? "Nessuna cartella scelta.");
  };
  const crea = async () => {
    if (!chiaveDelPc) return;
    const esito = await cassaforte.crea(password, ripetuta, chiaveDelPc);
    if (esito.ok) sbloccato();
    else setErrore(esito.errore);
  };
  const conPassword = async () => {
    const esito = await cassaforte.sblocca(password);
    if (esito.ok) sbloccato();
    else setErrore(esito.errore);
  };

  return (
    <>
      <main style={stile(grande ? MAIN_GRANDE : MAIN)}>
        <span aria-hidden="true" style={stile("width: 64px; height: 64px; border-radius: 16px; background: var(--card); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; color: var(--ink)")}>
          <IconaPortafoglio />
        </span>
        <h1 style={stile("margin: 0; font-size: 28px; line-height: 1.2; font-weight: 700; letter-spacing: -0.01em")}>Portafoglio</h1>
        <p style={stile("margin: 0; font-size: 14px; line-height: 1.5; color: var(--ink2); max-width: 300px")}>{modo === "crea" ? `I dati di Portafoglio saranno cifrati su questo ${dispositivo}.` : `I dati sono cifrati su questo ${dispositivo}. Sblocca con l'impronta o con la password.`}</p>

        {modo === "crea" && !chiaveDelPc ? (
          <div style={stile("width: 100%; display: flex; flex-direction: column; gap: 12px; margin-top: 8px; text-align: left")}>
            <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Abbina con il PC</h2>
            <span style={stile("font-size: 13px; color: var(--ink2); line-height: 1.4")}>{`Sul PC apri Impostazioni › Telefono e premi «Abbina un telefono». ${lettoreQr ? "Inquadra il QR che compare, oppure scrivi il codice (comincia con PF1)." : "Scrivi qui il codice che compare (comincia con PF1)."}`}</span>
            {lettoreQr && (
              <button type="button" onClick={() => void inquadra()} style={stile("min-height: 48px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; cursor: pointer")}>
                Inquadra il QR
              </button>
            )}
            <label style={stile("display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--ink2)")}>
              Codice di abbinamento
              <input type="text" autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false} placeholder="PF1-…" value={codice} onChange={(e) => { setCodice(e.currentTarget.value); setErrore(""); }} style={stile("min-height: 48px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 16px")} />
            </label>
            {errore && <span role="alert" style={stile("font-size: 13px; font-weight: 600; color: var(--neg)")}>{errore}</span>}
            <button type="button" onClick={() => void continua()} style={stile("min-height: 48px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; cursor: pointer")}>
              Continua
            </button>
          </div>
        ) : modo === "crea" && !cartellaPronta ? (
          <div style={stile("width: 100%; display: flex; flex-direction: column; gap: 12px; margin-top: 8px; text-align: left")}>
            <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Scegli la cartella di Syncthing</h2>
            <span style={stile("font-size: 13px; color: var(--ink2); line-height: 1.4")}>Portafoglio legge i dati del PC dalla cartella «Portafoglio-telefono» di Syncthing-Fork. Nella schermata di Android tocca «Usa questa cartella» e poi «Consenti»: lo chiede una volta sola.</span>
            {errore && <span role="alert" style={stile("font-size: 13px; font-weight: 600; color: var(--neg)")}>{errore}</span>}
            <button type="button" onClick={() => void scegliCartella()} style={stile("min-height: 48px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; cursor: pointer")}>
              Scegli la cartella
            </button>
          </div>
        ) : modo === "crea" ? (
          <div style={stile("width: 100%; display: flex; flex-direction: column; gap: 12px; margin-top: 8px; text-align: left")}>
            <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Scegli la password del telefono</h2>
            <span style={stile("font-size: 13px; color: var(--ink2); line-height: 1.4")}>{`Apre Portafoglio su questo ${dispositivo}. Dopo potrai usare l'impronta, ma dopo un riavvio servirà la password.`}</span>
            <label style={stile("display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--ink2)")}>
              Nuova password (almeno 12 caratteri, lettere, numeri e simboli)
              <input type="password" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.currentTarget.value); setErrore(""); }} style={stile("min-height: 48px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 16px")} />
            </label>
            <label style={stile("display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--ink2)")}>
              Ripeti la nuova password
              <input type="password" autoComplete="new-password" value={ripetuta} onChange={(e) => { setRipetuta(e.currentTarget.value); setErrore(""); }} style={stile("min-height: 48px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 16px")} />
            </label>
            {errore && <span role="alert" style={stile("font-size: 13px; font-weight: 600; color: var(--neg)")}>{errore}</span>}
            <button type="button" onClick={() => void crea()} style={stile("min-height: 48px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; cursor: pointer")}>
              Crea la password
            </button>
          </div>
        ) : modo === "password" ? (
          <div style={stile("width: 100%; display: flex; flex-direction: column; gap: 12px; margin-top: 8px; text-align: left")}>
            <label style={stile("display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--ink2)")}>
              Password
              <span style={stile("position: relative; display: flex")}>
                <input
                  type={vedi ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.currentTarget.value);
                    setErrore("");
                  }}
                  style={stile("flex: 1; min-width: 0; min-height: 48px; padding: 0 52px 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 16px")}
                />
                <button type="button" aria-label={vedi ? "Nascondi la password" : "Mostra la password"} aria-pressed={vedi} onClick={() => setVedi(!vedi)} style={stile("position: absolute; right: 2px; top: 2px; bottom: 2px; width: 44px; border: 0; border-radius: 8px; background: transparent; color: var(--ink2); cursor: pointer; display: flex; align-items: center; justify-content: center")}>
                  {vedi ? <IconaOcchioChiuso /> : <IconaOcchio />}
                </button>
              </span>
            </label>
            {errore && <span role="alert" style={stile("font-size: 13px; font-weight: 600; color: var(--neg)")}>{errore}</span>}
            <button type="button" onClick={() => void conPassword()} style={stile("min-height: 48px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: center; cursor: pointer")}>
              Sblocca
            </button>
            {preferenze.impronta && <button type="button" onClick={() => setModo("impronta")} style={stile(PULSANTE)}>Usa l'impronta</button>}
          </div>
        ) : (
          <button type="button" onClick={() => setModo("impronta")} style={stile("margin-top: 8px; min-height: 48px; padding: 0 20px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 14px; font-weight: 600; cursor: pointer")}>
            Usa l'impronta
          </button>
        )}
        <span style={stile("font-size: 12px; color: var(--ink3); max-width: 300px; line-height: 1.4")}>{`Dopo un riavvio del ${dispositivo}, o se aggiungi un'impronta nelle impostazioni di Android, serve la password.`}</span>
      </main>

      {modo === "impronta" && (
        <div style={stile(grande ? VELO_GRANDE : VELO)}>
          <section role="dialog" aria-label="Sblocca Portafoglio" style={stile(grande ? FINESTRA_GRANDE : FINESTRA)}>
            {!grande && <span aria-hidden="true" style={stile("width: 32px; height: 4px; border-radius: 2px; background: var(--lineC)")} />}
            <h2 style={stile("margin: 0; font-size: 20px; font-weight: 600")}>Sblocca Portafoglio</h2>
            <span style={stile("font-size: 14px; color: var(--ink2)")}>Appoggia il dito sul sensore</span>
            <button type="button" aria-label="Impronta riconosciuta: apri Portafoglio" onClick={() => void conImpronta()} style={stile("width: 72px; height: 72px; padding: 0; border: 0; border-radius: 50%; background: var(--chip); color: var(--pos); display: flex; align-items: center; justify-content: center; cursor: pointer")}>
              <IconaImpronta />
            </button>
            <span style={stile("font-size: 12px; color: var(--ink3)")}>Nella prova: tocca l'impronta per entrare</span>
            <button type="button" onClick={() => setModo("password")} style={stile("min-height: 48px; padding: 0 16px; border: 0; background: transparent; color: var(--pos); font-size: 14px; font-weight: 600; cursor: pointer")}>
              Usa la password
            </button>
          </section>
        </div>
      )}
    </>
  );
}
