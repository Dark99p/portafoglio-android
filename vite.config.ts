/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { configDefaults } from "vitest/config";
import react from "@vitejs/plugin-react";

const SENZA_DATI_DI_PROVA = [
  "scripts/casi-pc.test.ts", "scripts/token.test.ts", "src/adattatori/cifratura-web.test.ts",
  "src/adattatori/dati-prova.test.ts", "src/casi-uso/modifiche.test.ts", "src/dominio/regole.test.ts",
  "src/dominio/riepilogo.test.ts", "src/dominio/saldi.test.ts", "src/prova/Banco.test.tsx",
  "src/schermate/Portafoglio.test.tsx", "src/schermate/tablet/Tablet.test.tsx", "src/schermate/telefono/Altro.test.tsx",
  "src/schermate/telefono/Categorie.test.tsx", "src/schermate/telefono/Mesi.test.tsx",
  "src/schermate/telefono/Movimenti.test.tsx", "src/schermate/telefono/Panoramica.test.tsx",
];

// L'app Android non parla con nessun server: niente proxy, solo file locali.
export default defineConfig({
  // percorsi relativi: la stessa build si apre da Capacitor, dal file system (foto di confronto) e nella prova sul PC
  base: "./",
  plugins: [react()],
  server: { host: "127.0.0.1" },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    // Versione pubblica senza dati di prova (né mockup): questi test ne hanno bisogno e vengono saltati.
    // casi-pc.json e busta-pc.json si rigenerano con scripts/casi_dal_pc.py e scripts/busta_dal_pc.py.
    exclude: [...configDefaults.exclude, ...SENZA_DATI_DI_PROVA],
  },
});
