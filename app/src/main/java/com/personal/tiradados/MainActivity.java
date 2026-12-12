package com.personal.tiradados;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;

/**
 * Esqueleto inicial. Solo crea un WebView vacío.
 * La carga de contenido y la lógica de la app se implementarán tras aprobar el plan.
 */
public class MainActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = new WebView(this);
        setContentView(webView);
        // No se carga nada todavía.
    }
}
