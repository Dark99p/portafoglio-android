# Apre la versione di prova dell'app Android sul PC, in una finestra sua (fase A6).
# Costruisce il banco di prova, lo serve solo su questo PC (127.0.0.1:4318), apre Chrome in modalità app e, quando
# chiudi la finestra, spegne il server. Usa solo dati di prova. Si lancia con «Prova Portafoglio Android.cmd».
$ErrorActionPreference = "Stop"
$app = Split-Path -Parent $PSScriptRoot
$porta = 4318
Set-Location -LiteralPath $app

function Spegni-Server {
    Get-NetTCPConnection -LocalPort $porta -State Listen -ErrorAction SilentlyContinue |
        ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
}

Write-Host "Preparo la prova di Portafoglio..."
Spegni-Server  # un server rimasto acceso da una prova precedente
& npx.cmd vite build --config vite.prova.config.ts --logLevel error
if ($LASTEXITCODE -ne 0) { throw "La costruzione della prova non è riuscita" }

Start-Process -FilePath "npx.cmd" -ArgumentList "vite", "preview", "--config", "vite.prova.config.ts" -WindowStyle Hidden
$pronto = $false
for ($i = 0; $i -lt 40 -and -not $pronto; $i++) {
    Start-Sleep -Milliseconds 250
    $pronto = [bool](Get-NetTCPConnection -LocalPort $porta -State Listen -ErrorAction SilentlyContinue)
}
if (-not $pronto) { Spegni-Server; throw "Il server della prova non è partito" }

$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$profilo = Join-Path $env:LOCALAPPDATA "PortafoglioProvaAndroid"
Write-Host "Apro la finestra. Quando la chiudi, la prova si spegne da sola."
try {
    Start-Process -FilePath $chrome -Wait -ArgumentList "--app=http://127.0.0.1:$porta/prova.html", "--user-data-dir=$profilo", "--start-maximized", "--no-first-run"
} finally {
    Spegni-Server
}
