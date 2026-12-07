// Altro del telefono, copiata da Altro.dc.html del mockup approvato: sincronizzazione con il PC, sicurezza
// («Blocca dopo» nel foglio), conti (con la loro pagina), report e file, tema. «Cambia password» usa la pagina del
// mockup del tablet. Esportazioni e report veri arrivano nella fase A10: nella prova lo si dice chiaramente.
import { useState } from "react";
import { chiediAggiornamento, chiediLetturaEmail, modificaConto } from "../../casi-uso/modifiche";
import { mesiAllIndietro } from "../../dominio/calendario";
import { controllaPasswordNuova } from "../../porte/cassaforte";
import type { BloccaDopo } from "../../porte/preferenze";
import { Foglio, Maniglia } from "../comuni/Foglio";
import { Interruttore } from "../comuni/Interruttore";
import { SceltaColore } from "../comuni/SceltaColore";
import { giornoCorto, giornoLungo, MESI } from "../formato";
import { IconaGiu, IconaIndietro, IconaSpunta } from "../icone";
import { CartellaSyncthing } from "../comuni/CartellaSyncthing";
import { useSicurezza } from "../comuni/useSicurezza";
import { useRicordato } from "../Ricordi";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";

type Pagina = null | `conto:${string}` | "password" | "report" | "esporta" | "backup" | "email";
const TITOLI: Record<string, string> = { password: "Cambia password", report: "Report del lunedì", esporta: "Esporta i mesi", backup: "Copia di sicurezza", email: "Email degli ordini" };
const PALETTE_CONTI: [string, string][] = [
  ["#7c3aed", "Viola"], ["#0d9488", "Verde acqua"], ["#2563eb", "Blu"], ["#db2777", "Rosa"], ["#ea580c", "Arancione"], ["#ca8a04", "Ocra"],
  ["#16a34a", "Verde"], ["#0891b2", "Azzurro"], ["#be185d", "Lampone"], ["#65a30d", "Verde oliva"], ["#b45309", "Ambra scuro"], ["#475569", "Grigio ardesia"],
];
const BLOCCA: BloccaDopo[] = ["Subito", "1 minuto", "5 minuti", "15 minuti"];

const CARTA = "background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 12px";
const CARTA_ELENCO = "background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 8px 20px; display: flex; flex-direction: column";
const H2_ELENCO = "margin: 12px 0 4px; font-size: 16px; font-weight: 600";
const SEGMENTO = "min-height: 40px; border-radius: 8px; border: 0; font-size: 14px; font-weight: 600; cursor: pointer; ";
const SEG_SI = "background: var(--chipOn); color: var(--chipOnInk)";
const SEG_NO = "background: transparent; color: var(--ink2)";
const PILLOLA = "min-height: 40px; padding: 0 14px; border-radius: 20px; font-size: 14px; font-weight: 600; cursor: pointer; ";
const PIENA = "border: 1px solid var(--chipOn); background: var(--chipOn); color: var(--chipOnInk)";
const VUOTA = "border: 1px solid var(--lineC); background: var(--card); color: var(--ink2)";
const SECONDARIO = "min-height: 48px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 14px; font-weight: 600; cursor: pointer";
const PRIMARIO = "min-height: 48px; border-radius: 10px; border: 0; background: var(--chipOn); color: var(--chipOnInk); font-size: 14px; font-weight: 600; cursor: pointer";
const ETICHETTA = "display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--ink2)";
const CAMPO = "min-height: 48px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 16px";

