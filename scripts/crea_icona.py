"""Icona e schermata d'avvio di Portafoglio per Android (fase A9), al posto di quelle di Capacitor.

Il disegno è quello del logo nel mockup (Tablet.dc.html, barra laterale): il portafoglio a tratto bianco su una
tessera scura (#0f172a, colore --chipOn). Crea:
- drawable/ic_portafoglio.xml: vettore per l'icona adattiva (Android 8+, anche nella versione a tema) e per l'avvio;
- mipmap-*/ic_launcher*.png: le stesse icone in PNG per i telefoni più vecchi.

Uso (dalla cartella app):
  & "python" scripts\\crea_icona.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

RES = Path(__file__).resolve().parents[1] / "android" / "app" / "src" / "main" / "res"
SCURO = (15, 23, 42, 255)
BIANCO = (255, 255, 255, 255)

# il simbolo del mockup (viewBox 24x24): rettangolo 2,6 20x14 r2; righe y=10 e 16..18 a y=15; manico in alto
VETTORE = """<?xml version="1.0" encoding="utf-8"?>
<!-- Il portafoglio del mockup (logo della barra laterale), a tratto bianco: icona adattiva e schermata d'avvio. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
    <group android:translateX="30" android:translateY="30" android:scaleX="2" android:scaleY="2">
        <path android:strokeColor="#FFFFFF" android:strokeWidth="2" android:strokeLineCap="round" android:strokeLineJoin="round"
            android:fillColor="#00000000" android:pathData="M4,6 L20,6 A2,2 0 0 1 22,8 L22,18 A2,2 0 0 1 20,20 L4,20 A2,2 0 0 1 2,18 L2,8 A2,2 0 0 1 4,6 Z" />
        <path android:strokeColor="#FFFFFF" android:strokeWidth="2" android:strokeLineCap="round" android:pathData="M2,10 L22,10" />
        <path android:strokeColor="#FFFFFF" android:strokeWidth="2" android:strokeLineCap="round" android:pathData="M16,15 L18,15" />
        <path android:strokeColor="#FFFFFF" android:strokeWidth="2" android:strokeLineCap="round" android:strokeLineJoin="round"
            android:fillColor="#00000000" android:pathData="M6,6 L6,5 A2,2 0 0 1 8,3 L16,3 A2,2 0 0 1 18,5 L18,6" />
    </group>
</vector>
"""

ADATTIVA = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_portafoglio"/>
    <monochrome android:drawable="@drawable/ic_portafoglio"/>
</adaptive-icon>
"""

DENSITA = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def disegna(lato: int, tessera: bool, rotonda: bool = False) -> Image.Image:
    """Il simbolo su un quadrato di `lato` px: con la tessera scura (icona classica) o trasparente (primo piano)."""
    grande = lato * 4
    img = Image.new("RGBA", (grande, grande), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if tessera:
        if rotonda:
            d.ellipse((0, 0, grande - 1, grande - 1), fill=SCURO)
        else:
            d.rounded_rectangle((0, 0, grande - 1, grande - 1), radius=grande * 0.22, fill=SCURO)
    # simbolo: 24 unità dentro il 44% del lato (come nel vettore: 48 su 108 = 44%)
    u = grande * 0.44 / 24
    o = (grande - 24 * u) / 2
    tratto = max(1, round(2 * u))
    def p(x: float, y: float) -> tuple[float, float]:
        return (o + x * u, o + y * u)
    d.rounded_rectangle((*p(2, 6), *p(22, 20)), radius=2 * u, outline=BIANCO, width=tratto)
    d.line((*p(2, 10), *p(22, 10)), fill=BIANCO, width=tratto)
    d.line((*p(16, 15), *p(18, 15)), fill=BIANCO, width=tratto)
    d.rounded_rectangle((*p(6, 3), *p(18, 9)), radius=2 * u, outline=BIANCO, width=tratto)
    d.rectangle((*p(6, 6), *p(18, 9)), fill=SCURO if tessera else (0, 0, 0, 0))
    d.line((*p(2, 6), *p(22, 6)), fill=BIANCO, width=tratto)
    return img.resize((lato, lato), Image.LANCZOS)


def main() -> None:
    (RES / "drawable" / "ic_portafoglio.xml").write_text(VETTORE, encoding="utf-8")
    for nome in ("ic_launcher.xml", "ic_launcher_round.xml"):
        (RES / "mipmap-anydpi-v26" / nome).write_text(ADATTIVA, encoding="utf-8")
    (RES / "values" / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F172A</color>\n</resources>\n', encoding="utf-8")
    for densita, f in DENSITA.items():
        cartella = RES / f"mipmap-{densita}"
        disegna(round(48 * f), True).save(cartella / "ic_launcher.png")
        disegna(round(48 * f), True, rotonda=True).save(cartella / "ic_launcher_round.png")
        disegna(round(108 * f), False).save(cartella / "ic_launcher_foreground.png")
    print("icone scritte in", RES)


if __name__ == "__main__":
    main()
