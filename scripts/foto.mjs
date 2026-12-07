// Foto di una pagina a una misura esatta (Chrome senza finestra, protocollo DevTools).
// Chrome senza finestra non scende sotto i 500 px: qui la misura si impone con Emulation.setDeviceMetricsOverride.
// Uso: node scripts/foto.mjs <indirizzo> <larghezza> <altezza> <file.png> [scuro]
// Variabili: ATTESA (ms prima della foto), PRIMA (codice da eseguire prima), VALUTA (codice di cui stampare il valore)
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [indirizzo, larghezza, altezza, uscita, tema] = process.argv.slice(2);
const profilo = mkdtempSync(join(tmpdir(), "foto-"));
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless=new", "--remote-debugging-port=0", "--no-first-run", "--hide-scrollbars", "--allow-file-access-from-files", `--user-data-dir=${profilo}`, "about:blank"],
  { stdio: "ignore" });
const attendi = (ms) => new Promise((r) => setTimeout(r, ms));
let porta;
for (let i = 0; i < 100 && !porta; i++) {
  const f = join(profilo, "DevToolsActivePort");
  if (existsSync(f)) porta = readFileSync(f, "utf8").split("\n")[0];
  else await attendi(100);
}
const pagine = await (await fetch(`http://127.0.0.1:${porta}/json`)).json();
const ws = new WebSocket(pagine.find((p) => p.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const chiama = (method, params = {}) => new Promise((risolvi) => {
  const mio = ++id;
  const ascolta = (e) => { const m = JSON.parse(e.data); if (m.id === mio) { ws.removeEventListener("message", ascolta); risolvi(m.result); } };
  ws.addEventListener("message", ascolta);
  ws.send(JSON.stringify({ id: mio, method, params }));
});
await chiama("Page.enable");
await chiama("Emulation.setDeviceMetricsOverride", { width: +larghezza, height: +altezza, deviceScaleFactor: 1, mobile: false });
// tema chiaro o scuro, uguale per mockup e app, scelto nella memoria della pagina prima di caricarla
{
  const t = tema === "scuro" ? "scuro" : "chiaro";
  await chiama("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem('portafoglio-mobile-tema','${t}');localStorage.setItem('portafoglio-preferenze',JSON.stringify({tema:'${t}'}))}catch(e){}` });
}
await chiama("Page.navigate", { url: indirizzo });
await attendi(Number(process.env.ATTESA ?? 3500));
// PRIMA: codice da eseguire nella pagina prima della foto (per esempio un clic su una sezione del mockup)
if (process.env.PRIMA) {
  await chiama("Runtime.evaluate", { expression: process.env.PRIMA });
  await attendi(1200);
}
if (process.env.VALUTA) console.log((await chiama("Runtime.evaluate", { expression: process.env.VALUTA, returnByValue: true })).result.value);
const foto = await chiama("Page.captureScreenshot", { format: "png" });
writeFileSync(uscita, Buffer.from(foto.data, "base64"));
ws.close();
chrome.kill();
console.log(`foto: ${uscita}`);
