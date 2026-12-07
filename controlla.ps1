# Controllo completo dell'app Android: si ferma al primo problema.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
. (Join-Path $PSScriptRoot "scripts\ambiente.ps1")
function Passo($nome, [scriptblock]$comando) {
    Write-Host "== $nome"
    & $comando
    if ($LASTEXITCODE -ne 0) { Write-Host "ERRORE in: $nome"; exit 1 }
}
Passo "oxlint" { npm run lint --silent }
Passo "tipi (tsc)" { npx tsc -b }
Passo "test (vitest)" { npx vitest --run }
Passo "build web" { npm run build --silent }
Passo "copia nell'app Android" { npx cap sync android }
Passo "APK di prova (gradle)" { Push-Location android; .\gradlew.bat assembleDebug -q; $c = $LASTEXITCODE; Pop-Location; $global:LASTEXITCODE = $c }
Passo "controllo dell'APK" { & (Join-Path $PSScriptRoot "scripts\controlla-apk.ps1") -Apk "android\app\build\outputs\apk\debug\app-debug.apk" }
Passo "librerie con vulnerabilita' note (npm audit)" { npm audit --omit=dev --audit-level=low }
Write-Host "Tutti i controlli sono passati."
