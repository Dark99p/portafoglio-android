# Crea i quattro dispositivi virtuali per provare l'app (si rilancia senza danni: ricrea quelli che mancano).
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "ambiente.ps1")
$immagine = "system-images;android-36;google_apis;x86_64"
# nome, profilo di partenza, larghezza, altezza, densita' (dpi) per avere le misure in dp dei dispositivi veri
$dispositivi = @(
    @("Telefono_S24", "pixel_9_pro_xl", 1440, 3120, 600),   # come il Galaxy S24 Ultra: 1440x3120, 384x832 dp
    @("Tablet_Pad7", "pixel_tablet", 3200, 2136, 400),      # come lo Xiaomi Pad 7: 3200x2136 (3:2), 1280x854 dp
    @("Pieghevole", "pixel_9_pro_fold", 0, 0, 0),           # schermo esterno e interno, si piega e si apre
    @("Ridimensionabile", "resizable", 0, 0, 0)             # telefono, pieghevole, tablet dallo stesso emulatore
)
$esistenti = & avdmanager.bat list avd -c
foreach ($d in $dispositivi) {
    $nome, $profilo, $l, $a, $dpi = $d
    if ($esistenti -contains $nome) { Write-Host "$nome c'e' gia'"; continue }
    "no" | & avdmanager.bat create avd -n $nome -k $immagine -d $profilo | Out-Null
    if ($l -gt 0) {
        $config = Join-Path $env:ANDROID_AVD_HOME "$nome.avd\config.ini"
        $testo = (Get-Content $config) | Where-Object { $_ -notmatch '^hw\.lcd\.(width|height|density)=' }
        $testo += "hw.lcd.width=$l", "hw.lcd.height=$a", "hw.lcd.density=$dpi"
        Set-Content -Path $config -Value $testo -Encoding ascii
    }
    Write-Host "$nome creato"
}