export function Altro() {
  const { dati, istantanea, coda, esegui, preferenze, cambiaPreferenze, cassaforte } = useStatoApp();
  const sicurezza = useSicurezza();
  const [pagina, setPagina] = useRicordato<Pagina>("altro.pagina", null);
  const [menuBlocca, setMenuBlocca] = useState(false);
  // pagina del conto
  const [nomeConto, setNomeConto] = useRicordato("altro.nomeConto", "");
  const [coloreConto, setColoreConto] = useRicordato("altro.coloreConto", "");
  const [risparmio, setRisparmio] = useRicordato("altro.risparmio", false);
  // password
  const [attuale, setAttuale] = useState("");
  const [nuova, setNuova] = useState("");
  const [ripetuta, setRipetuta] = useState("");
  const [esitoPassword, setEsitoPassword] = useState<{ ok: boolean; testo: string } | null>(null);
  // report ed esportazioni
  const [aperti, setAperti] = useState<string[]>([]);
  const [mesiEsporta, setMesiEsporta] = useState<string[]>([istantanea.oggi.slice(0, 7)]);
  const [formato, setFormato] = useState("PDF");
  const [esportato, setEsportato] = useState(false);

  const oggi = istantanea.oggi;
  const quando = (dataOra: string | null) => (!dataOra ? "mai" : dataOra.slice(0, 10) === oggi ? `oggi alle ${dataOra.slice(11, 16)}` : `${giornoCorto(dataOra)} alle ${dataOra.slice(11, 16)}`);
  const chiesto = coda.some((m) => m.tipo === "aggiornamento");
  const emailChiesta = coda.some((m) => m.tipo === "leggiEmail");
  const modificheVere = coda.filter((m) => m.tipo !== "aggiornamento" && m.tipo !== "leggiEmail").length;
  const idConto = pagina?.startsWith("conto:") ? pagina.slice(6) : null;
  const conto = idConto ? dati.conti.find((c) => c.id === idConto) : undefined;
  const titolo = !pagina ? "Altro" : conto ? conto.nome : TITOLI[pagina];

  const apriConto = (id: string) => {
    const c = dati.conti.find((x) => x.id === id);
    if (!c) return;
    setNomeConto(c.nome);
    setColoreConto(c.colore);
    setRisparmio(c.risparmio);
    setPagina(`conto:${id}`);
  };
  const salvaConto = () => {
    if (idConto) esegui((d, ctx) => modificaConto(d, idConto, { nome: nomeConto, colore: coloreConto, risparmio }, ctx));
    setPagina(null);
  };
  const apriPassword = () => {
    setAttuale("");
    setNuova("");
    setRipetuta("");
    setEsitoPassword(null);
    setPagina("password");
  };
  const cambiaPassword = async () => {
    const problema = controllaPasswordNuova(nuova, ripetuta);
    if (problema) return setEsitoPassword({ ok: false, testo: problema });
    const esito = await cassaforte.cambiaPassword(attuale, nuova);
    setEsitoPassword(esito.ok ? { ok: true, testo: "Password cambiata." } : { ok: false, testo: esito.errore });
  };
  const mesiPerEsportare = mesiAllIndietro(oggi, oggi.slice(0, 4) + "-01").slice(0, 6);

  return (
    <>
      <header style={stile("display: flex; align-items: center; gap: 8px; padding: 16px 16px 8px; flex-shrink: 0")}>
        {pagina && (
          <button type="button" onClick={() => setPagina(null)} aria-label="Torna ad Altro" style={stile("width: 44px; height: 44px; margin-left: -8px; border: 0; border-radius: 10px; background: transparent; color: var(--ink); cursor: pointer; display: flex; align-items: center; justify-content: center")}>
            <IconaIndietro />
          </button>
        )}
        <h1 style={stile("margin: 0; font-size: 28px; line-height: 1.2; font-weight: 700; letter-spacing: -0.01em")}>{titolo}</h1>
      </header>

      <main style={stile("flex: 1; overflow-y: auto; padding: 8px 16px 24px; display: flex; flex-direction: column; gap: 16px")}>
        {!pagina && (
          <>
            <section aria-label="Sincronizzazione con il PC" style={stile(CARTA)}>
              <div style={stile("display: flex; align-items: center; gap: 8px")}>
                <span aria-hidden="true" style={stile("width: 10px; height: 10px; border-radius: 50%; background: var(--ok)")} />
                <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Sincronizzato con il PC</h2>
              </div>
              <dl style={stile("margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 8px 16px; font-size: 14px")}>
                <dt style={stile("color: var(--ink2)")}>Copia dal PC</dt>
                <dd style={stile("margin: 0; text-align: right")}>{quando(istantanea.copiaDelPc)}</dd>
                <dt style={stile("color: var(--ink2)")}>Banche aggiornate</dt>
                <dd style={stile("margin: 0; text-align: right")}>{istantanea.bancheAggiornate ? `${quando(istantanea.bancheAggiornate)}, dal PC` : "non ancora"}</dd>
                <dt style={stile("color: var(--ink2)")}>Modifiche fatte qui</dt>
                <dd style={stile("margin: 0; text-align: right")}>{chiesto ? `${modificheVere}, più una richiesta di aggiornamento` : `${modificheVere}, arrivano al PC`}</dd>
              </dl>
              <span style={stile("font-size: 12px; color: var(--ink3); line-height: 1.4")}>Passa con Syncthing, da dispositivo a dispositivo: nessun server. Il collegamento con le banche resta sul PC.</span>
              <CartellaSyncthing />
              <button type="button" onClick={() => !chiesto && esegui((d, ctx) => chiediAggiornamento(d, ctx))} style={stile(SECONDARIO)}>
                {chiesto ? "Richiesta inviata: il PC aggiorna appena è acceso" : "Chiedi al PC di aggiornare dalle banche"}
              </button>
            </section>

            <section aria-label="Sicurezza" style={stile(CARTA_ELENCO)}>
              <h2 style={stile(H2_ELENCO)}>Sicurezza</h2>
              {[
                { nome: "Sblocco con l’impronta", nota: preferenze.impronta ? "La password serve dopo un riavvio del telefono" : "Si sblocca solo con la password", acceso: preferenze.impronta, cambia: () => void sicurezza.cambiaImpronta() },
                { nome: "Nascondi nelle app recenti", nota: "Niente importi nell’anteprima e negli screenshot", acceso: preferenze.nascondiNelleRecenti, cambia: sicurezza.cambiaNascondi },
              ].map((s) => (
                <div key={s.nome} style={stile("display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 64px; padding: 8px 0; border-top: 1px solid var(--line)")}>
                  <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                    <span style={stile("font-size: 14px; font-weight: 500")}>{s.nome}</span>
                    <span style={stile("font-size: 12px; color: var(--ink3)")}>{s.nota}</span>
                  </span>
                  <Interruttore acceso={s.acceso} etichetta={s.nome} cambia={s.cambia} />
                </div>
              ))}
              {sicurezza.errore && <span role="alert" style={stile("padding: 0 0 12px; font-size: 13px; font-weight: 600; color: var(--neg)")}>{sicurezza.errore}</span>}
              <div style={stile("display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 64px; border-top: 1px solid var(--line)")}>
                <span style={stile("font-size: 14px; font-weight: 500")}>Blocca dopo</span>
                <button type="button" aria-haspopup="dialog" aria-label={`Blocca dopo: ${preferenze.bloccaDopo}`} onClick={() => setMenuBlocca(true)} style={stile("display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 12px 0 16px; border-radius: 20px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 14px; font-weight: 600; cursor: pointer")}>
                  <span>{preferenze.bloccaDopo}</span>
                  <IconaGiu />
                </button>
              </div>
              <button type="button" onClick={apriPassword} style={stile("display: flex; align-items: center; justify-content: space-between; min-height: 56px; padding: 0; border: 0; border-top: 1px solid var(--line); background: transparent; text-decoration: none; color: var(--ink); font-size: 14px; font-weight: 500; font-family: inherit; cursor: pointer")}>
                Cambia password<span aria-hidden="true" style={stile("color: var(--ink3)")}>›</span>
              </button>
            </section>

            <section aria-label="Conti" style={stile(CARTA_ELENCO)}>
              <h2 style={stile(H2_ELENCO)}>Conti</h2>
              {dati.conti.map((c) => (
                <button key={c.id} type="button" className="voce" onClick={() => apriConto(c.id)}>
                  <span style={stile("display: flex; align-items: center; gap: 12px")}>
                    <span aria-hidden="true" style={{ ...stile("width: 10px; height: 10px; border-radius: 3px"), background: c.colore }} />
                    <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                      <span style={stile("font-size: 14px; font-weight: 500")}>{c.nome}</span>
                      <span style={stile("font-size: 12px; color: var(--ink3)")}>{`${c.nota ?? ""}${c.risparmio ? " · risparmio" : ""}`}</span>
                    </span>
                  </span>
                  <span aria-hidden="true" style={stile("color: var(--ink3); font-size: 20px")}>›</span>
                </button>
              ))}
              <span style={stile("font-size: 12px; color: var(--ink3); padding: 8px 0 12px; border-top: 1px solid var(--line)")}>Collegare una nuova banca si fa dal PC (la chiave della banca resta lì).</span>
            </section>

            <section aria-label="Report e file" style={stile(CARTA_ELENCO)}>
              <h2 style={stile(H2_ELENCO)}>Report e file</h2>
              {[
                { nome: "Report del lunedì", nota: istantanea.report[0] ? `Ultimo: ${giornoLungo(istantanea.report[0].settimanaFinoAl).toLowerCase()}` : "Nessuno ancora", pagina: "report" as const },
                { nome: "Esporta i mesi", nota: "PDF, Excel, CSV, LibreOffice", pagina: "esporta" as const },
                { nome: "Copia di sicurezza", nota: "La fa il PC su D:, l’ultima ieri", pagina: "backup" as const },
                { nome: "Email degli ordini", nota: `${istantanea.email.length} ${istantanea.email.length === 1 ? "casella" : "caselle"} · articoli sotto i movimenti`, pagina: "email" as const },
              ].map((v) => (
                <button key={v.pagina} type="button" className="voce" onClick={() => setPagina(v.pagina)}>
                  <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                    <span style={stile("font-size: 14px; font-weight: 500")}>{v.nome}</span>
                    <span style={stile("font-size: 12px; color: var(--ink3)")}>{v.nota}</span>
                  </span>
                  <span aria-hidden="true" style={stile("color: var(--ink3); font-size: 20px")}>›</span>
                </button>
              ))}
            </section>

            <section aria-label="Tema" style={stile(CARTA)}>
              <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Tema</h2>
              <div role="group" aria-label="Tema" style={stile("display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 12px; border: 1px solid var(--lineC)")}>
                {([["chiaro", "Chiaro"], ["scuro", "Scuro"]] as const).map(([id, nome]) => (
                  <button key={id} type="button" aria-pressed={preferenze.tema === id} onClick={() => cambiaPreferenze({ tema: id })} style={stile(SEGMENTO + (preferenze.tema === id ? SEG_SI : SEG_NO))}>
                    {nome}
                  </button>
                ))}
              </div>
              <span style={stile("font-size: 12px; color: var(--ink3)")}>Vale per tutte le schermate.</span>
            </section>
          </>
        )}

        {conto && (
          <section style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 16px")}>
            <label style={stile(ETICHETTA)}>
              Nome da mostrare
              <input type="text" value={nomeConto} onChange={(e) => setNomeConto(e.currentTarget.value)} style={stile(CAMPO)} />
            </label>
            <div style={stile("display: flex; flex-direction: column; gap: 8px")}>
              <span style={stile("font-size: 13px; color: var(--ink2)")}>Colore nei grafici</span>
              <SceltaColore colore={coloreConto} scegli={setColoreConto} palette={PALETTE_CONTI} conAltri={false} />
            </div>
            <div style={stile("display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 56px; border-top: 1px solid var(--line); padding-top: 8px")}>
              <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                <span style={stile("font-size: 14px; font-weight: 500")}>È un risparmio</span>
                <span style={stile("font-size: 12px; color: var(--ink3)")}>Conta nel saldo, non nei grafici delle spese</span>
              </span>
              <Interruttore acceso={risparmio} etichetta="È un risparmio" cambia={() => setRisparmio(!risparmio)} />
            </div>
            <span style={stile("font-size: 12px; color: var(--ink3); border-top: 1px solid var(--line); padding-top: 12px")}>{`${conto.nota ?? conto.banca}. Rinnovare il consenso o scollegare la banca si fa dal PC.`}</span>
            <button type="button" onClick={salvaConto} style={stile(PRIMARIO)}>Salva</button>
          </section>
        )}

        {pagina === "password" && (
          <section style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 16px")}>
            <label style={stile(ETICHETTA)}>
              Password attuale
              <input type="password" autoComplete="current-password" value={attuale} onChange={(e) => setAttuale(e.currentTarget.value)} style={stile(CAMPO)} />
            </label>
            <label style={stile(ETICHETTA)}>
              Nuova password (almeno 12 caratteri, lettere, numeri e simboli)
              <input type="password" autoComplete="new-password" value={nuova} onChange={(e) => setNuova(e.currentTarget.value)} style={stile(CAMPO)} />
            </label>
            <label style={stile(ETICHETTA)}>
              Ripeti la nuova password
              <input type="password" autoComplete="new-password" value={ripetuta} onChange={(e) => setRipetuta(e.currentTarget.value)} style={stile(CAMPO)} />
            </label>
            {esitoPassword && (
              <span role={esitoPassword.ok ? "status" : "alert"} style={stile("font-size: 13px; font-weight: 600; " + (esitoPassword.ok ? "color: var(--ok)" : "color: var(--neg)"))}>
                {esitoPassword.testo}
              </span>
            )}
            <button type="button" onClick={() => void cambiaPassword()} style={stile(PRIMARIO)}>Cambia password</button>
          </section>
        )}

        {pagina === "report" && (
          <>
            <p style={stile("margin: 0; font-size: 14px; color: var(--ink2); line-height: 1.5")}>Ogni lunedì il PC prepara il report della settimana; arriva qui con la sincronizzazione.</p>
            <ul style={stile("list-style: none; margin: 0; padding: 0 20px; background: var(--card); border: 1px solid var(--line); border-radius: 16px")}>
              {istantanea.report.map((r, i) => (
                <li key={r.settimanaFinoAl} style={{ ...stile("display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 64px"), borderTop: i ? "1px solid var(--line)" : "0" }}>
                  <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                    <span style={stile("font-size: 14px; font-weight: 500")}>{`Settimana fino al ${Number(r.settimanaFinoAl.slice(8, 10))} ${MESI[Number(r.settimanaFinoAl.slice(5, 7)) - 1].toLowerCase()}`}</span>
                    <span style={stile("font-size: 12px; color: var(--ink3)")}>{r.nota}</span>
                  </span>
                  <button type="button" onClick={() => setAperti([...aperti, r.settimanaFinoAl])} style={stile("min-height: 40px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 13px; font-weight: 600; cursor: pointer")}>
                    {aperti.includes(r.settimanaFinoAl) ? "Aperto" : "Apri PDF"}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {pagina === "esporta" && (
          <section style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 16px")}>
            <div style={stile("display: flex; flex-direction: column; gap: 8px")}>
              <span style={stile("font-size: 13px; color: var(--ink2)")}>Mesi</span>
              <div role="group" aria-label="Mesi da esportare" style={stile("display: flex; flex-wrap: wrap; gap: 8px")}>
                {mesiPerEsportare.map((m) => {
                  const scelto = mesiEsporta.includes(m);
                  return (
                    <button key={m} type="button" aria-pressed={scelto} onClick={() => { setEsportato(false); setMesiEsporta(scelto ? mesiEsporta.filter((x) => x !== m) : [...mesiEsporta, m]); }} style={stile(PILLOLA + (scelto ? PIENA : VUOTA))}>
                      {MESI[Number(m.slice(5, 7)) - 1]}
                    </button>
                  );
                })}
              </div>
            </div>
            <div style={stile("display: flex; flex-direction: column; gap: 8px")}>
              <span style={stile("font-size: 13px; color: var(--ink2)")}>Formato</span>
              <div role="group" aria-label="Formato" style={stile("display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 12px; border: 1px solid var(--lineC)")}>
                {["PDF", "Excel", "CSV", "ODS"].map((f) => (
                  <button key={f} type="button" aria-pressed={formato === f} onClick={() => { setFormato(f); setEsportato(false); }} style={stile(SEGMENTO + (formato === f ? SEG_SI : SEG_NO))}>{f}</button>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => setEsportato(true)} style={stile(PRIMARIO)}>Esporta</button>
            <span role="status" style={stile("font-size: 13px; color: var(--ink2)")}>
              {esportato ? (mesiEsporta.length ? "Nella versione di prova il file non viene salvato: le esportazioni arrivano nella fase A10." : "Scegli almeno un mese.") : ""}
            </span>
          </section>
        )}

        {pagina === "backup" && (
          <section style={stile(CARTA)}>
            <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>La copia la fa il PC</h2>
            <p style={stile("margin: 0; font-size: 14px; color: var(--ink2); line-height: 1.5")}>Ogni 6 giorni il PC salva una copia cifrata su D:\Backup Portafoglio e ne tiene 8. Il telefono non ne fa: se lo perdi, i dati sono sul PC e nelle copie.</p>
            <ul style={stile("list-style: none; margin: 0; padding: 0")}>
              {istantanea.copieDiSicurezza.map((c) => (
                <li key={c.quando} style={stile("display: flex; justify-content: space-between; min-height: 44px; align-items: center; border-top: 1px solid var(--line); font-size: 14px")}>
                  <span>{c.quando}</span>
                  <span style={stile("color: var(--ink3); font-size: 13px")}>{c.peso}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {pagina === "email" && (
          <section style={stile(CARTA)}>
            <p style={stile("margin: 0; font-size: 14px; color: var(--ink2); line-height: 1.5")}>Il PC legge le email di conferma degli ordini e mette gli articoli sotto i movimenti. Le pubblicità vengono scartate.</p>
            {istantanea.email.map((e) => (
              <div key={e.casella} style={stile("display: flex; align-items: center; justify-content: space-between; min-height: 56px; border-top: 1px solid var(--line)")}>
                <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                  <span style={stile("font-size: 14px; font-weight: 500")}>{e.casella}</span>
                  <span style={stile("font-size: 12px; color: var(--ink3)")}>{`Ultima lettura: ${e.ultimaLettura} · ${e.ordiniDelMese} ordini a ${MESI[Number(oggi.slice(5, 7)) - 1].toLowerCase()}`}</span>
                </span>
              </div>
            ))}
            <button type="button" onClick={() => !emailChiesta && esegui((d, ctx) => chiediLetturaEmail(d, ctx))} style={stile(SECONDARIO)}>
              {emailChiesta ? "Richiesta inviata: il PC legge le email appena è acceso" : "Leggi adesso"}
            </button>
          </section>
        )}
      </main>

      {menuBlocca && (
        <Foglio etichetta="Blocca dopo" etichettaVelo="Chiudi il menu" chiudi={() => setMenuBlocca(false)} stileFoglio="background: var(--card); border-radius: 28px 28px 0 0; padding: 12px 12px 24px; display: flex; flex-direction: column; gap: 4px">
          <Maniglia conSpazio />
          <h2 style={stile("margin: 0 8px 4px; font-size: 16px; font-weight: 600")}>Blocca dopo</h2>
          <p style={stile("margin: 0 8px 8px; font-size: 13px; color: var(--ink3)")}>Quanto tempo può restare in sottofondo prima di chiedere di nuovo l'impronta.</p>
          {BLOCCA.map((nome) => {
            const scelta = nome === preferenze.bloccaDopo;
            return (
              <button
                key={nome}
                type="button"
                aria-pressed={scelta}
                onClick={() => {
                  cambiaPreferenze({ bloccaDopo: nome });
                  setMenuBlocca(false);
                }}
                style={stile("display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; padding: 0 16px; border: 0; border-radius: 12px; font-size: 15px; text-align: left; cursor: pointer; color: var(--ink); " + (scelta ? "background: var(--chip); font-weight: 600" : "background: transparent; font-weight: 400"))}
              >
                <span>{nome}</span>
                {scelta && <IconaSpunta />}
              </button>
            );
          })}
        </Foglio>
      )}
    </>
  );
}
