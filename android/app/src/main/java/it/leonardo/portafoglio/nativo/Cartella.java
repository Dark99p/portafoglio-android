package it.leonardo.portafoglio.nativo;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.net.Uri;
import android.os.Build;
import android.provider.DocumentsContract;
import androidx.documentfile.provider.DocumentFile;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

// La cartella condivisa con il PC (fase A9): quella di Syncthing-Fork, scelta una volta con il selettore di Android
// (Storage Access Framework). Android ricorda il permesso (takePersistableUriPermission): l'app non chiede l'accesso a
// tutti i file. Si leggono e scrivono solo la copia del PC e il file delle modifiche di questo dispositivo.
final class Cartella {
    static final String NOME = "Portafoglio-telefono";
    private static final String PREFERENZE = "portafoglio-cartella";
    private static final String ALBERO = "albero";
    private static final long MASSIMO = 64L * 1024 * 1024;

    private final Context contesto;
    private final SharedPreferences preferenze;

    Cartella(Context contesto) {
        this.contesto = contesto;
        this.preferenze = contesto.getSharedPreferences(PREFERENZE, Context.MODE_PRIVATE);
    }

    static boolean ammesso(String nome) {
        return nome != null && ("dal-pc.portafoglio".equals(nome) || nome.matches("dal-telefono-[a-z0-9]{1,32}\\.portafoglio"));
    }

    /** Il selettore di Android, che si apre già sulla cartella «Portafoglio-telefono» se c'è. */
    Intent richiesta() {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Uri inizio = DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:" + NOME);
            intent.putExtra(DocumentsContract.EXTRA_INITIAL_URI, inizio);
        }
        return intent;
    }

    /** Tiene la cartella scelta (con il permesso che resta dopo il riavvio); restituisce il suo nome. */
    String tieni(Uri albero) {
        ContentResolver risolutore = contesto.getContentResolver();
        risolutore.takePersistableUriPermission(albero, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        // la cartella di prima non serve più: si lascia il suo permesso
        Uri vecchio = scelta();
        if (vecchio != null && !vecchio.equals(albero)) {
            try {
                risolutore.releasePersistableUriPermission(vecchio, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            } catch (SecurityException ignorata) {
                // già tolto
            }
        }
        preferenze.edit().putString(ALBERO, albero.toString()).apply();
        return nome();
    }

    /** La cartella scelta, se il permesso c'è ancora (Android può toglierlo, o la cartella può sparire). */
    Uri scelta() {
        String testo = preferenze.getString(ALBERO, null);
        if (testo == null) return null;
        Uri albero = Uri.parse(testo);
        for (UriPermission permesso : contesto.getContentResolver().getPersistedUriPermissions()) {
            if (permesso.getUri().equals(albero) && permesso.isReadPermission() && permesso.isWritePermission()) return albero;
        }
        return null;
    }

    String nome() {
        Uri albero = scelta();
        if (albero == null) return null;
        DocumentFile cartella = DocumentFile.fromTreeUri(contesto, albero);
        return cartella != null ? cartella.getName() : null;
    }

    private DocumentFile radice() throws Exception {
        Uri albero = scelta();
        if (albero == null) throw new IllegalStateException("cartella non scelta");
        DocumentFile cartella = DocumentFile.fromTreeUri(contesto, albero);
        if (cartella == null || !cartella.isDirectory()) throw new IllegalStateException("cartella non disponibile");
        return cartella;
    }

    /** Il testo del file, oppure null se non c'è. */
    String leggi(String nome) throws Exception {
        if (!ammesso(nome)) throw new IllegalArgumentException("file non ammesso");
        DocumentFile file = radice().findFile(nome);
        if (file == null || !file.isFile()) return null;
        if (file.length() > MASSIMO) throw new IllegalStateException("file troppo grande");
        try (InputStream entrata = contesto.getContentResolver().openInputStream(file.getUri())) {
            if (entrata == null) throw new IllegalStateException("file non leggibile");
            ByteArrayOutputStream uscita = new ByteArrayOutputStream();
            byte[] pezzo = new byte[64 * 1024];
            long totale = 0;
            int letti;
            while ((letti = entrata.read(pezzo)) != -1) {
                totale += letti;
                if (totale > MASSIMO) throw new IllegalStateException("file troppo grande");
                uscita.write(pezzo, 0, letti);
            }
            return new String(uscita.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    void scrivi(String nome, String testo) throws Exception {
        if (!ammesso(nome)) throw new IllegalArgumentException("file non ammesso");
        DocumentFile cartella = radice();
        DocumentFile file = cartella.findFile(nome);
        if (file == null) file = cartella.createFile("application/octet-stream", nome);
        if (file == null || !nome.equals(file.getName())) throw new IllegalStateException("file non creato");
        // «wt»: si riscrive da capo (il PC rilegge al giro dopo se trova il file a metà)
        try (OutputStream uscita = contesto.getContentResolver().openOutputStream(file.getUri(), "wt")) {
            if (uscita == null) throw new IllegalStateException("file non scrivibile");
            uscita.write(testo.getBytes(StandardCharsets.UTF_8));
        }
    }
}
