package app.clawdcompanion

import android.content.Context

/** Penyimpanan lokal bersama untuk aktivitas dan overlay. commit() agar data aman walau proses dimatikan. */
object Store {
    private val docs = setOf("config", "runtime", "ai")
    private const val MAX = 4 * 1024 * 1024
    fun valid(doc: String?, json: String? = null) = doc in docs && (json == null || json.length <= MAX)
    private fun prefs(c: Context) = c.applicationContext.getSharedPreferences("clawd", Context.MODE_PRIVATE)
    fun load(c: Context, doc: String?): String? = if (valid(doc)) prefs(c).getString(doc, null) else null
    fun save(c: Context, doc: String?, json: String?) { if (json != null && valid(doc, json)) prefs(c).edit().putString(doc, json).commit() }
}
