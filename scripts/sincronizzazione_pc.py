"""Il PC vero per la prova in comune della sincronizzazione (scripts/sincronizzazione.test.ts).

  prepara <cartella>  crea un database di prova (dati inventati), abbina un telefono e scrive la copia: stampa il codice
  applica <cartella>  applica le modifiche del telefono, riscrive la copia: stampa l'esito

Uso (dalla cartella app):
  & "python" scripts\\sincronizzazione_pc.py prepara <cartella>
Nessun dato vero: database di sviluppo in una cartella temporanea.
"""

import json
import sys
from datetime import date, datetime
from pathlib import Path

from portafoglio import telefono
from portafoglio.database import apri_database
from portafoglio.sviluppo import crea_database_di_sviluppo

OGGI = date(2026, 10, 27)
ADESSO = datetime(2026, 10, 27, 10, 42)


def main() -> None:
    comando, cartella = sys.argv[1], Path(sys.argv[2])
    db = cartella / "_pc-di-prova.db"
    if comando == "prepara":
        crea_database_di_sviluppo(db, "prova")
    conn = apri_database(db, "prova")
    try:
        if comando == "prepara":
            codice = telefono.abbina(conn)
            telefono.scrivi_copia(conn, cartella, OGGI, ADESSO)
            print(json.dumps({"codice": codice}))
        elif comando == "applica":
            esito = telefono.applica_modifiche(conn, cartella)
            telefono.scrivi_copia(conn, cartella, OGGI, ADESSO)
            regole = [t for (t,) in conn.execute("SELECT testo FROM regole")]
            print(json.dumps({**esito, "richieste": sorted(esito["richieste"]), "regole": regole}))
    finally:
        conn.close()


if __name__ == "__main__":
    main()
