// Altro del tablet, copiata da Tablet.dc.html (righe 330-379 e 405-467, calcoli 736-784): schede Generale, Sicurezza,
// Conti, Report e file; ogni pagina (conto, password, report, esportazioni, copia, email) si apre nel foglio grande.
// Scostamenti dal mockup, decisi nella fase A5:
// - «Blocca dopo» ha i 4 tempi dell'app (il mockup del tablet ne mostrava 3), così un tempo scelto sul telefono si vede;
// - la pagina del conto ha «Salva», come il foglio delle categorie: nel mockup i cambi valevano subito, ma qui ogni
//   cambio è una modifica che va al PC, e una per tocco sarebbe troppo.
// Esportazioni e report veri arrivano nella fase A10: nella prova lo si dice chiaramente, come sul telefono.
import { useState } from "react";
import { chiediAggiornamento, chiediLetturaEmail, modificaConto } from "../../casi-uso/modifiche";
import { mesiAllIndietro } from "../../dominio/calendario";
import { controllaPasswordNuova } from "../../porte/cassaforte";
import type { BloccaDopo } from "../../porte/preferenze";
import { Interruttore } from "../comuni/Interruttore";
import { giornoCorto, MESI } from "../formato";
import { CartellaSyncthing } from "../comuni/CartellaSyncthing";
import { useSicurezza } from "../comuni/useSicurezza";
import { useRicordato } from "../Ricordi";
import { useStatoApp } from "../StatoApp";
import { stile } from "../stile";
import { CAMPO, chip, ETICHETTA, FoglioGrande, PRIMARIO, SECONDARIO, segmento } from "./comuni";

type Scheda = "generale" | "sicurezza" | "conti" | "report";
type Pagina = null | `conto:${string}` | "password" | "report" | "esporta" | "backup" | "email";
const SCHEDE: [Scheda, string][] = [["generale", "Generale"], ["sicurezza", "Sicurezza"], ["conti", "Conti"], ["report", "Report e file"]];
const TITOLI: Record<string, string> = { password: "Cambia password", report: "Report del lunedì", esporta: "Esporta i mesi", backup: "Copia di sicurezza", email: "Email degli ordini" };
const BLOCCA: BloccaDopo[] = ["Subito", "1 minuto", "5 minuti", "15 minuti"];
const PALETTE_CONTI: [string, string][] = [
  ["#7c3aed", "Viola"], ["#0d9488", "Verde acqua"], ["#2563eb", "Blu"], ["#db2777", "Rosa"], ["#ca8a04", "Ocra"], ["#ea580c", "Arancione"],
  ["#16a34a", "Verde"], ["#0891b2", "Azzurro"], ["#be185d", "Lampone"], ["#65a30d", "Verde oliva"], ["#b45309", "Ambra scuro"], ["#475569", "Grigio ardesia"],
];

const CARTA_ELENCO = "background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 8px 20px; display: flex; flex-direction: column";
const H2_ELENCO = "margin: 12px 0 4px; font-size: 16px; font-weight: 600";
const rigaVoce = (aperta: boolean) =>
  "display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; padding: 0 8px; margin: 0 -8px; width: calc(100% + 16px); border: 0; border-top: 1px solid var(--line); border-radius: 0; text-align: left; color: var(--ink); cursor: pointer; background: " +
  (aperta ? "var(--chip)" : "transparent");
const cerchio = (hex: string, scelto: boolean) => ({
  ...stile("width: 44px; height: 44px; padding: 0; border-radius: 50%; cursor: pointer"),
  background: hex,
  ...(scelto ? stile("border: 3px solid var(--ink); box-shadow: inset 0 0 0 3px var(--card)") : { border: 0 }),
});

