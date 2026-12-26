package app.clawdcompanion

import android.app.Notification
import android.content.Context
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/** Menghitung chat WhatsApp yang belum dibuka. Notifikasi aplikasi lain langsung diabaikan; isi pesan tidak pernah dibaca. */
class WaListener : NotificationListenerService() {
    companion object {
        private val APPS = setOf("com.whatsapp", "com.whatsapp.w4b")
        private val OTHER = setOf(Notification.CATEGORY_CALL, Notification.CATEGORY_SERVICE, Notification.CATEGORY_PROGRESS, Notification.CATEGORY_TRANSPORT)
        /** Pesan, bukan panggilan, pencadangan, atau pemberitahuan tetap. */
        fun isChat(pkg: String?, clearable: Boolean, category: String?) = pkg in APPS && clearable && category !in OTHER
        /** Notifikasi ringkasan grup tidak dihitung, kecuali hanya itu yang ada. */
        fun count(summaries: List<Boolean>) = summaries.count { !it }.let { if (it == 0 && summaries.isNotEmpty()) 1 else it }
        fun allowed(c: Context) = Settings.Secure.getString(c.contentResolver, "enabled_notification_listeners").orEmpty().split(':').any { it.startsWith(c.packageName + "/") }
    }
    private var last = 0L
    private fun chat(s: StatusBarNotification) = isChat(s.packageName, s.isClearable, s.notification.category)
    private fun summary(s: StatusBarNotification) = s.notification.flags and Notification.FLAG_GROUP_SUMMARY != 0
    private fun chats() = try { activeNotifications.orEmpty().filter(::chat) } catch (_: SecurityException) { emptyList() }
    private fun send(fresh: Boolean, name: String = "") = Phone.whatsapp(count(chats().map(::summary)), fresh, name)

    override fun onListenerConnected() { last = System.currentTimeMillis(); if (Phone.opts(this).whatsapp) send(false) }
    override fun onNotificationPosted(s: StatusBarNotification) {
        if (!chat(s)) return
        val o = Phone.opts(this); if (!o.whatsapp) return
        // WhatsApp memasang ulang notifikasi lama; hanya yang waktunya lebih baru dianggap pesan baru
        val at = maxOf(s.notification.`when`, 0L); val fresh = at > last && (!summary(s) || chats().all(::summary)); if (fresh) last = at
        send(fresh, if (fresh && o.waName) s.notification.extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty().take(40) else "")
    }
    override fun onNotificationRemoved(s: StatusBarNotification) { if (chat(s) && Phone.opts(this).whatsapp) send(false) }
}
