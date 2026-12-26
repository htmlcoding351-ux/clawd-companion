package app.clawdcompanion

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Handler
import android.os.Looper
import org.json.JSONArray
import org.json.JSONObject

/** Kapan perlu mengingatkan: sekali di batas pilihan pengguna, lalu sekali lagi di 10% dan 5%. Mengecas mengulang dari awal. */
class LowBattery {
    private var last = 101
    fun check(pct: Int, charging: Boolean, at: Int): Boolean {
        if (charging) { last = 101; return false }
        val level = listOf(at, 10, 5).filter { pct <= it }.minOrNull() ?: return false
        if (level >= last) return false
        last = level; return true
    }
}

/** Kabar ponsel yang dibagi aplikasi, karakter melayang, dan layar kunci. Hanya di memori; tidak ada yang disimpan atau dikirim. */
object Phone {
    data class Opts(val battery: Boolean, val lowAt: Int, val whatsapp: Boolean, val waName: Boolean, val lock: Boolean)
    fun opts(json: String?): Opts {
        val p = try { JSONObject(json ?: "{}").optJSONObject("settings")?.optJSONObject("phone") } catch (_: Exception) { null } ?: JSONObject()
        return Opts(p.optBoolean("battery", true), p.optInt("lowAt", 20).coerceIn(10, 50), p.optBoolean("whatsapp"), p.optBoolean("waName"), p.optBoolean("lock"))
    }
    fun opts(c: Context) = opts(Store.load(c, "config"))

    private val main = Handler(Looper.getMainLooper())
    private val listeners = LinkedHashMap<Any, () -> Unit>()
    private val events = LinkedHashSet<String>()
    private val low = LowBattery()
    var pct = -1; private set
    private var charging = false; private var full = false; private var wa = 0; private var name = ""

    private val receiver = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) = battery(c, i) }
    /** Dipanggil di thread utama. Penerima baterai hidup hanya selama ada yang memakai. */
    fun attach(c: Context, key: Any, f: () -> Unit) { val first = listeners.isEmpty(); listeners[key] = f; if (first) c.applicationContext.registerReceiver(receiver, IntentFilter(Intent.ACTION_BATTERY_CHANGED)) }
    fun detach(c: Context, key: Any) { if (listeners.remove(key) != null && listeners.isEmpty()) c.applicationContext.unregisterReceiver(receiver) }
    private fun tell() = listeners.values.toList().forEach { it() }

    private fun battery(c: Context, i: Intent) {
        val level = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1); val scale = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100); if (level < 0 || scale <= 0) return
        val p = level * 100 / scale; val on = i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0; val f = on && p >= 100; val known = pct >= 0
        if (known && p == pct && on == charging) return
        val o = opts(c)
        synchronized(events) {
            if (on && !charging && known) { events += "charging" }
            if (f && !full && known) { events -= "charging"; events += "full" }
            if (on) events -= "low" else { events -= "charging"; events -= "full" }
            if (o.battery && low.check(p, on, o.lowAt)) { events += "low"; remind(c, p) } else if (on) low.check(p, true, o.lowAt)
            pct = p; charging = on; full = f
        }
        if (on) c.getSystemService(NotificationManager::class.java).cancel(LOW_ID)
        tell()
    }
    private const val LOW_ID = 2
    private fun remind(c: Context, p: Int) {
        val nm = c.getSystemService(NotificationManager::class.java); nm.createNotificationChannel(NotificationChannel("reminder", c.getString(R.string.reminder_channel), NotificationManager.IMPORTANCE_HIGH))
        nm.notify(LOW_ID, Notification.Builder(c, "reminder").setSmallIcon(R.drawable.ic_stat).setContentTitle(c.getString(R.string.low_title, p)).setContentText(c.getString(R.string.low_text)).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)).build())
    }

    /** Dari WaListener. sender kosong bila pengguna tidak mengizinkan nama. */
    fun whatsapp(count: Int, fresh: Boolean, sender: String) { main.post { synchronized(events) { wa = count; if (fresh) { events += "wa"; name = sender } else if (count == 0) { events -= "wa"; name = "" } }; tell() } }

    /** Diambil halaman yang sedang tampil; kejadian lalu dihapus supaya tidak diulang. Nama tidak pernah diberikan ke layar kunci. */
    fun pull(c: Context, locked: Boolean = false): String {
        val o = opts(c)
        return synchronized(events) {
            val e = events.filter { if (it == "wa") o.whatsapp else o.battery }; events.clear()
            JSONObject().put("pct", if (pct >= 0) pct else JSONObject.NULL).put("charging", charging).put("wa", if (o.whatsapp) wa else 0).put("name", if (o.waName && !locked) name else "").put("events", JSONArray(e)).toString()
        }
    }
}