export function Altro({ dueColonne }: { dueColonne: boolean }) {
  const { dati, istantanea, coda, esegui, preferenze, cambiaPreferenze, cassaforte } = useStatoApp();
  const sicurezza = useSicurezza();
  const [scheda, setScheda] = useRicordato<Scheda>("altro.scheda", "generale");
  const [pagina, setPagina] = useRicordato<Pagina>("altro.pagina", null);
  const [nomeConto, setNomeConto] = useRicordato("altro.nomeConto", "");
  const [coloreConto, setColoreConto] = useRicordato("altro.coloreConto", "");
  const [risparmio, setRisparmio] = useRicordato("altro.risparmio", false);
  const [attuale, setAttuale] = useState("");
  const [nuova, setNuova] = useState("");
  const [ripetuta, setRipetuta] = useState("");
  const [esitoPassword, setEsitoPassword] = useState<{ ok: boolean; testo: string } | null>(null);
  const [aperti, setAperti] = useState<string[]>([]);
  const [mesiEsporta, setMesiEsporta] = useState<string[]>([istantanea.oggi.slice(0, 7)]);
  const [formato, setFormato] = useState("PDF");
  const [esportato, setEsportato] = useState(false);

  const oggi = istantanea.oggi;
  const quando = (dataOra: string | null) => (!dataOra ? "mai" : dataOra.slice(0, 10) === oggi ? `oggi alle ${dataOra.slice(11, 16)}` : `il ${giornoCorto(dataOra)} alle ${dataOra.slice(11, 16)}`);
  const chiesto = coda.some((m) => m.tipo === "aggiornamento");
  const emailChiesta = coda.some((m) => m.tipo === "leggiEmail");
  const modificheVere = coda.filter((m) => m.tipo !== "aggiornamento" && m.tipo !== "leggiEmail").length;
  const idConto = pagina?.startsWith("conto:") ? pagina.slice(6) : null;
  const conto = idConto ? dati.conti.find((c) => c.id === idConto) : undefined;
  const titoloPagina = conto ? conto.nome : pagina ? TITOLI[pagina] : "";
  const bancheAlle = istantanea.bancheAggiornate && istantanea.bancheAggiornate.slice(0, 10) === oggi ? `alle ${istantanea.bancheAggiornate.slice(11, 16)}` : istantanea.bancheAggiornate ? quando(istantanea.bancheAggiornate) : "non ancora";
  const modifiche = chiesto ? "richiesta di aggiornamento inviata" : modificheVere === 1 ? "1 modifica fatta qui arriva al PC" : `${modificheVere} modifiche fatte qui arrivano al PC`;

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
  const voci = [
    { id: "report" as const, nome: "Report del lunedì", nota: istantanea.report[0] ? `Ultimo: lunedì ${Number(istantanea.report[0].settimanaFinoAl.slice(8, 10))} ${MESI[Number(istantanea.report[0].settimanaFinoAl.slice(5, 7)) - 1].toLowerCase()}` : "Nessuno ancora" },
    { id: "esporta" as const, nome: "Esporta i mesi", nota: "PDF, Excel, CSV, LibreOffice" },
    { id: "backup" as const, nome: "Copia di sicurezza", nota: "La fa il PC su D:, l’ultima ieri" },
    { id: "email" as const, nome: "Email degli ordini", nota: `${istantanea.email.length} ${istantanea.email.length === 1 ? "casella" : "caselle"} · articoli sotto i movimenti` },
  ];

  return (
    <>
      <div style={stile("display: grid; grid-template-columns: " + (dueColonne ? "minmax(0, 1fr) minmax(0, 1fr)" : "minmax(0, 1fr)") + "; gap: 16px; align-items: start")}>
        <div role="tablist" aria-label="Impostazioni" style={stile("grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; border-radius: 12px; background: var(--chip); justify-self: start")}>
          {SCHEDE.map(([id, nome]) => (
            <button key={id} type="button" role="tab" aria-selected={id === scheda} onClick={() => setScheda(id)} style={stile("min-height: 40px; padding: 0 18px; border: 0; border-radius: 9px; font-size: 14px; font-weight: 600; cursor: pointer; " + (id === scheda ? "background: var(--card); color: var(--ink); box-shadow: 0 1px 2px rgba(15,23,42,.12)" : "background: transparent; color: var(--ink2)"))}>
              {nome}
            </button>
          ))}
        </div>
        <div className="colonne" style={stile("grid-column: 1 / -1; max-width: 760px")}>
          {scheda === "generale" && (
            <section style={stile("background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 12px")}>
              <div style={stile("display: flex; align-items: center; gap: 8px")}>
                <span aria-hidden="true" style={stile("width: 10px; height: 10px; border-radius: 50%; background: #15803d")} />
                <h2 style={stile("margin: 0; font-size: 16px; font-weight: 600")}>Sincronizzato con il PC</h2>
              </div>
              <span style={stile("font-size: 14px; color: var(--ink2)")}>{`Copia dal PC ${quando(istantanea.copiaDelPc)} · banche aggiornate ${bancheAlle} dal PC · ${modifiche}`}</span>
              <span style={stile("font-size: 12px; color: var(--ink3)")}>Con Syncthing, da dispositivo a dispositivo: nessun server. Il collegamento con le banche resta sul PC.</span>
              <CartellaSyncthing />
              <button type="button" onClick={() => !chiesto && esegui((d, ctx) => chiediAggiornamento(d, ctx))} style={stile(SECONDARIO)}>
                {chiesto ? "Richiesta inviata: il PC aggiorna appena è acceso" : "Chiedi al PC di aggiornare dalle banche"}
              </button>
            </section>
          )}
          {scheda === "sicurezza" && (
            <section style={stile(CARTA_ELENCO)}>
              <h2 style={stile(H2_ELENCO)}>Sicurezza</h2>
              {[
                { nome: "Sblocco con l’impronta", nota: preferenze.impronta ? "La password serve dopo un riavvio" : "Si sblocca solo con la password", acceso: preferenze.impronta, cambia: () => void sicurezza.cambiaImpronta() },
                { nome: "Nascondi nelle app recenti", nota: "Niente importi nell’anteprima e negli screenshot", acceso: preferenze.nascondiNelleRecenti, cambia: sicurezza.cambiaNascondi },
              ].map((s) => (
                <div key={s.nome} style={stile("display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 64px; border-top: 1px solid var(--line)")}>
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
                <div role="group" aria-label="Blocca dopo" style={stile("display: flex; gap: 2px; padding: 2px; border-radius: 10px; background: var(--chip)")}>
                  {BLOCCA.map((nome) => (
                    <button key={nome} type="button" aria-pressed={nome === preferenze.bloccaDopo} onClick={() => cambiaPreferenze({ bloccaDopo: nome })} style={stile(segmento(nome === preferenze.bloccaDopo))}>
                      {nome}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={apriPassword} style={stile(rigaVoce(pagina === "password"))}>
                <span>Cambia password</span>
                <span aria-hidden="true" style={stile("color: var(--ink3); font-size: 20px")}>›</span>
              </button>
            </section>
          )}
          {scheda === "conti" && (
            <section style={stile(CARTA_ELENCO)}>
              <h2 style={stile(H2_ELENCO)}>Conti</h2>
              {dati.conti.map((c) => (
                <button key={c.id} type="button" aria-pressed={pagina === `conto:${c.id}`} onClick={() => apriConto(c.id)} style={stile(rigaVoce(pagina === `conto:${c.id}`))}>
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
            </section>
          )}
          {scheda === "report" && (
            <section style={stile(CARTA_ELENCO)}>
              <h2 style={stile(H2_ELENCO)}>Report e file</h2>
              {voci.map((v) => (
                <button key={v.id} type="button" aria-pressed={pagina === v.id} onClick={() => setPagina(v.id)} style={stile(rigaVoce(pagina === v.id))}>
                  <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                    <span style={stile("font-size: 14px; font-weight: 500")}>{v.nome}</span>
                    <span style={stile("font-size: 12px; color: var(--ink3)")}>{v.nota}</span>
                  </span>
                  <span aria-hidden="true" style={stile("color: var(--ink3); font-size: 20px")}>›</span>
                </button>
              ))}
            </section>
          )}
        </div>
      </div>

      {pagina && (
        <FoglioGrande titolo={titoloPagina} chiudi={() => setPagina(null)}>
          {conto && (
            <>
              <label style={stile(ETICHETTA)}>
                Nome da mostrare
                <input type="text" value={nomeConto} onChange={(e) => setNomeConto(e.currentTarget.value)} style={stile(CAMPO)} />
              </label>
              <span style={stile("font-size: 13px; color: var(--ink2)")}>Colore nei grafici</span>
              <div role="group" aria-label="Colore del conto" style={stile("display: flex; flex-wrap: wrap; gap: 12px")}>
                {PALETTE_CONTI.map(([hex, nome]) => (
                  <button key={hex} type="button" aria-label={nome} aria-pressed={coloreConto === hex} onClick={() => setColoreConto(hex)} style={cerchio(hex, coloreConto === hex)} />
                ))}
              </div>
              <div style={stile("display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 56px; border-top: 1px solid var(--line); padding-top: 8px")}>
                <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                  <span style={stile("font-size: 14px; font-weight: 500")}>È un risparmio</span>
                  <span style={stile("font-size: 12px; color: var(--ink3)")}>Conta nel saldo, non nei grafici delle spese</span>
                </span>
                <Interruttore acceso={risparmio} etichetta="È un risparmio" cambia={() => setRisparmio(!risparmio)} />
              </div>
              <span style={stile("font-size: 12px; color: var(--ink3)")}>{`${conto.nota ?? conto.banca}. Rinnovare il consenso o scollegare la banca si fa dal PC.`}</span>
              <button type="button" onClick={salvaConto} style={stile(PRIMARIO)}>Salva</button>
            </>
          )}
          {pagina === "password" && (
            <>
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
            </>
          )}
          {pagina === "report" && (
            <>
              <span style={stile("font-size: 14px; color: var(--ink2)")}>Ogni lunedì il PC prepara il report della settimana; arriva qui con la sincronizzazione.</span>
              {istantanea.report.map((r) => (
                <div key={r.settimanaFinoAl} style={stile("display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; border-top: 1px solid var(--line)")}>
                  <span style={stile("display: flex; flex-direction: column; gap: 2px")}>
                    <span style={stile("font-size: 14px; font-weight: 500")}>{`Settimana fino al ${Number(r.settimanaFinoAl.slice(8, 10))} ${MESI[Number(r.settimanaFinoAl.slice(5, 7)) - 1].toLowerCase()}`}</span>
                    <span style={stile("font-size: 12px; color: var(--ink3)")}>{r.nota}</span>
                  </span>
                  <button type="button" onClick={() => setAperti([...aperti, r.settimanaFinoAl])} style={stile("min-height: 40px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--lineC); background: var(--card); color: var(--ink); font-size: 13px; font-weight: 600; cursor: pointer")}>
                    {aperti.includes(r.settimanaFinoAl) ? "Aperto" : "Apri PDF"}
                  </button>
                </div>
              ))}
            </>
          )}
          {pagina === "esporta" && (
            <>
              <span style={stile("font-size: 13px; color: var(--ink2)")}>Mesi</span>
              <div role="group" aria-label="Mesi da esportare" style={stile("display: flex; flex-wrap: wrap; gap: 8px")}>
                {mesiPerEsportare.map((m) => {
                  const scelto = mesiEsporta.includes(m);
                  return (
                    <button key={m} type="button" aria-pressed={scelto} onClick={() => { setEsportato(false); setMesiEsporta(scelto ? mesiEsporta.filter((x) => x !== m) : [...mesiEsporta, m]); }} style={stile(chip(scelto))}>
                      {MESI[Number(m.slice(5, 7)) - 1]}
                    </button>
                  );
                })}
              </div>
              <span style={stile("font-size: 13px; color: var(--ink2)")}>Formato</span>
              <div role="group" aria-label="Formato" style={stile("display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2px; padding: 2px; border-radius: 10px; background: var(--chip)")}>
                {["PDF", "Excel", "CSV", "ODS"].map((f) => (
                  <button key={f} type="button" aria-pressed={formato === f} onClick={() => { setFormato(f); setEsportato(false); }} style={stile(segmento(formato === f))}>{f}</button>
                ))}
              </div>
              <button type="button" onClick={() => setEsportato(true)} style={stile(PRIMARIO)}>Esporta</button>
              <span role="status" style={stile("font-size: 13px; color: var(--ink2)")}>
                {esportato ? (mesiEsporta.length ? "Nella versione di prova il file non viene salvato: le esportazioni arrivano nella fase A10." : "Scegli almeno un mese.") : ""}
              </span>
            </>
          )}
          {pagina === "backup" && (
            <>
              <span style={stile("font-size: 14px; color: var(--ink2); line-height: 1.5")}>Ogni 6 giorni il PC salva una copia cifrata su D:\Backup Portafoglio e ne tiene 8. Il tablet non ne fa.</span>
              {istantanea.copieDiSicurezza.map((c) => (
                <div key={c.quando} style={stile("display: flex; justify-content: space-between; min-height: 44px; align-items: center; border-top: 1px solid var(--line); font-size: 14px")}>
                  <span>{c.quando}</span>
                  <span style={stile("color: var(--ink3); font-size: 13px")}>{c.peso}</span>
                </div>
              ))}
            </>
          )}
          {pagina === "email" && (
            <>
              <span style={stile("font-size: 14px; color: var(--ink2); line-height: 1.5")}>Il PC legge le email di conferma degli ordini e mette gli articoli sotto i movimenti. Le pubblicità vengono scartate.</span>
              {istantanea.email.map((e) => (
                <div key={e.casella} style={stile("display: flex; flex-direction: column; gap: 2px; min-height: 56px; justify-content: center; border-top: 1px solid var(--line)")}>
                  <span style={stile("font-size: 14px; font-weight: 500")}>{e.casella}</span>
                  <span style={stile("font-size: 12px; color: var(--ink3)")}>{`Ultima lettura: ${e.ultimaLettura} · ${e.ordiniDelMese} ordini a ${MESI[Number(oggi.slice(5, 7)) - 1].toLowerCase()}`}</span>
                </div>
              ))}
              <button type="button" onClick={() => !emailChiesta && esegui((d, ctx) => chiediLetturaEmail(d, ctx))} style={stile(SECONDARIO)}>
                {emailChiesta ? "Richiesta inviata: il PC legge le email appena è acceso" : "Leggi adesso"}
              </button>
            </>
          )}
        </FoglioGrande>
      )}
    </>
  );
}
