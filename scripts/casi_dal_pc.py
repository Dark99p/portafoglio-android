"""Casi di confronto per le regole dei soldi dell'app Android, calcolati dal motore vero del PC.

Crea un database di prova cifrato in una cartella temporanea (cancellata alla fine), lo riempie con dati
inventati generati con un seme fisso, chiama le funzioni del motore e salva dati e risultati in casi-pc.json.
I test TypeScript (scripts/casi-pc.test.ts e src/dominio/*.test.ts) rifanno gli stessi calcoli e confrontano.

Uso (dalla cartella app):
  & "python" scripts\\casi_dal_pc.py
Nessun dato vero: tutto è inventato qui.
"""

import json
import random
import tempfile
from datetime import date, timedelta
from pathlib import Path

from portafoglio.database import apri_database
from portafoglio.importazione import applica_regole, parola_chiave
from portafoglio.regole import Regola, categoria_per
from portafoglio.servizi import conti, movimenti, riepilogo_mese, saldi_mensili, settimane_del_mese

SEME = 2026
USCITA = Path(__file__).with_name("casi-pc.json")

DESCRIZIONI = [
    "ESSELUNGA MILANO", "Esselunga", "Lidl Italia", "Bar Centrale", "Barbiere Gino", "BAR", "Pizzeria Da Gino",
    "POS 4821 TABACCHI 23", "Amazon*Mktp IT", "AMAZON", "Pagamento;Enel Energia", "Affitto ottobre", "Trenord",
    "Spotify AB", "Netflix.com", "Iliad", "Mario Rossi · Cena", "Stipendio ottobre", "Straße Café", "STRASSE CAFE",
    "ÉPICERIE PARIS", "Caffè Più", "pagamento POS carta", "Zara", "Vinted", "Prelievo bancomat", "Coop  Lombardia",
    "Zalando SE", "Italo Treno", "A2A Energia", "Ristorante Nuovo", "Gelateria", "PIADINERIA", "Benzina Q8",
]
NOTE = ["", "", "", "regalo", "Cena con Luca", "rimborso a Marco", "ÈPICO"]
CONTI = [  # id, banca, nome, tipo, colore, saldo iniziale, risparmio
    ("rv", "Revolut", "Revolut", "conto", "#7c3aed", 50000, 0),
    ("bb", "Buddy Bank", "", "conto", "#0d9488", 120000, 0),
    ("rs", "Revolut", "Risparmio", "risparmio", "#2563eb", 300000, 1),
    ("ps", "PostePay", "PostePay", "carta", "#ca8a04", 0, 0),
]
REGOLE_UTENTE = [("Mario Rossi", "Rimborsi"), ("Straße", "Altro"), ("Gelateria", "Ristoranti e bar"), ("Prelievo", "Prelievi")]
CATEGORIE_NUOVE = [("Rimborsi", "#be185d"), ("Prelievi", "#b45309")]


def giorno_a_caso(r: random.Random) -> str:
    inizio, fine = date(2026, 1, 1), date(2028, 2, 29)
    return (inizio + timedelta(days=r.randrange((fine - inizio).days + 1))).isoformat()


