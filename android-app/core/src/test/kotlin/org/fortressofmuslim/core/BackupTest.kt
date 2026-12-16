package org.fortressofmuslim.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

class BackupTest {
    private val sample = """
        {"kind":"fortress-of-muslim-user-data","version":"0.51.0","favourites":["dua-001","dua-010"],
         "settings":{"darkMode":true,"calculationMethod":"isna","asrMethod":"hanafi","highLatitudeRule":"seventh",
           "manualLatitude":51.5,"manualLongitude":-0.12,"remindersEnabled":true,"morningAdhkarEnabled":false},
         "tasbih":{"presets":[],"activePresetId":"subhanallah","totalLifetimeCount":420},
         "quran":{"favouriteSurahs":[18,36,999],"favouriteAyahs":[{"k":"2:255","p":"Allah"},"1:1","bad"],
           "lastRead":{"surah":18,"ayah":10},"tajweed":false},
         "quranAudio":{"reciter":"Husary_128kbps","repeat":"ayah","wordMode":true,"autoScroll":false}}
    """.trimIndent()

    @Test fun readsPwaBackup() {
        val b = Backup.parse(sample)
        assertEquals(listOf("dua-001", "dua-010"), b.favouriteDuaUids)
        assertEquals("isna", b.method)
        assertEquals("hanafi", b.asr)
        assertEquals("seventh", b.highLatitude)
        assertEquals(51.5, b.latitude!!, 0.0)
        assertEquals(listOf(18, 36), b.favouriteSurahs)
        assertEquals(listOf("2:255", "1:1"), b.favouriteAyahs)
        assertEquals(18 to 10, b.lastRead)
        assertEquals("Husary_128kbps", b.reciter)
        assertEquals(420L, b.tasbihLifetime)
        assertEquals(false, b.morningAdhkar)
        assertNull(b.eveningAdhkar)
    }

    @Test fun rejectsOtherFiles() {
        assertThrows(BackupException::class.java) { Backup.parse("""{"kind":"something-else"}""") }
        assertThrows(BackupException::class.java) { Backup.parse("not json") }
    }

    @Test fun rangeSteps() {
        val spec = RangeSpec(from = 3, to = 4, perAyah = 2, rounds = 2)
        assertEquals(listOf(3, 3, 4, 4, 3, 3, 4, 4), spec.sequence())
        assertEquals(listOf(5, 6), RangeSpec(5, 6, 1, 0).sequence())
    }
}
