"""Confronto delle schermate del tablet e del pieghevole aperto con le tavole del mockup approvato.

Per ogni tavola e sezione crea immagini/confronto/tablet-<tavola>-<sezione>-<tema>.png: mockup a sinistra, app al
centro, differenze a destra (in rosso). Le differenze ammesse sono solo nei dati: ogni tavola del mockup ha i suoi
numeri inventati. Nel mockup la sezione si apre con un clic sulla barra laterale; nell'app con #sezione e ?misura.

Uso (dalla cartella app, con «npx vite preview --port 4317» acceso): python scripts/confronta_tablet.py
"""
import os
import subprocess
from PIL import Image, ImageChops

RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARTELLA = os.path.join(RADICE, "..", "immagini", "confronto")
MOCKUP = "file:///C:/portafoglio-android/strumenti/mockup-locale"
APP = "http://127.0.0.1:4317"
SEZIONI = ["panoramica", "movimenti", "mesi", "categorie", "altro"]
# tavola, larghezza, altezza, sezioni, temi
TAVOLE = [
    ("Tablet", 1280, 800, SEZIONI, ("chiaro", "scuro")),
    ("TabletVerticale", 800, 1280, SEZIONI, ("chiaro",)),
    ("FoldAperto", 884, 1104, ["panoramica", "movimenti"], ("chiaro",)),
    ("FoldApertoOrizzontale", 1104, 884, ["panoramica", "movimenti"], ("chiaro",)),
]


def foto(indirizzo: str, larghezza: int, altezza: int, uscita: str, tema: str, prima: str = "") -> None:
    ambiente = dict(os.environ, ATTESA="8000", PRIMA=prima)
    subprocess.run(["node", "scripts/foto.mjs", indirizzo, str(larghezza), str(altezza), uscita, tema], cwd=RADICE, check=True, env=ambiente, capture_output=True)


def affianca(a: str, b: str, nome: str) -> float:
    ia, ib = Image.open(a).convert("RGB"), Image.open(b).convert("RGB")
    diff = ImageChops.difference(ia, ib).convert("L").point(lambda v: 255 if v > 40 else 0)
    rosso = Image.new("RGB", ia.size, (220, 38, 38))
    sfondo = ImageChops.multiply(ib, Image.new("RGB", ib.size, (120, 120, 120)))
    evidenza = Image.composite(rosso, sfondo, diff)
    tela = Image.new("RGB", (ia.width * 3 + 40, ia.height), "white")
    for i, im in enumerate((ia, ib, evidenza)):
        tela.paste(im, (i * (ia.width + 20), 0))
    tela.save(os.path.join(CARTELLA, nome))
    os.remove(a)
    os.remove(b)
    return sum(1 for v in diff.get_flattened_data() if v) / (ia.width * ia.height)


def main() -> None:
    os.makedirs(CARTELLA, exist_ok=True)
    for tavola, larghezza, altezza, sezioni, temi in TAVOLE:
        for sezione in sezioni:
            for tema in temi:
                a = os.path.join(CARTELLA, "_mockup.png")
                b = os.path.join(CARTELLA, "_app.png")
                clic = f"document.querySelectorAll('nav[aria-label=Sezioni] button')[{SEZIONI.index(sezione)}].click()"
                foto(f"{MOCKUP}/{tavola}.dc.html", larghezza, altezza, a, tema, clic)
                foto(f"{APP}/?tema={tema}&misura={larghezza}x{altezza}#{sezione}", larghezza, altezza, b, tema)
                quota = affianca(a, b, f"tablet-{tavola}-{sezione}-{tema}.png")
                print(f"{tavola:<22} {sezione:<11} {tema:<7} pixel diversi: {quota:.1%}")
    a = os.path.join(CARTELLA, "_mockup.png")
    b = os.path.join(CARTELLA, "_app.png")
    foto(f"{MOCKUP}/TabletAccesso.dc.html", 1280, 800, a, "chiaro")
    foto(f"{APP}/?tema=chiaro&misura=1280x800", 1280, 800, b, "chiaro")
    print(f"{'TabletAccesso':<22} {'sblocco':<11} chiaro  pixel diversi: {affianca(a, b, 'tablet-TabletAccesso-sblocco-chiaro.png'):.1%}")


if __name__ == "__main__":
    main()
