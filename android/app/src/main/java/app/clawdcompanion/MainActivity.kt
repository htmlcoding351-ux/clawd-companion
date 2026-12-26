package app.clawdcompanion

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.view.WindowInsets
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.FrameLayout

/** Ruang virtual. Semua karakter dan panel pengaturan berjalan di WebView dari aset lokal. */
class MainActivity : Activity() {
    private lateinit var web: WebView
    companion object { private var lastGone = 0L; private const val OUT = 2; @Volatile var visible = false }
    /** Muat ulang sekali; kalau mati lagi dalam 2 menit, tutup daripada berputar tanpa henti. */
    private fun rendererGone() { val now = SystemClock.elapsedRealtime(); val again = lastGone != 0L && now - lastGone < 120_000; lastGone = now; if (again) finish() else recreate() }

    inner class Bridge {
        @JavascriptInterface fun load(doc: String?): String? = Store.load(this@MainActivity, doc)
        @JavascriptInterface fun save(doc: String?, json: String?) = Store.save(this@MainActivity, doc, json)
        @JavascriptInterface fun overlayAllowed() = Settings.canDrawOverlays(this@MainActivity)
        @JavascriptInterface fun overlayRunning() = OverlayService.running
        @JavascriptInterface fun powerSave() = getSystemService(PowerManager::class.java).isPowerSaveMode
        @JavascriptInterface fun usageAllowed() = ClaudeWatch.allowed(this@MainActivity)
        @JavascriptInterface fun requestUsage() = runOnUiThread { try { startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)) } catch (_: ActivityNotFoundException) { } }
        @JavascriptInterface fun phone(): String = Phone.pull(this@MainActivity)
        /** false pada APK biasa, yang tidak membawa WaListener di manifest */
        @JavascriptInterface fun waSupported() = packageManager.queryIntentServices(Intent("android.service.notification.NotificationListenerService").setPackage(packageName), 0).isNotEmpty()
        @JavascriptInterface fun notifAllowed() = WaListener.allowed(this@MainActivity)
        @JavascriptInterface fun requestNotif() = runOnUiThread { try { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) } catch (_: ActivityNotFoundException) { } }
        @JavascriptInterface fun appInfo() = runOnUiThread { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))) }
        @JavascriptInterface fun requestOverlay() = runOnUiThread { startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))) }
        @JavascriptInterface fun startOverlay() = runOnUiThread {
            if (Settings.canDrawOverlays(this@MainActivity)) {
                if (Build.VERSION.SDK_INT >= 33) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
                startForegroundService(Intent(this@MainActivity, OverlayService::class.java))
            }
        }
        /** Karakter keluar dari aplikasi: nyalakan overlay, lalu aplikasi pindah ke belakang. */
        @JavascriptInterface fun popOut() = runOnUiThread {
            if (Settings.canDrawOverlays(this@MainActivity)) {
                startForegroundService(Intent(this@MainActivity, OverlayService::class.java))
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), OUT) else moveTaskToBack(true)
            }
        }
        @JavascriptInterface fun stopOverlay() = runOnUiThread { stopService(Intent(this@MainActivity, OverlayService::class.java)) }
    }

    override fun onCreate(s: Bundle?) {
        super.onCreate(s)
        web = Web.create(this, "index.html", Bridge(), ::rendererGone)
        val root = FrameLayout(this).apply { addView(web) }
        // targetSdk 35 menggambar sampai tepi layar: beri jarak untuk bilah sistem dan keyboard
        root.setOnApplyWindowInsetsListener { v, i ->
            if (Build.VERSION.SDK_INT >= 30) { val b = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime()); v.setPadding(b.left, b.top, b.right, b.bottom); WindowInsets.CONSUMED } else i
        }
        setContentView(root)
        Phone.attach(this, this) { web.evaluateJavascript("window.__clawdPhone&&__clawdPhone()", null) }
        if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(0) { back() }
    }
    private fun back() { if (web.canGoBack()) web.goBack() else moveTaskToBack(true) }
    @Deprecated("Untuk Android 12 ke bawah") override fun onBackPressed() = back()

    override fun onRequestPermissionsResult(code: Int, p: Array<out String>, r: IntArray) { super.onRequestPermissionsResult(code, p, r); if (code == OUT) moveTaskToBack(true) }
    override fun onResume() { super.onResume(); visible = true; web.onResume(); web.evaluateJavascript("window.__clawdPause&&__clawdPause(false);window.__clawdResume&&__clawdResume()", null); OverlayService.instance?.show(false) }
    // Loop animasi dan timer berhenti saat aplikasi tidak terlihat; karakter melayang (bila aktif) mengambil alih.
    override fun onPause() { visible = false; web.evaluateJavascript("window.__clawdPause&&__clawdPause(true)", null); web.onPause(); OverlayService.instance?.show(true); super.onPause() }
    override fun onDestroy() { Phone.detach(this, this); (web.parent as? FrameLayout)?.removeView(web); web.destroy(); super.onDestroy() }
}
