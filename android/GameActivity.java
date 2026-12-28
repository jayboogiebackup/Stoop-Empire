package com.stoop.empire;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.IOException;
import java.net.URLConnection;

public final class GameActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private WebView game;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setFitsSystemWindows(true);
        frame.setBackgroundColor(0xff0c0b13);
        game = new WebView(this);
        game.setBackgroundColor(0xff0c0b13);
        game.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        frame.addView(game);
        setContentView(frame);

        WebSettings settings = game.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            // Intercept bundled files under a stable, private storage origin.
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String path = url.getPath();
                if (!url.toString().startsWith(ORIGIN) || path == null || path.contains("..")) return null;
                String mime = URLConnection.guessContentTypeFromName(path);
                if (path.endsWith(".html")) mime = "text/html";
                if (path.endsWith(".js")) mime = "application/javascript";
                if (path.endsWith(".css")) mime = "text/css";
                if (path.endsWith(".svg")) mime = "image/svg+xml";
                if (path.endsWith(".woff2")) mime = "font/woff2";
                if (path.endsWith(".ttf")) mime = "font/ttf";
                if (path.endsWith(".webp")) mime = "image/webp";
                try {
                    boolean text = mime != null && (mime.startsWith("text/") || path.endsWith(".js") || path.endsWith(".svg"));
                    return new WebResourceResponse(mime, text ? "UTF-8" : null, getAssets().open(path.substring(1)));
                } catch (IOException missing) {
                    return null;
                }
            }
        });
        game.loadUrl(ORIGIN + "index.html");
    }

    @Override protected void onPause() {
        game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        game.onResume();
    }

    @Override protected void onDestroy() {
        ((FrameLayout) game.getParent()).removeView(game);
        game.destroy();
        super.onDestroy();
    }
}
