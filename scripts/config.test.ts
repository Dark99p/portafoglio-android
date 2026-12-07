import { describe, expect, it } from "vitest";
import config from "../capacitor.config.ts";

describe("configurazione di Capacitor", () => {
  it("nessun indirizzo remoto: le schermate vengono dai file dell'app", () => {
    expect(config.server?.url).toBeUndefined();
    expect(config.server?.cleartext).not.toBe(true);
    expect(config.android?.allowMixedContent).toBe(false);
  });

  it("nome e identificativo dell'app", () => {
    expect(config.appId).toBe("it.leonardo.portafoglio");
    expect(config.appName).toBe("Portafoglio");
    expect(config.webDir).toBe("dist");
  });
});
