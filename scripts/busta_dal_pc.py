"""Busta di prova creata dal cassaforte.py vero del PC, per provare che il telefono apre lo stesso formato.

Argon2id con parametri piccoli (per test veloci) e una password inventata: nessun dato vero.
Uso (dalla cartella app):
  & "python" scripts\\busta_dal_pc.py
"""

import json
from pathlib import Path

from portafoglio import cassaforte

USCITA = Path(__file__).with_name("busta-pc.json")
PASSWORD = "Prova#telefono-2026"
CHIAVE = bytes(range(32))  # chiave dei dati inventata e riconoscibile

cassaforte.PARAMETRI_ARGON2 = {"time_cost": 1, "memory_cost": 64, "parallelism": 4}
busta = cassaforte._busta_con_segreto(PASSWORD, CHIAVE, "password")
USCITA.write_text(json.dumps({"password": PASSWORD, "chiave": CHIAVE.hex(), "busta": busta}, indent=2), encoding="utf-8")
print(f"scritta {USCITA}")
