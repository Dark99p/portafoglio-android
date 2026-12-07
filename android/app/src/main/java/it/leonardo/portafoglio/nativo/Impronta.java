package it.leonardo.portafoglio.nativo;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.provider.Settings;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSObject;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

// L'impronta di Portafoglio, scritta da noi (niente plugin di terzi):
// - una chiave AES del Keystore di Android che si usa solo dopo un'impronta forte (BiometricPrompt + CryptoObject),
//   e che Android cancella da solo se nelle impostazioni si aggiunge un'impronta (setInvalidatedByBiometricEnrollment);
// - con questa chiave si chiude la chiave dei dati; il risultato sta nelle preferenze private dell'app (fuori dai backup);
// - dopo ogni riavvio del telefono serve prima la password: si confronta il numero di avvii di Android con quello
//   salvato all'ultima password giusta.
final class Impronta {
    interface Esito {
        void fatto(JSObject risultato);
    }

    interface Riconosciuta {
        void fatto(Cipher cifra);
    }

    private static final String ALIAS = "portafoglio-impronta";
    private static final String PREFERENZE = "portafoglio-impronta";
    private static final String CHIUSA = "chiusa";
    private static final String IV = "iv";
    private static final String AVVIO = "avvio";

    private final FragmentActivity attivita;
    private final SharedPreferences preferenze;

    Impronta(FragmentActivity attivita) {
        this.attivita = attivita;
        this.preferenze = attivita.getSharedPreferences(PREFERENZE, Context.MODE_PRIVATE);
    }

    boolean disponibile() {
        return BiometricManager.from(attivita).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS;
    }

    void ricordaAvvio() {
        preferenze.edit().putInt(AVVIO, numeroAvvio()).apply();
    }

    void disattiva() {
        try {
            KeyStore archivio = KeyStore.getInstance("AndroidKeyStore");
            archivio.load(null);
            archivio.deleteEntry(ALIAS);
        } catch (Exception ignorata) {
            // se la chiave non c'è o il Keystore non risponde, basta togliere la chiave dei dati chiusa
        }
        preferenze.edit().remove(CHIUSA).remove(IV).apply();
    }

    void attiva(String chiaveBase64, Esito esito) {
        byte[] chiaveDati = Base64.decode(chiaveBase64, Base64.NO_WRAP);
        Cipher cifra;
        try {
            disattiva();
            cifra = Cipher.getInstance("AES/GCM/NoPadding");
            cifra.init(Cipher.ENCRYPT_MODE, nuovaChiave());
        } catch (Exception e) {
            esito.fatto(fallita("errore", "Il telefono non riesce a creare la chiave dell'impronta."));
            return;
        }
        chiedi("Attiva l'impronta", "Appoggia il dito per usarlo al posto della password", cifra, esito, pronta -> {
                try {
                    byte[] chiusa = pronta.doFinal(chiaveDati);
                    preferenze.edit()
                        .putString(CHIUSA, Base64.encodeToString(chiusa, Base64.NO_WRAP))
                        .putString(IV, Base64.encodeToString(pronta.getIV(), Base64.NO_WRAP))
                        .apply();
                    JSObject ok = new JSObject();
                    ok.put("ok", true);
                    esito.fatto(ok);
                } catch (Exception e) {
                    disattiva();
                    esito.fatto(fallita("errore", "Il telefono non è riuscito a chiudere la chiave con l'impronta."));
                } finally {
                    java.util.Arrays.fill(chiaveDati, (byte) 0);
                }
        }, () -> {
            disattiva();
            java.util.Arrays.fill(chiaveDati, (byte) 0);
        });
    }

