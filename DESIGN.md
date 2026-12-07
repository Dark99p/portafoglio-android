# DESIGN.md: app Android di Portafoglio

> **Unica fonte dei valori di grafica dell'app Android.** Tutti i valori sono copiati dal mockup approvato da Leonardo il 28/10/2026 (versione 64, `..\prospetto\mockup\project\`). Non si inventano, non si arrotondano e non si cambiano. Se una schermata dell'app è diversa dal mockup, si corregge l'app.
> I colori stanno in `src\stile\token.css`: il test `scripts\token.test.ts` li confronta con ogni tavola del mockup. Le animazioni stanno in `src\stile\movimento.css`.

## Colori (ruoli)

| Ruolo | Chiaro | Scuro | Uso |
|---|---|---|---|
| `--bg` | #f3f4f6 | #0d1117 | Sfondo della schermata |
| `--card` | #ffffff | #161b22 | Riquadri, fogli, barre |
| `--ink` | #0f172a | #f1f5f9 | Testo principale, cifre |
| `--ink2` | #475569 | #c3cad6 | Testo secondario, etichette |
| `--ink3` | #5b6474 | #9aa4b2 | Note, date, assi dei grafici |
| `--line` | #e5e7eb | #2a313c | Bordi dei riquadri, divisori normali |
| `--lineC` | #7f8898 | #6b7590 | Bordi dei campi e dei pulsanti (3:1), divisori tra i conti del saldo |
| `--pos` | #1c5cab | #6da7ec | Entrate, link, spunte |
| `--neg` | #c2410c | #f59e6b | Uscite, pallino «da controllare» |
| `--chip` | #eef1f6 | #222932 | Fondo delle pillole, bolla della barra, segmenti |
| `--chipOn` / `--chipOnInk` | #0f172a / #ffffff | #f1f5f9 / #0d1117 | Pillola o pulsante scelto e il suo testo |
| `--velo` | rgba(15,23,42,.45) | rgba(0,0,0,.6) | Velo dietro i fogli |
| `--ok` | #15803d | #4ade80 | Pallino «sincronizzato» |
| `--avvisoInk` | #9a3412 | #fdba74 | Testo degli avvisi «da controllare» |
| `--prev` | #7f8898 | #6b7590 | Mese di confronto nei grafici |
| `--separaGrafico` | #d9dee5 | #8a94a3 | Linee tra un conto e l'altro nel grafico mese per mese |

**Colori di categorie e conti:** sono quelli del mockup, legati al nome e mai alla posizione. Le categorie e le palette di scelta sono in `Categorie.dc.html` e `Tablet.dc.html` (12 colori proposti); i conti sono Revolut #7c3aed, Buddy Bank #0d9488, Risparmio #2563eb, Viaggi #db2777 e PostePay #ca8a04 (dati di prova).

## Testo

- **Carattere:** Inter (variabile, da `@fontsource-variable/inter`, dentro l'app: niente caricamento da Internet), con numeri tabellari.
- **Grandezze usate nel mockup:** 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32 e 40 px.
  - 40 px per il saldo;
  - 28 px per il titolo della schermata;
  - 32 px per le cifre del mese sul tablet;
  - 20 px per i titoli dei fogli e per le voci del mese con una colonna;
  - 16 px per i titoli dei riquadri;
  - 14 px per il testo normale;
  - 12-13 px per note e etichette.
- **Pesi:** 400, 500, 600 e 700.

## Misure

| Elemento | Valori |
|---|---|
| Spazi (`gap`) | 2, 4, 6, 8, 12, 16, 20, 24 px |
| Margini interni (`padding`) | 4, 8, 12, 16, 20, 24 px |
| Raggi degli angoli | 2-3 px per pallini e quadratini; 8-10 px per pulsanti e campi; 12 px per gruppi e menu; 16 px per i riquadri; 20 px per le pillole; 28 px per i fogli dal basso |
| Bersagli da toccare | almeno 44×44 px |
| Barra in basso del telefono | 5 caselle uguali, margine interno `8px 4px 16px`, bolla da 56×32 px |
| Barra laterale del tablet | 88 px, bolla verticale da 56×32 px |

## Movimento

| Animazione | Dettagli | Uso |
|---|---|---|
| `sale` | da 40 px sotto, 0,28 s, `cubic-bezier(.2,.8,.2,1)` | Foglio dal basso sul telefono |
| `saleTablet` | da 48 px sotto, 0,3 s | Foglio dal basso sul tablet |
| `appare` | 0,2 s | Velo dietro i fogli |
| `tendina` | 0,16 s, da -4 px e scala 0,98 | Menu a tendina |
| Bolla della barra | scivola in 0,45 s con `cubic-bezier(.34,1.56,.64,1)` e si allunga (`allunga`) | Cambio di schermata |

Con «riduci animazioni» attivo nelle impostazioni del dispositivo, le animazioni si spengono ma lo stato resta visibile.

**Ombre:** quelle del mockup, per esempio i fogli `0 -8px 32px rgba(15,23,42,.18)` e le tendine `0 12px 32px rgba(15,23,42,.18)`.

## Disposizione

| Situazione | Disposizione |
|---|---|
| Telefono (meno di 600 dp) | Barra in basso, una colonna |
| Telefono in orizzontale (altezza meno di 480 dp) | Barra di lato |
| Tablet o pieghevole **in verticale** | Barra laterale, **sempre una colonna** (decisione di Leonardo del 28/10) |
| Tablet o pieghevole in orizzontale da 840 dp | Barra laterale, due colonne |
| Pieghevole chiuso | Come il telefono |

Le misure sono in dp. Nella WebView un px CSS corrisponde a un dp.
