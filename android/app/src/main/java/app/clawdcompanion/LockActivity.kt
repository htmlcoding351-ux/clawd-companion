package app.clawdcompanion

import android.app.Activity
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.FrameLayout

/** Tampilan di atas layar kunci bawaan. Tidak membuka atau melemahkan kunci: membuka selalu lewat sistem (PIN, pola, sidik jari). Tombol kembali menampilkan layar kunci biasa. */
class LockActivity : Activity() {
    private lateinit var web: WebView
    private val km by lazy { getSystemService(KeyguardManager::class.java) }
    private val gone = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { if (i.action == Intent.ACTION_USER_PRESENT || !km.isKeyguardLocked) finish() } }

    inner class Bridge {
        @JavascriptInterface fun load(doc: String?): String? = if (doc == "ai") null else Store.load(this@LockActivity, doc)
        @JavascriptInterface fun save(doc: String?, json: String?) = Unit
        @JavascriptInterface fun phone(): String = Phone.pull(this@LockActivity, true)
        @JavascriptInterface fun close() = runOnUiThread { finish() }
        @JavascriptInterface fun unlock() = runOnUiThread { km.requestDismissKeyguard(this@LockActivity, object : KeyguardManager.KeyguardDismissCallback() { override fun onDismissSucceeded() = finish() }) }
    }
    @Suppress("DEPRECATION")
    override fun onCreate(s: Bundle?) {
        super.onCreate(s)
        if (Build.VERSION.SDK_INT >= 27) setShowWhenLocked(true) else window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED)
        if (Build.VERSION.SDK_INT >= 30) window.setDecorFitsSystemWindows(false)
        web = Web.create(this, "lock.html", Bridge(), ::finish); web.setBackgroundColor(0); setContentView(FrameLayout(this).apply { addView(web) })
        registerReceiver(gone, IntentFilter(Intent.ACTION_USER_PRESENT).apply { addAction(Intent.ACTION_SCREEN_ON) })
        Phone.attach(this, this) { web.evaluateJavascript("window.__clawdPhone&&__clawdPhone()", null) }
    }
    override fun onResume() { super.onResume(); if (getSystemService(PowerManager::class.java).isInteractive && !km.isKeyguardLocked) { finish(); return }; web.onResume(); web.evaluateJavascript("window.__clawdPause&&__clawdPause(false)", null) }
    override fun onPause() { web.evaluateJavascript("window.__clawdPause&&__clawdPause(true)", null); web.onPause(); super.onPause() }
    override fun onDestroy() { Phone.detach(this, this); unregisterReceiver(gone); (web.parent as? FrameLayout)?.removeView(web); web.destroy(); super.onDestroy() }
}