def main() -> None:
    r = random.Random(SEME)
    with tempfile.TemporaryDirectory() as cartella:
        conn = apri_database(Path(cartella) / "prova.db", "chiave-di-prova")
        with conn:
            for c in CONTI:
                conn.execute(
                    "INSERT INTO conti (id, banca, nome, tipo, colore, saldo_iniziale_cent, data_saldo_iniziale, risparmio)"
                    " VALUES (?, ?, ?, ?, ?, ?, '2025-12-31', ?)", c)
            for nome, colore in CATEGORIE_NUOVE:
                conn.execute("INSERT INTO categorie (nome, colore) VALUES (?, ?)", (nome, colore))
            for testo, categoria in REGOLE_UTENTE:
                conn.execute("INSERT INTO regole (testo, categoria, origine) VALUES (?, ?, 'creata da te')", (testo, categoria))
        regole = [Regola(t, c) for t, c in conn.execute("SELECT testo, categoria FROM regole ORDER BY id")]
        nomi_categorie = [n for (n,) in conn.execute("SELECT nome FROM categorie")]

        with conn:
            for i in range(600):
                conto = r.choice(["rv", "rv", "bb", "bb", "rs", "ps"])
                data = giorno_a_caso(r)
                if r.random() < 0.08:  # trasferimento tra due conti: due movimenti
                    altro = r.choice([c for c in ("rv", "bb", "rs", "ps") if c != conto])
                    importo = r.randrange(1000, 50000)
                    for j, (cc, segno) in enumerate(((conto, -1), (altro, 1))):
                        conn.execute(
                            "INSERT INTO movimenti (impronta, conto, data, descrizione, importo_cent, categoria, origine,"
                            " creato_il, nota, categoria_manuale) VALUES (?, ?, ?, ?, ?, 'Trasferimento tra conti', 'file',"
                            " '2026-10-28', '', 0)", (f"t{i:04d}{j}", cc, data, "Trasferimento", segno * importo))
                    continue
                descrizione = r.choice(DESCRIZIONI)
                importo = r.randrange(50, 150000) if descrizione.startswith(("Stipendio", "Mario")) else -r.randrange(50, 80000)
                manuale = r.random() < 0.1
                if manuale:
                    categoria = r.choice(nomi_categorie)
                elif r.random() < 0.15:
                    categoria = None  # resta "Da controllare" anche se una regola lo riconoscerebbe: lo sistema applica_regole
                else:
                    categoria = categoria_per(descrizione, regole)
                conn.execute(
                    "INSERT INTO movimenti (impronta, conto, data, descrizione, importo_cent, categoria, origine, creato_il,"
                    " nota, categoria_manuale) VALUES (?, ?, ?, ?, ?, ?, 'file', '2026-10-28', ?, ?)",
                    (f"m{i:04d}", conto, data, descrizione, importo, categoria, r.choice(NOTE), int(manuale)))

        def tutti_i_movimenti() -> list[dict]:
            righe = conn.execute(
                "SELECT impronta, conto, data, descrizione, nota, importo_cent, categoria, categoria_manuale FROM movimenti"
                " ORDER BY impronta").fetchall()
            return [{"impronta": i, "conto": c, "data": d, "descrizione": de, "nota": n, "importo": im, "categoria": ca,
                     "categoriaManuale": bool(m)} for i, c, d, de, n, im, ca, m in righe]

        prima = tutti_i_movimenti()
        cambiati = applica_regole(conn)
        dopo = tutti_i_movimenti()

        mesi = [(a, m) for a in (2026, 2027, 2028) for m in range(1, 13) if (a, m) <= (2028, 2)]
        casi = {
            "seme": SEME,
            "dati": {
                "conti": [{"id": i, "banca": b, "nome": n, "tipo": t, "colore": co, "saldoIniziale": s, "risparmio": bool(ri)}
                          for i, b, n, t, co, s, ri in CONTI],
                "categorie": [{"nome": n, "colore": c} for n, c in conn.execute("SELECT nome, colore FROM categorie ORDER BY nome")],
                "regole": [{"testo": t, "categoria": c} for t, c in conn.execute("SELECT testo, categoria FROM regole ORDER BY id")],
                "movimenti": dopo,
            },
            "applicaRegole": {"prima": prima, "dopo": dopo, "cambiati": cambiati},
            "categoriaPer": [{"descrizione": d, "categoria": categoria_per(d, regole)}
                             for d in DESCRIZIONI + ["barbiere", "Bar-Centrale", "il bar", "STRASSE", "straße", "  esselunga  "]],
            "parolaChiave": [{"descrizione": d, "parola": parola_chiave(d)} for d in DESCRIZIONI + ["POS 12 34", "*;*"]],
            "settimane": [{"anno": a, "mese": m, "settimane": [{"inizio": s.inizio.isoformat(), "fine": s.fine.isoformat()}
                                                              for s in settimane_del_mese(a, m)]} for a, m in mesi],
            "riepiloghi": [{"anno": a, "mese": m, "conto": c, "risultato": riepilogo_mese(conn, a, m, c)}
                           for a, m in mesi for c in (None, "rv", "rs")],
            "saldiMensili": [{"finoA": f, "risultato": saldi_mensili(conn, date.fromisoformat(f))}
                             for f in ("2026-01-15", "2026-10-27", "2028-02-29")],
            "conti": {"finoA": "2026-10-27", "risultato": conti(conn, date(2026, 10, 27))},
            "movimenti": [
                {"filtro": f, "risultato": movimenti(conn, **{k: (date.fromisoformat(v) if k == "settimana_inizio" else v)
                                                            for k, v in f.items()})}
                for f in (
                    {}, {"anno": 2026}, {"anno": 2026, "mese": 10}, {"anno": 2026, "mese": 10, "settimana_inizio": "2026-10-05"},
                    {"conto": "rs"}, {"categoria": "Da controllare"}, {"categoria": "Spesa alimentare", "anno": 2027},
                    {"testo": "bar"}, {"testo": "BAR"}, {"testo": "è"}, {"testo": "ÈPICO"}, {"testo": "straße"}, {"testo": "luca"},
                    {"anno": 2028, "mese": 2, "conto": "bb", "testo": "e"},
                )
            ],
        }
        conn.close()
    USCITA.write_text(json.dumps(casi, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Scritto {USCITA.name}: {len(dopo)} movimenti, {len(casi['riepiloghi'])} riepiloghi, {cambiati} sistemati dalle regole")


if __name__ == "__main__":
    main()
