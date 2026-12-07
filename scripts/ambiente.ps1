# Percorsi degli strumenti di Android: tutto dentro portafoglio-android (richiesta di Leonardo).
$radice = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.13.21-hotspot"
$env:ANDROID_HOME = Join-Path $radice "strumenti\android-sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:ANDROID_AVD_HOME = Join-Path $radice "strumenti\avd"
New-Item -ItemType Directory -Force $env:ANDROID_AVD_HOME | Out-Null
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\emulator;$env:ANDROID_HOME\cmdline-tools\latest\bin;$env:Path"
