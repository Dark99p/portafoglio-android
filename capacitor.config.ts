import type { CapacitorConfig } from "@capacitor/cli";

// L'app non parla con nessun server: niente server.url, le schermate arrivano dai file dell'app (cartella dist).
const config: CapacitorConfig = {
  appId: "it.leonardo.portafoglio",
  appName: "Portafoglio",
  webDir: "dist",
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
