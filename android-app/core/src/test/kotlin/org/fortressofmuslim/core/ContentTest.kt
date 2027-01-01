package org.fortressofmuslim.core

import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/** Reads the real files in pwa-website/data, the ones the app bundles. */
class ContentTest {
    private val dataDir = File(System.getProperty("pwaData") ?: "../../pwa-website/data")
    private val content = Content { path -> File(dataDir, path).readText() }

    @Test fun duasLoad() {
        assertEquals(132, content.duas.size)
        assertTrue(content.duas.all { it.parts.isNotEmpty() && it.title.isNotBlank() })
        assertTrue(content.duas.flatMap { it.parts.flatten() }.any { it.kind == "arabic" })
    }

    /** Nobody types vowel marks: the searches in pwa-website/test/dua-search.test.js. */
    @Test fun duasAreFoundInPlainArabic() {
        fun find(query: String) = content.duas.filter { Search.matches(Search.duaText(it), Search.normalize(query)) }.map { it.id }
        val searches = listOf(
            "أستخيرك" to 26, "آمنت بالله" to 40, "رب اغفر لي" to 20, "الملك القدوس" to 33,
            "لا حول ولا قوة إلا بالله" to 10, "سبحان الله" to 130, "audhu billah" to 40, "three times" to 16,
            "قل هو الله احد الله الصمد" to 28, "له ما في السماوات وما في الارض" to 28, "subhan allah" to 130, "prophet after the" to 23,
        )
        for ((query, chapter) in searches) assertTrue(chapter in find(query), query)
        assertEquals(find("أستخيرك"), find("استخيرك"))
        // A found dua opens at the part that has the words, and at its start when the title has them.
        fun part(id: Int, query: String) = Search.matchingPart(content.duas.first { it.id == id }, Search.normalize(query)) + 1
        assertEquals(8, part(28, "سبحان الله"))
        assertEquals(1, part(28, "before sleeping"))
        assertEquals(1, part(28, ""))
        assertEquals("له الملك وله الحمد", Search.normalize("لَهُ الْمُلْكُ، وَلَهُ الْحَمْدُ"))
    }

    @Test fun duaAudioPointsAtRealDuas() {
        val uids = content.duas.map { it.uid }.toSet()
        assertTrue(content.duaAudio.readings.keys.all { it in uids })
        val first = content.duas.first()
        assertTrue(content.duaTracks(first.uid, 0).isNotEmpty())
        assertEquals(
            "https://media.fortressofmuslim.org/duas/v1/dua-001/1.mp3",
            DuaAudio.url(content.duaAudio.base, content.duaTracks("dua-001", 0).first()),
        )
    }

    @Test fun everySurahParsesAndMatchesTheIndex() {
        assertEquals(114, content.quranIndex.surahs.size)
        var total = 0
        for (info in content.quranIndex.surahs) {
            val surah = content.surah(info.number)
            assertEquals(info.ayahCount, surah.ayahs.size, "surah ${info.number}")
            assertEquals(info.ayahCount, content.words(info.number).ayahs.size, "words ${info.number}")
            total += surah.ayahs.size
        }
        assertEquals(6236, total)
        assertEquals(14, (1..114).sumOf { n -> content.surah(n).ayahs.count { it.sajdah != null } })
        assertFalse(content.surah(1).bismillahPre)
        assertFalse(content.surah(9).bismillahPre)
        assertTrue(content.surah(2).bismillahPre)
    }

    @Test fun juzTilesTheQuran() {
        assertEquals(30, content.juz.size)
        assertEquals(6236, content.juz.sumOf { it.ayahCount })
        assertEquals(2, content.juzOf(2, 142))
        assertEquals(30, content.juzOf(114, 6))
    }

    @Test fun everyTajweedAyahParsesToItsText() {
        val rules = Tajweed.colors.keys
        for (n in 1..114) for (ayah in content.surah(n).ayahs) {
            val runs = Tajweed.parse(ayah.tj)
            assertTrue(runs.isNotEmpty())
            assertTrue(runs.none { '<' in it.text || '>' in it.text }, "$n:${ayah.n}")
            assertTrue(runs.mapNotNull { it.rule }.all { it in rules }, "$n:${ayah.n} ${runs.mapNotNull { it.rule }}")
        }
    }

    @Test fun hijriEvents() {
        assertTrue(content.hijriEvents.any { it.key == "ramadan" && it.month == 9 })
    }

    @Test
    fun `lays out every dua reading in one order`() {
        val readings = content.duas.flatMap { dua -> dua.parts.mapIndexed { i, part -> Triple("${dua.id}:${i + 1}", part, dua.partRoles[i]) } }
        assertEquals(268, readings.size)
        for ((key, part, role) in readings) {
            assertEquals("reference", part.last().kind, key)
            val kinds = DuaLayout.ordered(part, role).map { it.kind }
            if (!DuaLayout.recited(role)) assertTrue(kinds.indexOf("translation") < kinds.indexOf("arabic"), key)
            part.filter { it.kind == "link" }.forEach { assertTrue((it.surah == null) != (it.dua == null), key) }
        }
        val istikhara = content.duas.first { it.id == 26 }
        assertTrue(DuaLayout.text(istikhara.parts[0], "framed").startsWith("Jabir bin Abdullah"))
        assertTrue(DuaLayout.text(content.duas.first { it.id == 27 }.parts[8], "supplication").contains("(Say it 3 times)"))
    }
}
