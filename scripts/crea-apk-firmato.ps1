# Crea l'APK vero di Portafoglio, firmato, da installare sul telefono (fase A9).
# La prima volta crea la chiave di firma in Documents\chiavi-android (fuori dal progetto), con una password casuale
# salvata accanto in firma.properties: non viene mai scritta a schermo. Tieni una copia di quella cartella (per
# esempio nel backup su D:): senza la stessa chiave, gli aggiornamenti dell'app non si installano sopra quella vecchia.
# Uso (dalla cartella app): .\scripts\crea-apk-firmato.ps1   → l'APK finisce in portafoglio-android\Portafoglio.apk
# i programmi esterni (keytool, npm) scrivono anche i messaggi normali sugli errori: si controlla $LASTEXITCODE
$ErrorActionPreference = "Continue"
. (Join-Path $PSScriptRoot "ambiente.ps1")
$app = Split-Path -Parent $PSScriptRoot
$chiavi = Join-Path ([Environment]::GetFolderPath("MyDocuments")) "chiavi-android"
$chiave = Join-Path $chiavi "portafoglio.jks"
$proprieta = Join-Path $chiavi "firma.properties"

if (-not (Test-Path $proprieta)) {
    if (Test-Path $chiave) { throw "C'è portafoglio.jks ma manca firma.properties: non la sovrascrivo." }
    New-Item -ItemType Directory -Force $chiavi | Out-Null
    $byte = New-Object byte[] 24
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($byte)
    $password = [Convert]::ToBase64String($byte).Replace("+", "A").Replace("/", "B").Replace("=", "")
    # la password passa a keytool da una variabile d'ambiente, non dalla riga di comando (visibile agli altri programmi)
    $env:PORTAFOGLIO_PASSWORD_FIRMA = $password
    try {
        & keytool -genkeypair -keystore $chiave -storetype PKCS12 -alias portafoglio -keyalg RSA -keysize 4096 -validity 10000 `
            -dname "CN=Portafoglio, O=Leonardo" -storepass:env PORTAFOGLIO_PASSWORD_FIRMA -keypass:env PORTAFOGLIO_PASSWORD_FIRMA 2>&1 | Out-Null
    } finally {
        Remove-Item Env:PORTAFOGLIO_PASSWORD_FIRMA
    }
    if ($LASTEXITCODE -ne 0) { throw "keytool non è riuscito a creare la chiave" }
    $percorso = $chiave.Replace("\", "/")
    Set-Content -LiteralPath $proprieta -Encoding ascii -Value @("chiave=$percorso", "alias=portafoglio", "password=$password")
    Remove-Variable password
    Write-Host "Chiave di firma creata in $chiavi (fanne una copia di sicurezza)."
}

Set-Location -LiteralPath $app
& npm.cmd run build --silent
if ($LASTEXITCODE -ne 0) { throw "La costruzione dell'interfaccia non è riuscita" }
& npx.cmd cap sync android | Out-Null
if ($LASTEXITCODE -ne 0) { throw "cap sync non è riuscito" }

$env:PORTAFOGLIO_FIRMA = $proprieta
$android = Join-Path $app "android"
try {
    $gradle = Start-Process -FilePath (Join-Path $android "gradlew.bat") -ArgumentList "assembleRelease", "-q" -WorkingDirectory $android -NoNewWindow -Wait -PassThru
} finally {
    Remove-Item Env:PORTAFOGLIO_FIRMA
}
if ($gradle.ExitCode -ne 0) { throw "La build release non è riuscita" }

$apk = Join-Path $android "app\build\outputs\apk\release\app-release.apk"
if (-not (Test-Path $apk)) { throw "Manca l'APK firmato: controlla firma.properties" }
$apksigner = Get-ChildItem (Join-Path $env:ANDROID_HOME "build-tools") -Directory | Sort-Object Name | Select-Object -Last 1
& (Join-Path $apksigner.FullName "apksigner.bat") verify $apk
if ($LASTEXITCODE -ne 0) { throw "La firma dell'APK non è valida" }
& (Join-Path $PSScriptRoot "controlla-apk.ps1") -Apk $apk
if ($LASTEXITCODE -ne 0) { throw "Il controllo dell'APK ha trovato problemi" }

$finale = Join-Path (Split-Path -Parent $app) "Portafoglio.apk"
Copy-Item -LiteralPath $apk -Destination $finale -Force
Write-Host "APK firmato pronto: $finale"
