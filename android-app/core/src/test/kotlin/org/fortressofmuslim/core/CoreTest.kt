package org.fortressofmuslim.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class CoreTest {
    @Test fun tajweedParsing() {
        val runs = Tajweed.parse("بِسْمِ <tajweed class=ham_wasl>ٱ</tajweed>للَّهِ <span class=end>١</span>")
        assertEquals(listOf(TajweedRun("بِسْمِ ", null), TajweedRun("ٱ", "ham_wasl"), TajweedRun("للَّهِ", null)), runs)
    }

    @Test fun audioAddressesMatchThePwa() {
        assertEquals("https://media.fortressofmuslim.org/quran/Alafasy_128kbps/002255.mp3", QuranAudio.ayahUrl("Alafasy_128kbps", 2, 255))
        assertEquals("https://everyayah.com/data/Alafasy_128kbps/002255.mp3", QuranAudio.ayahUrl("Alafasy_128kbps", 2, 255, "external"))
        assertEquals("https://media.fortressofmuslim.org/quran/wbw/001_001_002.mp3", QuranAudio.wordUrl(1, 1, 2))
        assertEquals("https://audio.qurancdn.com/wbw/001_001_002.mp3", QuranAudio.wordUrl(1, 1, 2, "external"))
    }

    @Test fun arabicNumerals() = assertEquals("١٢٣", arabicNumber(123))

    @Test fun search() {
        assertEquals("cafe", Search.normalize("  Café "))
        val surahs = listOf(SurahInfo(18, "الكهف", "Al-Kahf", "The Cave", "makkah", 110), SurahInfo(36, "يس", "Ya-Sin", "Ya Sin", "makkah", 83))
        assertEquals(18, Search.surahs(surahs, "kahf").single().number)
        assertEquals(36, Search.surahs(surahs, "36").single().number)
    }

    @Test fun hijriRegions() {
        assertEquals("south-asia", HijriRegions.regionFor(17.385, 78.4867, null)?.first?.id) // Hyderabad
        assertEquals("arabia", HijriRegions.regionFor(21.4225, 39.8262, null)?.first?.id)
        assertEquals(null, HijriRegions.regionFor(51.5, -0.12, null))
        assertEquals("India", HijriRegions.regionFor(null, null, "Asia/Kolkata")?.second)
        assertEquals(-1, HijriRegions.resolve(null, null, null, "Asia/Karachi").days)
        assertEquals(1, HijriRegions.resolve(1, null, null, "Asia/Karachi").days)
        assertEquals(0, HijriRegions.resolve(null, null, null, "Europe/London").days)
    }

    @Test fun playlistStartsWithBismillah() {
        val surah = Surah(2, "", "", "", "", 3, true, emptyList())
        assertEquals(listOf(0, 1, 2, 3), QuranAudio.playlist(surah))
        assertEquals(listOf(2, 3), QuranAudio.playlist(surah, 2))
        assertTrue(QuranAudio.playlist(surah.copy(bismillahPre = false)).first() == 1)
    }
}
