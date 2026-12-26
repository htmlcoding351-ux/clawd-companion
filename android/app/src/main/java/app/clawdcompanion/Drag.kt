package app.clawdcompanion

import kotlin.math.hypot

/** Membedakan ketukan dari seretan. Koordinat layar dalam dp; murni agar bisa diuji tanpa perangkat. */
class Drag(private val slop: Float = 8f, private val send: (String, Float, Float) -> Unit) {
    private var x = 0f; private var y = 0f; private var active = false; private var held = false
    fun down(px: Float, py: Float) { x = px; y = py; active = true; held = false }
    fun move(px: Float, py: Float) {
        if (!active) return
        if (!held && hypot(px - x, py - y) > slop) { held = true; send("grab", x, y) }
        if (held) send("move", px, py)
    }
    fun up(px: Float, py: Float) { if (active) send(if (held) "drop" else "tap", px, py); active = false; held = false }
    fun cancel() { if (held) send("drop", x, y); active = false; held = false }
}
