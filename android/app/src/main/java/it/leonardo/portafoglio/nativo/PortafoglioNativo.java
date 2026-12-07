package it.leonardo.portafoglio.nativo;

import android.content.pm.ApplicationInfo;
import android.os.SystemClock;
import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.annotation.ActivityCallback;
import com.journeyapps.barcodescanner.ScanIntentResult;
import com.journeyapps.barcodescanner.ScanOptions;
import android.view.WindowManager;
import androidx.core.content.ContextCompat;
import androidx.core.util.Consumer;
import androidx.window.java.layout.WindowInfoTrackerCallbackAdapter;
import androidx.window.layout.DisplayFeature;
import androidx.window.layout.FoldingFeature;
import androidx.window.layout.WindowInfoTracker;
import androidx.window.layout.WindowLayoutInfo;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Modulo nativo di Portafoglio: com'è fatto lo schermo (pieghevole e piega), l'impronta con il Keystore (Impronta.java),
// l'orologio che non si sposta, la protezione dello schermo e la cartella di Syncthing (Cartella.java).
@CapacitorPlugin(name = "PortafoglioNativo")
public class PortafoglioNativo extends Plugin {
    private WindowInfoTrackerCallbackAdapter tracker;
    private final Consumer<WindowLayoutInfo> ascolta = this::aggiorna;
    private JSObject ultime = informazioni(false, "nessuna");
    private Impronta impronta;
    private Cartella cartella;

    @Override
    public void load() {
        impronta = new Impronta(getActivity());
        cartella = new Cartella(getContext());
        tracker = new WindowInfoTrackerCallbackAdapter(WindowInfoTracker.getOrCreate(getActivity()));
        tracker.addWindowLayoutInfoListener(getActivity(), ContextCompat.getMainExecutor(getContext()), ascolta);
    }

    @Override
    protected void handleOnDestroy() {
        if (tracker != null) tracker.removeWindowLayoutInfoListener(ascolta);
    }

    @PluginMethod
    public void informazioni(PluginCall call) {
        call.resolve(ultime);
    }

    // --- impronta ---

    @PluginMethod
    public void improntaDisponibile(PluginCall call) {
        JSObject risposta = new JSObject();
        risposta.put("disponibile", impronta.disponibile());
        call.resolve(risposta);
    }

    @PluginMethod
    public void attivaImpronta(PluginCall call) {
        String chiave = call.getString("chiave");
        if (chiave == null) {
            call.reject("manca la chiave");
            return;
        }
        impronta.attiva(chiave, call::resolve);
    }

    @PluginMethod
    public void apriConImpronta(PluginCall call) {
        impronta.apri(call::resolve);
    }

    @PluginMethod
    public void disattivaImpronta(PluginCall call) {
        impronta.disattiva();
        call.resolve();
    }

    @PluginMethod
    public void ricordaAvvio(PluginCall call) {
        impronta.ricordaAvvio();
        call.resolve();
    }

    // --- cartella condivisa con il PC (fase A9: quella di Syncthing-Fork, scelta con il selettore di Android) ---

    @PluginMethod
    public void scegliCartella(PluginCall call) {
        startActivityForResult(call, cartella.richiesta(), "cartellaScelta");
    }

    @ActivityCallback
    private void cartellaScelta(PluginCall call, ActivityResult risultato) {
        JSObject risposta = new JSObject();
        Intent dati = risultato.getData();
        if (risultato.getResultCode() != Activity.RESULT_OK || dati == null || dati.getData() == null) {
            risposta.put("ok", false);
            risposta.put("errore", "Nessuna cartella scelta.");
            call.resolve(risposta);
            return;
        }
        try {
            risposta.put("ok", true);
            risposta.put("nome", cartella.tieni(dati.getData()));
        } catch (Exception e) {
            risposta.put("ok", false);
            risposta.put("errore", "Android non ha dato il permesso per questa cartella: scegline un'altra.");
        }
        call.resolve(risposta);
    }

    // --- QR del codice di abbinamento (fotocamera, solo in questo momento; il permesso lo chiede ZXing) ---

    @PluginMethod
    public void leggiQr(PluginCall call) {
        ScanOptions opzioni = new ScanOptions()
            .setDesiredBarcodeFormats(ScanOptions.QR_CODE)
            .setPrompt("Inquadra il QR mostrato dal PC (Impostazioni › Telefono)")
            .setBeepEnabled(false)
            .setOrientationLocked(false);
        startActivityForResult(call, opzioni.createScanIntent(getActivity()), "qrLetto");
    }

    @ActivityCallback
    private void qrLetto(PluginCall call, ActivityResult risultato) {
        ScanIntentResult letto = ScanIntentResult.parseActivityResult(risultato.getResultCode(), risultato.getData());
        JSObject risposta = new JSObject();
        String testo = letto.getContents();
        if (testo == null || testo.length() > 200) {
            risposta.put("ok", false);
            risposta.put("errore", "Lettura del QR annullata: puoi anche scrivere il codice.");
        } else {
            risposta.put("ok", true);
            risposta.put("testo", testo);
        }
        call.resolve(risposta);
    }

    @PluginMethod
    public void statoCartella(PluginCall call) {
        JSObject risposta = new JSObject();
        String nome = cartella.nome();
        risposta.put("scelta", nome != null);
        risposta.put("nome", nome);
        call.resolve(risposta);
    }

    @PluginMethod
    public void leggiFile(PluginCall call) {
        try {
            JSObject risposta = new JSObject();
            risposta.put("testo", cartella.leggi(call.getString("nome")));
            call.resolve(risposta);
        } catch (Exception e) {
            call.reject("cartella non leggibile");
        }
    }

    @PluginMethod
    public void scriviFile(PluginCall call) {
        String testo = call.getString("testo");
        if (testo == null) {
            call.reject("manca il testo");
            return;
        }
        try {
            cartella.scrivi(call.getString("nome"), testo);
            call.resolve();
        } catch (Exception e) {
            call.reject("cartella non scrivibile");
        }
    }

    // --- orologio e schermo ---

    /** Millisecondi dall'accensione del telefono: non si possono spostare cambiando l'ora. */
    @PluginMethod
    public void orologio(PluginCall call) {
        JSObject risposta = new JSObject();
        risposta.put("monotono", SystemClock.elapsedRealtime());
        call.resolve(risposta);
    }

    /** «Nascondi nelle app recenti»: niente anteprima né screenshot. La versione di prova (debug) resta fotografabile. */
    @PluginMethod
    public void nascondi(PluginCall call) {
        boolean si = Boolean.TRUE.equals(call.getBoolean("nascondi", true));
        boolean diProva = (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        getActivity().runOnUiThread(() -> {
            if (si && !diProva) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        });
        call.resolve();
    }

    private void aggiorna(WindowLayoutInfo info) {
        // Un pieghevole chiuso (schermo esterno) non ha piega: si comporta come un telefono.
        String piega = "nessuna";
        boolean pieghevole = false;
        for (DisplayFeature caratteristica : info.getDisplayFeatures()) {
            if (caratteristica instanceof FoldingFeature) {
                pieghevole = true;
                piega = ((FoldingFeature) caratteristica).getState() == FoldingFeature.State.HALF_OPENED ? "mezza" : "piatta";
            }
        }
        ultime = informazioni(pieghevole, piega);
        notifyListeners("cambioSchermo", ultime);
    }

    private static JSObject informazioni(boolean pieghevole, String piega) {
        JSObject valori = new JSObject();
        valori.put("pieghevole", pieghevole);
        valori.put("piega", piega);
        return valori;
    }
}
