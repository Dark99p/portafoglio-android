// Gli interruttori di sicurezza di Altro (telefono e tablet): l'impronta si attiva davvero (chiede il dito e chiude la
// chiave con il Keystore) e si spegne solo se riesce; «Nascondi nelle app recenti» comanda lo schermo (FLAG_SECURE).
import { useState } from "react";
import { useStatoApp } from "../StatoApp";

export function useSicurezza() {
  const { preferenze, cambiaPreferenze, cassaforte, schermo } = useStatoApp();
  const [errore, setErrore] = useState("");
  const [inCorso, setInCorso] = useState(false);

  const cambiaImpronta = async () => {
    if (inCorso) return;
    setInCorso(true);
    setErrore("");
    try {
      if (preferenze.impronta) {
        await cassaforte.disattivaImpronta();
        cambiaPreferenze({ impronta: false });
      } else {
        const esito = await cassaforte.attivaImpronta();
        if (esito.ok) cambiaPreferenze({ impronta: true });
        else setErrore(esito.errore);
      }
    } finally {
      setInCorso(false);
    }
  };

  const cambiaNascondi = () => {
    const nuovo = !preferenze.nascondiNelleRecenti;
    cambiaPreferenze({ nascondiNelleRecenti: nuovo });
    void schermo.nascondi(nuovo);
  };

  return { cambiaImpronta, cambiaNascondi, errore };
}
