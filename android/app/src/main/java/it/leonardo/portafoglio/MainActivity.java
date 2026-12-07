package it.leonardo.portafoglio;

import android.content.pm.ApplicationInfo;
import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;
import it.leonardo.portafoglio.nativo.PortafoglioNativo;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PortafoglioNativo.class);
        super.onCreate(savedInstanceState);
        // Nell'app vera lo schermo è protetto: niente screenshot e niente anteprima tra le app recenti.
        // Solo la versione di prova (debug) resta fotografabile, per confrontare le schermate con il mockup nell'emulatore.
        boolean diProva = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (!diProva) {
            getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
        }
    }
}
