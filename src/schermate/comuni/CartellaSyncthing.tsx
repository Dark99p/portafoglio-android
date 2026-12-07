// In Altro, sotto «Sincronizzato con il PC»: la cartella di Syncthing scelta con il selettore di Android e «Cambia la
// cartella». Solo sul telefono vero (nel banco di prova sul PC non c'è una cartella da scegliere).
import { useEffect, useState } from "react";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";

export function CartellaSyncthing() {
  const { sceltaCartella, apriDati } = useStatoApp();
  const [nome, setNome] = useState<string | null>(null);
  const [errore, setErrore] = useState("");
  useEffect(() => {
    let attivo = true;
    void sceltaCartella?.stato().then((s) => attivo && setNome(s.nome));
    return () => {
      attivo = false;
    };
  }, [sceltaCartella]);
  if (!sceltaCartella) return null;

  const cambia = async () => {
    const esito = await sceltaCartella.scegli();
    if (!esito.ok) return setErrore(esito.errore ?? "Nessuna cartella scelta.");
    setErrore("");
    setNome(esito.nome ?? null);
    await apriDati();
  };

  return (
    <div style={stile("display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap")}>
      <span style={stile("font-size: 13px; color: var(--ink2)")}>{`Cartella di Syncthing: ${nome ?? "non scelta"}`}</span>
      <button type="button" onClick={() => void cambia()} style={stile("min-height: 40px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 13px; font-weight: 600; cursor: pointer")}>
        Cambia la cartella
      </button>
      {errore && <span role="alert" style={stile("width: 100%; font-size: 13px; font-weight: 600; color: var(--neg)")}>{errore}</span>}
    </div>
  );
}
