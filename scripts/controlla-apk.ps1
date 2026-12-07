# Controlla l'APK costruito, non i file sorgenti: una libreria potrebbe rimettere il permesso Internet
# al momento della fusione dei manifest. Esce con errore se trova un problema.
param([Parameter(Mandatory = $true)][string]$Apk)
$ErrorActionPreference = "Stop"
$sdk = Join-Path $PSScriptRoot "..\..\strumenti\android-sdk"
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.13.21-hotspot"
$analizza = Join-Path $sdk "cmdline-tools\latest\bin\apkanalyzer.bat"
$problemi = @()

$permessi = & $analizza manifest permissions $Apk
if ($permessi -match "android.permission.INTERNET") { $problemi += "l'APK chiede il permesso INTERNET" }
# solo i permessi di questo elenco: l'impronta (fase A7), la fotocamera per il QR (fase A9, ok di Leonardo) e quello interno di Android
$ammessi = @("android.permission.USE_BIOMETRIC", "android.permission.USE_FINGERPRINT", "android.permission.CAMERA", "it.leonardo.portafoglio.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION")
foreach ($permesso in $permessi) {
    if ($permesso.Trim() -and $ammessi -notcontains $permesso.Trim()) { $problemi += "permesso non previsto: $permesso" }
}

$manifest = (& $analizza manifest print $Apk) -join "`n"
if ($manifest -notmatch 'android:allowBackup="false"') { $problemi += "allowBackup non e' false" }
if ($manifest -notmatch 'android:dataExtractionRules=') { $problemi += "mancano le regole di estrazione dei dati" }
# nell'APK configChanges e' un numero: ogni voce e' un bit (costanti di android.content.pm.ActivityInfo)
$bit = [ordered]@{ orientation = 0x80; screenSize = 0x400; smallestScreenSize = 0x800; screenLayout = 0x100; keyboardHidden = 0x20; density = 0x1000; uiMode = 0x200 }
$valore = 0
if ($manifest -match 'android:configChanges="0x([0-9a-fA-F]+)"') { $valore = [Convert]::ToInt32($Matches[1], 16) }
foreach ($voce in $bit.Keys) {
    if (($valore -band $bit[$voce]) -eq 0) { $problemi += "configChanges senza $voce" }
}

if ($problemi.Count -gt 0) {
    $problemi | ForEach-Object { Write-Host "ERRORE: $_" }
    exit 1
}
Write-Host "APK controllato: solo i permessi dell'impronta e della fotocamera, niente Internet, niente backup, nessun riavvio quando si piega o si gira lo schermo."
