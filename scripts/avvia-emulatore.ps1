# Avvia un dispositivo virtuale, installa l'app di prova e la apre. Con -Foto salva uno screenshot.
# Esempio: .\scripts\avvia-emulatore.ps1 -Dispositivo Telefono_S24 -Foto ..\immagini\a2-telefono.png
param(
    [ValidateSet("Telefono_S24", "Tablet_Pad7", "Pieghevole", "Ridimensionabile")][string]$Dispositivo = "Telefono_S24",
    [string]$Foto = ""
)
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "ambiente.ps1")
$apk = Join-Path $PSScriptRoot "..\android\app\build\outputs\apk\debug\app-debug.apk"
if (-not (Test-Path $apk)) { throw "Manca l'APK di prova: prima lancia controlla.ps1" }

Start-Process -FilePath "emulator.exe" -ArgumentList "-avd", $Dispositivo, "-no-boot-anim" -WindowStyle Normal
& adb.exe wait-for-device
$attesa = 0
# mentre si avvia, adb a volte risponde «error: closed»: si riprova invece di fermarsi
function Avviato { try { return "$(& adb.exe shell getprop sys.boot_completed 2>$null)".Trim() -eq "1" } catch { return $false } }
while (-not (Avviato)) {
    Start-Sleep -Seconds 3; $attesa += 3
    if ($attesa -gt 300) { throw "L'emulatore non si e' avviato in 5 minuti" }
}
& adb.exe install -r $apk | Out-Null
& adb.exe shell am start -n it.leonardo.portafoglio/.MainActivity | Out-Null
if ($Foto) {
    Start-Sleep -Seconds 5
    $temp = Join-Path $env:TEMP "portafoglio-foto.png"
    & adb.exe shell screencap -p /sdcard/portafoglio-foto.png
    & adb.exe pull /sdcard/portafoglio-foto.png $temp | Out-Null
    Copy-Item $temp $Foto -Force
    Write-Host "Foto salvata in $Foto"
}
Write-Host "Portafoglio aperto su $Dispositivo"
