package app.clawdcompanion

import android.annotation.SuppressLint
import android.content.Context
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

/** WebView yang hanya memuat aset di dalam APK. Navigasi ke luar selalu ditolak. */
object Web {
    private const val HOST = "appassets.androidplatform.net"
    fun allowed(host: String?) = host == HOST

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    fun create(c: Context, page: String, bridge: Any, onGone: () -> Unit): WebView {
        val loader = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(c)).build()
        return WebView(c).apply {
            settings.apply { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; allowFileAccess = false; allowContentAccess = false; setSupportZoom(false); textZoom = 100; setGeolocationEnabled(false) }
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? = loader.shouldInterceptRequest(r.url)
                /** Sistem bisa mematikan renderer (misalnya RAM habis). Tanpa ini seluruh aplikasi ikut tertutup. */
                override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { v.post(onGone); return true }
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = !allowed(r.url.host)
            }
            overScrollMode = WebView.OVER_SCROLL_NEVER; isLongClickable = false; isHapticFeedbackEnabled = false
            addJavascriptInterface(bridge, "Native")
            loadUrl("https://$HOST/assets/www/$page")
        }
    }
}
