package app.clawdcompanion

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.os.Process

/** Mengenali apakah aplikasi Claude sedang di depan, lewat izin resmi Akses penggunaan. Hanya aplikasi terakhir yang diingat; tidak ada yang disimpan. */
class ClaudeWatch(private val c: Context) {
    companion object {
        const val PACKAGE = "com.anthropic.claude"
        @Suppress("DEPRECATION")
        fun allowed(c: Context) = c.getSystemService(AppOpsManager::class.java).checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.packageName) == AppOpsManager.MODE_ALLOWED
        /** Aplikasi yang terakhir tampil dari daftar kejadian berurutan (tipe, paket). */
        fun latest(prev: String?, events: Sequence<Pair<Int, String?>>): String? = events.filter { it.first == RESUMED }.lastOrNull()?.second ?: prev
        private const val RESUMED = 1 // UsageEvents.Event.ACTIVITY_RESUMED / MOVE_TO_FOREGROUND
    }
    private var front: String? = null
    private var since = 0L
    fun reset() { front = null; since = 0 }
    fun open(): Boolean {
        if (!allowed(c)) { reset(); return false }
        val now = System.currentTimeMillis(); val from = if (since == 0L) now - 600_000 else since - 1000; since = now
        val q = c.getSystemService(UsageStatsManager::class.java).queryEvents(from, now) ?: return false; val e = UsageEvents.Event()
        front = latest(front, generateSequence { if (q.getNextEvent(e)) e.eventType to e.packageName else null })
        return front == PACKAGE
    }
}
