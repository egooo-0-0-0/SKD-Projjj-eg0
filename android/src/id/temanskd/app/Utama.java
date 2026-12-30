package id.temanskd.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

/**
 * Pembungkus web Teman SKD.
 *
 * Halaman dibuka dari internet supaya isinya selalu terbaru, lalu service worker menyimpannya untuk offline.
 * Kalau gagal dibuka (misalnya pertama kali dipakai tanpa internet), isi yang ikut di dalam APK disajikan
 * di alamat yang sama, jadi progres di localStorage tetap satu tempat.
 */
public class Utama extends Activity {
    private static final String HOST = "teman-skd.cpns-2026.workers.dev";
    private static final String AWAL = "https://" + HOST + "/";
    private static final long BATAS_TUNGGU = 8000;
    private static final int MINTA_SIMPAN = 1, MINTA_BUKA = 2;
    private static final long BATAS_ULANG = 20000;

    private static long terakhirMati = -BATAS_ULANG;

    private final Handler utas = new Handler(Looper.getMainLooper());
    private final Runnable terlaluLama = this::pakaiLokal;
    private volatile boolean lokal = false;
    private FrameLayout akar;
    private WebView web;
    private ValueCallback<Uri[]> tungguBerkas;
    private byte[] isiSimpan;

    @Override
    protected void onCreate(Bundle simpanan) {
        super.onCreate(simpanan);
        akar = new FrameLayout(this);
        web = new WebView(this);
        akar.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(akar);
        aturTepi();
        warnai(getColor(R.color.latar));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true); // untuk membaca berkas yang dipilih saat impor
        s.setMediaPlaybackRequiresUserGesture(false); // bunyi timer
        s.setTextZoom(Math.min(130, s.getTextZoom())); // app punya setelan ukuran teks sendiri
        web.addJavascriptInterface(new Jembatan(), "AndroidSKD");
        web.setWebViewClient(new Klien());
        web.setWebChromeClient(new Dialog());
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) {
                return sajikan(r.getUrl());
            }
        });
        if (simpanan == null || web.restoreState(simpanan) == null) web.loadUrl(AWAL);
    }

    /** Beri jarak dari bar sistem, poni layar, dan keyboard. */
    private void aturTepi() {
        if (Build.VERSION.SDK_INT < 30) return; // versi lama sudah memberi jarak sendiri
        getWindow().setDecorFitsSystemWindows(false);
        akar.setOnApplyWindowInsetsListener((v, w) -> {
            Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
    }

    private void warnai(int warna) {
        if (web == null) return;
        akar.setBackgroundColor(warna);
        web.setBackgroundColor(warna);
        boolean terang = Color.red(warna) * 0.299 + Color.green(warna) * 0.587 + Color.blue(warna) * 0.114 > 140;
        getWindow().setStatusBarColor(warna);
        int tanda = terang ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0;
        if (Build.VERSION.SDK_INT >= 26) {
            getWindow().setNavigationBarColor(warna);
            if (terang) tanda |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        getWindow().getDecorView().setSystemUiVisibility(tanda);
    }

    private void buangWeb() {
        utas.removeCallbacks(terlaluLama);
        if (web == null) return;
        akar.removeView(web);
        web.destroy();
        web = null;
    }

    private void pakaiLokal() {
        utas.removeCallbacks(terlaluLama);
        if (lokal || web == null) return;
        lokal = true;
        web.stopLoading();
        web.loadUrl(AWAL);
    }

    /** Isi bawaan APK. Hanya dipakai setelah alamat aslinya gagal dibuka. */
    private WebResourceResponse sajikan(Uri u) {
        if (!lokal || !HOST.equals(u.getHost())) return null;
        String p = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
        try {
            return new WebResourceResponse(jenis(p), p.endsWith(".png") || p.endsWith(".pdf") || p.endsWith(".woff2") ? null : "utf-8",
                    getAssets().open("www" + p));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.<String, String>emptyMap(),
                    new ByteArrayInputStream(new byte[0]));
        }
    }

    private static String jenis(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".webmanifest")) return "application/manifest+json";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".pdf")) return "application/pdf";
        return "application/octet-stream";
    }

    private class Klien extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost()) && "https".equals(u.getScheme())) return false;
            if (!r.hasGesture()) { // pengalihan tanpa diketuk, misalnya halaman masuk Wi-Fi
                pakaiLokal();
                return true;
            }
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, u));
            } catch (ActivityNotFoundException e) {
                pesan("Tidak ada aplikasi untuk membuka tautan ini.");
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            return sajikan(r.getUrl());
        }

        @Override
        public void onPageStarted(WebView v, String url, Bitmap ikon) {
            utas.removeCallbacks(terlaluLama);
            if (!lokal) utas.postDelayed(terlaluLama, BATAS_TUNGGU);
        }

        @Override
        public void onPageCommitVisible(WebView v, String url) {
            utas.removeCallbacks(terlaluLama);
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame()) pakaiLokal();
        }

        @Override
        public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) {
            if (r.isForMainFrame()) pakaiLokal();
        }

        @Override
        public void onReceivedSslError(WebView v, SslErrorHandler h, SslError e) {
            h.cancel();
            pakaiLokal();
        }

        /** Android bisa mematikan proses halaman, misalnya saat memori penuh. Tanpa ini aplikasinya ikut tertutup. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            buangWeb();
            long kini = SystemClock.elapsedRealtime();
            boolean berulang = kini - terakhirMati < BATAS_ULANG;
            terakhirMati = kini;
            if (berulang) pesan("Halaman gagal dibuka. Perbarui Android System WebView di Play Store, lalu coba lagi.");
            else startActivity(new Intent(Utama.this, Utama.class));
            finish();
            return true;
        }
    }

    private class Dialog extends WebChromeClient {
        @Override
        public boolean onJsConfirm(WebView v, String url, String teks, JsResult hasil) {
            new AlertDialog.Builder(Utama.this).setMessage(teks)
                    .setPositiveButton("Ya", (d, i) -> hasil.confirm())
                    .setNegativeButton("Batal", (d, i) -> hasil.cancel())
                    .setOnCancelListener(d -> hasil.cancel()).show();
            return true;
        }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> balik, FileChooserParams p) {
            if (tungguBerkas != null) tungguBerkas.onReceiveValue(null);
            tungguBerkas = balik;
            // Banyak pengelola berkas tidak mengenali jenis JSON, jadi semua berkas boleh dipilih. App yang memeriksa isinya.
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            try {
                startActivityForResult(i, MINTA_BUKA);
            } catch (ActivityNotFoundException e) {
                tungguBerkas = null;
                pesan("Tidak ada pengelola berkas di HP ini.");
                return false;
            }
            return true;
        }
    }

    /** Dipanggil dari assets/app.js lewat window.AndroidSKD. */
    private class Jembatan {
        @JavascriptInterface
        public void simpan(String nama, String teks) {
            minta(nama, "application/json", teks.getBytes(StandardCharsets.UTF_8));
        }

        @JavascriptInterface
        public void simpanBuku(String nama) {
            try (InputStream in = getAssets().open("www/buku/" + nama)) {
                java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                salin(in, out);
                minta(nama, "application/pdf", out.toByteArray());
            } catch (IOException e) {
                pesan("Buku tidak ditemukan di aplikasi ini.");
            }
        }

        @JavascriptInterface
        public void warna(String hex) {
            runOnUiThread(() -> {
                try {
                    warnai(Color.parseColor(hex));
                } catch (IllegalArgumentException e) {
                    // bukan kode warna: biarkan warna sekarang
                }
            });
        }
    }

    private void minta(String nama, String jenis, byte[] isi) {
        runOnUiThread(() -> {
            isiSimpan = isi;
            try {
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(jenis).putExtra(Intent.EXTRA_TITLE, nama), MINTA_SIMPAN);
            } catch (ActivityNotFoundException e) {
                pesan("Tidak ada pengelola berkas di HP ini.");
            }
        });
    }

    private static void salin(InputStream in, OutputStream out) throws IOException {
        byte[] b = new byte[16384];
        for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
    }

    private void pesan(String teks) {
        runOnUiThread(() -> Toast.makeText(this, teks, Toast.LENGTH_LONG).show());
    }

    @Override
    protected void onActivityResult(int kode, int hasil, Intent data) {
        Uri u = hasil == RESULT_OK && data != null ? data.getData() : null;
        if (kode == MINTA_BUKA && tungguBerkas != null) {
            tungguBerkas.onReceiveValue(u == null ? null : new Uri[]{u});
            tungguBerkas = null;
        } else if (kode == MINTA_SIMPAN) {
            byte[] isi = isiSimpan;
            isiSimpan = null;
            if (u == null) return;
            if (isi == null) {
                pesan("Gagal menyimpan. Coba sekali lagi.");
                return;
            }
            try (OutputStream out = getContentResolver().openOutputStream(u)) {
                out.write(isi);
                pesan("Berkas tersimpan.");
            } catch (IOException | RuntimeException e) {
                pesan("Gagal menyimpan. Coba pilih folder lain.");
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        if (web != null) web.saveState(b);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        buangWeb();
        super.onDestroy();
    }
}
