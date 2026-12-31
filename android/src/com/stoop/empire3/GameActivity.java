package com.stoop.empire3;

import android.app.Activity;
import android.content.Context;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Full-screen offline host for the bundled web game. */
public final class GameActivity extends Activity {
    // A stable https origin gives the bundled files ES modules and persistent storage.
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private static final int BACKDROP = 0xff2b0151; // the night sky at the top of art/boot.webp, so launch, splash and loading screen are one colour
    private static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html"); MIME.put("js", "text/javascript"); MIME.put("css", "text/css");
        MIME.put("woff2", "font/woff2"); MIME.put("png", "image/png"); MIME.put("webp", "image/webp"); MIME.put("svg", "image/svg+xml"); MIME.put("txt", "text/plain");
    }
    private FrameLayout frame;
    private WebView game;
    private volatile String insets = "0,0";

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        frame = new FrameLayout(this);
        frame.setBackgroundColor(BACKDROP);
        frame.setOnApplyWindowInsetsListener((v, in) -> { readInsets(in); return in; });
        setContentView(frame);
        createGame();
        immersive();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::handleBack);
        }
    }

    private void createGame() {
        game = new WebView(this);
        game.setBackgroundColor(BACKDROP);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setVerticalScrollBarEnabled(false);
        game.setHorizontalScrollBarEnabled(false);
        game.setHapticFeedbackEnabled(false);
        game.setLongClickable(false);
        game.setOnLongClickListener(v -> true);
        WebSettings s = game.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100); // system font scaling would break the fixed game layout
        s.setSupportZoom(false);
        game.addJavascriptInterface(new Bridge(), "StoopNative");
        game.setWebViewClient(new Client());
        frame.addView(game, new FrameLayout.LayoutParams(-1, -1));
        game.loadUrl(ORIGIN + "index.html");
    }

    private void readInsets(WindowInsets in) {
        int top = 0, bottom = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets i = in.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.systemBars());
            top = i.top; bottom = i.bottom;
        } else if (Build.VERSION.SDK_INT >= 28) {
            DisplayCutout c = in.getDisplayCutout();
            if (c != null) { top = c.getSafeInsetTop(); bottom = c.getSafeInsetBottom(); }
        }
        float d = getResources().getDisplayMetrics().density;
        String next = Math.round(top / d) + "," + Math.round(bottom / d);
        if (!next.equals(insets)) { insets = next; js("StoopHost.insets()"); }
    }

    private void js(String call) {
        if (game != null) game.evaluateJavascript("window.StoopHost&&" + call, null);
    }

    @SuppressWarnings("deprecation")
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }

    // The game closes its own popup first; only a bare screen sends the app to the background.
    private void handleBack() {
        if (game == null) { moveTaskToBack(true); return; }
        game.evaluateJavascript("!!(window.StoopHost&&StoopHost.back())", used -> { if (!"true".equals(used)) moveTaskToBack(true); });
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { handleBack(); }

    @Override protected void onPause() {
        js("StoopHost.pause()");
        // Give the save a moment to run before timers stop.
        if (game != null) game.postDelayed(() -> { if (!resumed && game != null) game.onPause(); }, 300);
        resumed = false;
        super.onPause();
    }
    private boolean resumed;

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        if (game != null) { game.onResume(); js("StoopHost.resume()"); }
    }

    @Override protected void onDestroy() {
        if (game != null) { frame.removeView(game); game.destroy(); game = null; }
        super.onDestroy();
    }

    private final class Client extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String path = u.getPath();
            if (!u.toString().startsWith(ORIGIN) || path == null || path.contains("..")) return null;
            String mime = MIME.get(path.substring(path.lastIndexOf('.') + 1));
            boolean text = mime != null && (mime.startsWith("text/") || mime.endsWith("+xml"));
            try {
                return new WebResourceResponse(mime, text ? "UTF-8" : null, getAssets().open(path.substring(1)));
            } catch (IOException missing) {
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
            }
        }

        // Low memory can kill the renderer; rebuild it instead of crashing. The save is already on disk.
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            frame.removeView(v);
            v.destroy();
            game = null;
            createGame();
            return true;
        }
    }

    private final class Bridge {
        @JavascriptInterface public String insets() { return insets; }
        @JavascriptInterface public void save(String json) {
            getSharedPreferences("stoop", Context.MODE_PRIVATE).edit().putString("save", json).commit();
        }
        @JavascriptInterface public String load() {
            return getSharedPreferences("stoop", Context.MODE_PRIVATE).getString("save", "");
        }
        @JavascriptInterface public void exit() { runOnUiThread(() -> moveTaskToBack(true)); }
        @JavascriptInterface public void haptic(String kind) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            long[] pattern = "success".equals(kind) ? new long[]{0, 18, 40, 30} : "fail".equals(kind) ? new long[]{0, 60, 40, 60} : null;
            if (pattern != null) { v.vibrate(VibrationEffect.createWaveform(pattern, -1)); return; }
            int ms = "heavy".equals(kind) ? 40 : "medium".equals(kind) ? 24 : "light".equals(kind) ? 14 : 8;
            int amp = !v.hasAmplitudeControl() ? VibrationEffect.DEFAULT_AMPLITUDE : "heavy".equals(kind) ? 220 : "medium".equals(kind) ? 150 : "light".equals(kind) ? 90 : 50;
            v.vibrate(VibrationEffect.createOneShot(ms, amp));
        }
    }
}
