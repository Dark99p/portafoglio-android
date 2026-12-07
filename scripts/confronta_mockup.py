"""Confronto delle schermate dell'app con il mockup approvato, nel tema chiaro e nello scuro.

Per ogni schermata crea immagini/confronto/<schermata>-<tema>.png: mockup a sinistra, app al centro, differenze
a destra (in rosso i pixel diversi). Le differenze ammesse sono solo i numeri e i testi che vengono dai dati,
perché ogni tavola del mockup ha dati inventati suoi.

Uso (dalla cartella app, con «npx vite preview --port 4317» acceso): python scripts/confronta_mockup.py
"""
import os
import subprocess
from PIL import Image, ImageChops

RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARTELLA = os.path.join(RADICE, "..", "immagini", "confronto")
MOCKUP = "file:///C:/portafoglio-android/strumenti/mockup-locale"
APP = "http://127.0.0.1:4317"
SCHERMATE = [("panoramica", "Main"), ("movimenti", "Movimenti"), ("mesi", "Mesi"), ("categorie", "Categorie"), ("altro", "Altro")]


def foto(indirizzo: str, uscita: str, tema: str) -> None:
    ambiente = dict(os.environ, ATTESA="8000")
    subprocess.run(["node", "scripts/foto.mjs", indirizzo, "390", "844", uscita, tema], cwd=RADICE, check=True, env=ambiente, capture_output=True)


def main() -> None:
    os.makedirs(CARTELLA, exist_ok=True)
    for schermata, tavola in SCHERMATE:
        for tema in ("chiaro", "scuro"):
            a = os.path.join(CARTELLA, f"_mockup-{schermata}-{tema}.png")
            b = os.path.join(CARTELLA, f"_app-{schermata}-{tema}.png")
            foto(f"{MOCKUP}/{tavola}.dc.html", a, tema)
            foto(f"{APP}/?tema={tema}#{schermata}", b, tema)
            ia, ib = Image.open(a).convert("RGB"), Image.open(b).convert("RGB")
            diff = ImageChops.difference(ia, ib).convert("L").point(lambda v: 255 if v > 40 else 0)
            rosso = Image.new("RGB", ia.size, (220, 38, 38))
            sfondo = ImageChops.multiply(ib, Image.new("RGB", ib.size, (120, 120, 120)))
            evidenza = Image.composite(rosso, sfondo, diff)
            tela = Image.new("RGB", (ia.width * 3 + 40, ia.height), "white")
            for i, im in enumerate((ia, ib, evidenza)):
                tela.paste(im, (i * (ia.width + 20), 0))
            tela.save(os.path.join(CARTELLA, f"{schermata}-{tema}.png"))
            quota = sum(1 for v in diff.get_flattened_data() if v) / (ia.width * ia.height)
            print(f"{schermata:<11} {tema:<7} pixel diversi: {quota:.1%}")
            os.remove(a)
            os.remove(b)


if __name__ == "__main__":
    main()
