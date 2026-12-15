package org.fortressofmuslim.core

import kotlinx.serialization.json.Json

/** Reads a file of the shared content by its path under pwa-website/data, e.g. "quran/surah-1.json". */
fun interface ContentSource {
    fun read(path: String): String
}

/**
 * All of the bundled content, loaded lazily. Surah and word files are read on first use and kept,
 * so opening Al-Baqarah twice parses it once.
 */
class Content(private val source: ContentSource) {
    val json = Json { ignoreUnknownKeys = true; isLenient = true }

    val duas: List<Dua> by lazy {
        json.decodeFromString(DuaFile.serializer(), source.read("duas.json")).entries.sortedBy { it.sequence }
    }
    val duaAudio: DuaAudioMap by lazy { json.decodeFromString(DuaAudioMap.serializer(), source.read("dua-audio.json")) }
    val hijriEvents: List<HijriEvent> by lazy {
        json.decodeFromString(HijriEventsFile.serializer(), source.read("hijri-events.json")).events
    }
    val quranIndex: QuranIndex by lazy { json.decodeFromString(QuranIndex.serializer(), source.read("quran/index.json")) }
    val juz: List<Juz> by lazy { json.decodeFromString(JuzFile.serializer(), source.read("quran/juz.json")).juz }

    private val surahs = HashMap<Int, Surah>()
    private val words = HashMap<Int, SurahWords>()

    fun surah(number: Int): Surah = synchronized(surahs) {
        surahs.getOrPut(number) { json.decodeFromString(Surah.serializer(), source.read("quran/surah-$number.json")) }
    }

    fun words(number: Int): SurahWords = synchronized(words) {
        words.getOrPut(number) { json.decodeFromString(SurahWords.serializer(), source.read("quran/words-$number.json")) }
    }

    fun dua(id: Int): Dua? = duas.firstOrNull { it.id == id }

    fun surahInfo(number: Int): SurahInfo? = quranIndex.surahs.getOrNull(number - 1)

    /** The recordings for one part of a dua (0-based part index), or none. */
    fun duaTracks(uid: String, partIndex: Int): List<DuaTrack> =
        duaAudio.readings[uid]?.get((partIndex + 1).toString()).orEmpty()

    /** Which juz an ayah is in. */
    fun juzOf(surah: Int, ayah: Int): Int = juz.firstOrNull { j ->
        j.surahs.any { it.surah == surah && ayah in it.from..it.to }
    }?.number ?: 1
}