    void apri(Esito esito) {
        String chiusa = preferenze.getString(CHIUSA, null);
        String iv = preferenze.getString(IV, null);
        if (chiusa == null || iv == null) {
            esito.fatto(fallita("non-attiva", "L'impronta non è attiva: usa la password."));
            return;
        }
        if (preferenze.getInt(AVVIO, -1) != numeroAvvio()) {
            esito.fatto(fallita("riavvio", "Dopo un riavvio del telefono serve la password."));
            return;
        }
        Cipher cifra;
        try {
            KeyStore archivio = KeyStore.getInstance("AndroidKeyStore");
            archivio.load(null);
            SecretKey chiave = (SecretKey) archivio.getKey(ALIAS, null);
            if (chiave == null) throw new KeyPermanentlyInvalidatedException();
            cifra = Cipher.getInstance("AES/GCM/NoPadding");
            cifra.init(Cipher.DECRYPT_MODE, chiave, new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
        } catch (KeyPermanentlyInvalidatedException e) {
            disattiva();
            esito.fatto(fallita("invalidata", "È cambiata un'impronta del telefono."));
            return;
        } catch (Exception e) {
            esito.fatto(fallita("errore", "Il telefono non riesce a usare la chiave dell'impronta."));
            return;
        }
        chiedi("Sblocca Portafoglio", "Appoggia il dito sul sensore", cifra, esito, pronta -> {
                try {
                    byte[] chiave = pronta.doFinal(Base64.decode(chiusa, Base64.NO_WRAP));
                    JSObject ok = new JSObject();
                    ok.put("ok", true);
                    ok.put("chiave", Base64.encodeToString(chiave, Base64.NO_WRAP));
                    java.util.Arrays.fill(chiave, (byte) 0);
                    esito.fatto(ok);
                } catch (Exception e) {
                    esito.fatto(fallita("errore", "Il telefono non è riuscito ad aprire la chiave con l'impronta."));
                }
        }, () -> {});
    }

    /** Chiede l'impronta. Se è riconosciuta passa la cifratura sbloccata a «riconosciuta»; altrimenti avvisa «esito»
     *  dopo aver fatto «pulisci». */
    private void chiedi(String titolo, String sottotitolo, Cipher cifra, Esito esito, Riconosciuta riconosciuta, Runnable pulisci) {
        attivita.runOnUiThread(() -> {
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(titolo)
                .setSubtitle(sottotitolo)
                .setNegativeButtonText("Usa la password")
                .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                .setConfirmationRequired(false)
                .build();
            BiometricPrompt richiesta = new BiometricPrompt(attivita, ContextCompat.getMainExecutor(attivita), new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult risultato) {
                    BiometricPrompt.CryptoObject oggetto = risultato.getCryptoObject();
                    if (oggetto == null || oggetto.getCipher() == null) {
                        pulisci.run();
                        esito.fatto(fallita("errore", "L'impronta è stata riconosciuta senza la chiave."));
                        return;
                    }
                    riconosciuta.fatto(oggetto.getCipher());
                }

                @Override
                public void onAuthenticationError(int codice, @NonNull CharSequence messaggio) {
                    pulisci.run();
                    switch (codice) {
                        case BiometricPrompt.ERROR_NEGATIVE_BUTTON:
                        case BiometricPrompt.ERROR_USER_CANCELED:
                        case BiometricPrompt.ERROR_CANCELED:
                            esito.fatto(fallita("annullata", "Usa la password."));
                            break;
                        case BiometricPrompt.ERROR_LOCKOUT:
                        case BiometricPrompt.ERROR_LOCKOUT_PERMANENT:
                            esito.fatto(fallita("errore", "Troppi tentativi con l'impronta: usa la password."));
                            break;
                        case BiometricPrompt.ERROR_NO_BIOMETRICS:
                        case BiometricPrompt.ERROR_HW_NOT_PRESENT:
                        case BiometricPrompt.ERROR_HW_UNAVAILABLE:
                            esito.fatto(fallita("non-disponibile", "Sul telefono non c'è un'impronta registrata."));
                            break;
                        default:
                            esito.fatto(fallita("errore", messaggio.toString()));
                    }
                }
            });
            richiesta.authenticate(info, new BiometricPrompt.CryptoObject(cifra));
        });
    }

    private SecretKey nuovaChiave() throws Exception {
        KeyGenParameterSpec.Builder regole = new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .setUserAuthenticationRequired(true)
            .setInvalidatedByBiometricEnrollment(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            // ogni uso della chiave vuole un'impronta forte nuova
            regole.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
        }
        KeyGenerator generatore = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generatore.init(regole.build());
        return generatore.generateKey();
    }

    private int numeroAvvio() {
        return Settings.Global.getInt(attivita.getContentResolver(), Settings.Global.BOOT_COUNT, -1);
    }

    private static JSObject fallita(String motivo, String errore) {
        JSObject risultato = new JSObject();
        risultato.put("ok", false);
        risultato.put("motivo", motivo);
        risultato.put("errore", errore);
        return risultato;
    }
}
