"""Mette accanto la foto del mockup e quella dell'app: immagini/confronto/<nome>.png (mockup a sinistra)."""
import sys
from PIL import Image

cartella = "C:/portafoglio-android/immagini/confronto/"
nome = sys.argv[1]
a = Image.open(f"{cartella}mockup-{nome}.png")
b = Image.open(f"{cartella}app-{nome}.png")
c = Image.new("RGB", (a.width + b.width + 20, max(a.height, b.height)), "white")
c.paste(a, (0, 0))
c.paste(b, (a.width + 20, 0))
c.save(f"{cartella}{nome}.png")
