package app.clawdcompanion

import android.annotation.SuppressLint
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.Icon
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONObject
import java.util.Locale

/** Karakter di atas aplikasi lain, masing-masing dalam jendela kecil sendiri. Jendela pertama menjalankan engine. Tidak membaca layar; sentuhan di luar jendela diteruskan ke aplikasi di bawahnya. */
class OverlayService : Service() {
    companion object { @Volatile var running = false; var instance: OverlayService? = null; private const val STOP = "app.clawdcompanion.STOP"; private const val W = 170; private const val H = 170; private const val MAX = 3 }
    private lateinit var wm: WindowManager
    private class Pet(val web: WebView, val lp: WindowManager.LayoutParams)
    private val pets = mutableListOf<Pet>()
    private val web get() = pets.firstOrNull()?.web
    private val d get() = resources.displayMetrics.density
    private var shown = false; private var screenOn = true; private var locked = false
    private val km by lazy { getSystemService(KeyguardManager::class.java) }
    private val screen = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) {
        screenOn = i.action != Intent.ACTION_SCREEN_OFF; locked = i.action != Intent.ACTION_USER_PRESENT && km.isKeyguardLocked
        if (!screenOn) lockScreen(); sync()
    } }
    /** Disiapkan saat layar mati agar sudah ada ketika layar menyala. Tidak saat menelepon (layar mati karena sensor jarak). */
    private fun lockScreen() {
        if (!Phone.opts(this).lock || !Settings.canDrawOverlays(this) || getSystemService(AudioManager::class.java).mode != AudioManager.MODE_NORMAL) return
        startActivity(Intent(this, LockActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION))
    }


    private val claude by lazy { ClaudeWatch(this) }
    private val timer = Handler(Looper.getMainLooper())
    private var watching = false; private var sent = false
    private val poll = object : Runnable { override fun run() { val on = claude.open(); if (on != sent) { sent = on; web?.evaluateJavascript("window.__clawdPresence&&__clawdPresence(${if (on) "'app'" else "null"})", null) }; timer.postDelayed(this, 3000) } }
    /** Pemeriksaan berjalan hanya bila dinyalakan pengguna dan karakter sedang tampil. */
    private fun schedule(on: Boolean) { timer.removeCallbacks(poll); if (on && running) timer.post(poll) }

    /** Bridge berjalan di thread WebView; semua perubahan jendela dipindah ke thread utama. */
    inner class Bridge(private val i: Int) {
        @JavascriptInterface fun count(n: Int) { if (i == 0) timer.post { resize(n.coerceIn(1, MAX)) } }
        @JavascriptInterface fun watchClaude(on: Boolean) { timer.post { watching = on; sent = false; claude.reset(); schedule(on && shown && screenOn && !locked) } }
        @JavascriptInterface fun load(doc: String?): String? = Store.load(this@OverlayService, doc)
        /** Overlay tidak menulis: aplikasi utama adalah satu-satunya penulis data. */
        @JavascriptInterface fun save(doc: String?, json: String?) = Unit
        @JavascriptInterface fun phone(): String = Phone.pull(this@OverlayService)
        @JavascriptInterface fun screen(): String { val (w, h) = size(); return "[${(w / d).toInt()},${(h / d).toInt()}]" }
        @JavascriptInterface fun move(x: Int, y: Int) { timer.post { place(i, x, y) } }
        @JavascriptInterface fun openApp() { timer.post { startActivity(Intent(this@OverlayService, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
    }
    @Suppress("DEPRECATION")
    private fun size(): Pair<Int, Int> = if (Build.VERSION.SDK_INT >= 30) { val m = wm.maximumWindowMetrics; val i = m.windowInsets.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars()); m.bounds.width() to m.bounds.height() - i.bottom } else { val m = android.util.DisplayMetrics(); wm.defaultDisplay.getMetrics(m); m.widthPixels to m.heightPixels }
    private fun place(i: Int, x: Int, y: Int) { val p = pets.getOrNull(i) ?: return; p.lp.x = (x * d).toInt(); p.lp.y = (y * d).toInt(); if (p.web.isAttachedToWindow) wm.updateViewLayout(p.web, p.lp) }

    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        if (i?.action == STOP) { stopSelf(); return START_NOT_STICKY }
        notification(); if (!Settings.canDrawOverlays(this)) { stopSelf(); return START_NOT_STICKY }
        if (pets.isEmpty()) attach()
        return START_NOT_STICKY
    }
    private var noted = -1
    private fun notification() {
        val nm = getSystemService(NotificationManager::class.java); nm.createNotificationChannel(NotificationChannel("overlay", getString(R.string.overlay_channel), NotificationManager.IMPORTANCE_LOW))
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getService(this, 1, Intent(this, OverlayService::class.java).setAction(STOP), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(this, "overlay").setSmallIcon(R.drawable.ic_stat).setContentTitle(getString(R.string.overlay_title, getString(R.string.app_name))).setContentText(if (Phone.pct >= 0 && Phone.opts(this).battery) getString(R.string.overlay_battery, Phone.pct) else getString(R.string.overlay_text)).setOnlyAlertOnce(true).setContentIntent(open).setOngoing(true)
            .addAction(Notification.Action.Builder(Icon.createWithResource(this, R.drawable.ic_stat), getString(R.string.overlay_stop), stop).build()).build()
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE) else startForeground(1, n)
    }
    private fun attach() {
        running = true; instance = this; wm = getSystemService(WindowManager::class.java); shown = !MainActivity.visible
        registerReceiver(screen, IntentFilter(Intent.ACTION_SCREEN_OFF).apply { addAction(Intent.ACTION_SCREEN_ON); addAction(Intent.ACTION_USER_PRESENT) })
        Phone.attach(this, this) { web?.evaluateJavascript("window.__clawdPhone&&__clawdPhone()", null); if (noted != Phone.pct) { noted = Phone.pct; notification() } }
        resize(1)
    }
    private fun resize(n: Int) {
        if (!running) return
        while (pets.size > n) remove(pets.removeAt(pets.lastIndex))
        while (pets.size < n) pets += add(pets.size)
        sync()
    }
    private fun remove(p: Pet) { wm.removeView(p.web); p.web.destroy() }
    @SuppressLint("ClickableViewAccessibility")
    private fun add(i: Int): Pet {
        val lp = WindowManager.LayoutParams((W * d).toInt(), (H * d).toInt(), WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT).apply { gravity = Gravity.TOP or Gravity.START; x = -10_000 }
        val web = Web.create(this, "pet.html?i=$i", Bridge(i), ::stopSelf)
        val drag = Drag { t, x, y -> web.evaluateJavascript(String.format(Locale.US, "window.__clawdPointer&&__clawdPointer(%s,%.1f,%.1f)", JSONObject.quote(t), x, y), null) }
        web.setBackgroundColor(Color.TRANSPARENT); web.visibility = View.GONE
        web.setOnTouchListener { _, e -> val x = e.rawX / d; val y = e.rawY / d; when (e.actionMasked) { MotionEvent.ACTION_DOWN -> drag.down(x, y); MotionEvent.ACTION_MOVE -> drag.move(x, y); MotionEvent.ACTION_UP -> drag.up(x, y); MotionEvent.ACTION_CANCEL -> drag.cancel() }; true }
        wm.addView(web, lp); return Pet(web, lp)
    }
    /** Tampil hanya saat aplikasi utama tidak di depan dan layar menyala. */
    fun show(on: Boolean) { val fresh = on && !shown; shown = on; if (fresh) pets.forEach { it.web.evaluateJavascript("window.__clawdReload&&__clawdReload()", null) }; sync() }
    private fun sync() { val on = shown && screenOn && !locked; schedule(on && watching); pets.forEach { val v = it.web; v.visibility = if (on) View.VISIBLE else View.GONE; if (on) v.onResume() else v.onPause(); v.evaluateJavascript("window.__clawdPause&&__clawdPause(${!on})", null) } }
    override fun onDestroy() { schedule(false); if (running) { running = false; Phone.detach(this, this); unregisterReceiver(screen); pets.forEach(::remove); pets.clear() }; instance = null; super.onDestroy() }
}
