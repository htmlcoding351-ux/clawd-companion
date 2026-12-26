package app.clawdcompanion

import org.junit.Assert.*
import org.junit.Test

class UnitTest {
    private fun rec(f: (Drag) -> Unit) = mutableListOf<String>().also { l -> f(Drag { t, x, y -> l += "$t:${x.toInt()},${y.toInt()}" }) }
    @Test fun ketukan() = assertEquals(listOf("tap:12,11"), rec { it.down(10f, 10f); it.move(12f, 11f); it.up(12f, 11f) })
    @Test fun seretanMulaiDariTitikAwal() = assertEquals(listOf("grab:10,10", "move:30,10", "move:60,20", "drop:60,20"), rec { it.down(10f, 10f); it.move(30f, 10f); it.move(60f, 20f); it.up(60f, 20f) })
    @Test fun batalMenjatuhkanKarakter() = assertEquals(listOf("grab:0,0", "move:40,0", "drop:0,0"), rec { it.down(0f, 0f); it.move(40f, 0f); it.cancel(); it.up(1f, 1f) })
    @Test fun dokumenDibatasi() { assertTrue(Store.valid("config")); assertFalse(Store.valid("../x")); assertFalse(Store.valid(null)); assertFalse(Store.valid("config", "x".repeat(5_000_000))) }
    @Test fun aplikasiTerdepan() {
        assertEquals("b", ClaudeWatch.latest("x", sequenceOf(1 to "a", 2 to "a", 1 to "b", 2 to "a")))
        assertEquals("x", ClaudeWatch.latest("x", sequenceOf(2 to "a"))); assertNull(ClaudeWatch.latest(null, emptySequence()))
    }
    @Test fun hanyaAsetLokal() { assertTrue(Web.allowed("appassets.androidplatform.net")); assertFalse(Web.allowed("example.com")); assertFalse(Web.allowed(null)) }
    @Test fun pengingatBaterai() {
        val b = LowBattery(); val hits = (30 downTo 1).filter { b.check(it, false, 20) }; assertEquals(listOf(20, 10, 5), hits)
        assertFalse(b.check(4, false, 20)); assertFalse(b.check(4, true, 20)); assertTrue(b.check(4, false, 20)); assertFalse(b.check(4, false, 20))
        assertTrue(LowBattery().check(15, false, 20)); assertFalse(LowBattery().check(21, false, 20))
    }
    @Test fun hanyaChatWhatsApp() {
        assertTrue(WaListener.isChat("com.whatsapp", true, "msg")); assertTrue(WaListener.isChat("com.whatsapp.w4b", true, null)); assertFalse(WaListener.isChat("com.bank", true, "msg")); assertFalse(WaListener.isChat(null, true, null))
        assertFalse(WaListener.isChat("com.whatsapp", false, "msg")); assertFalse(WaListener.isChat("com.whatsapp", true, "call"))
        assertEquals(0, WaListener.count(emptyList())); assertEquals(1, WaListener.count(listOf(true))); assertEquals(2, WaListener.count(listOf(true, false, false)))
    }
}
