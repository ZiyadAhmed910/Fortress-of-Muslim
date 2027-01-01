package org.fortressofmuslim.core

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

// The shapes of the JSON the PWA ships in pwa-website/data. Both apps read the same files, so these
// mirror them field for field; anything the Android app doesn't use is simply ignored on decode.

@Serializable
data class DuaFile(
    val schemaVersion: Int,
    val count: Int,
    val entries: List<Dua>,
)

@Serializable
data class Dua(
    val id: Int,
    val uid: String,
    val title: String,
    val titleArabic: String = "",
    val sequence: Int = id,
    val categories: List<String> = emptyList(),
    val moods: List<String> = emptyList(),
    val tags: List<String> = emptyList(),
    val parts: List<List<DuaSegment>> = emptyList(),
    val canonicalUrl: String? = null,
    /** What each part is: supplication, framed, instruction or virtue (docs/dua-data.md). */
    val partRoles: List<String> = emptyList(),
)

@Serializable
data class DuaSegment(
    val kind: String,
    val text: String,
    /** The same in Arabic, for a piece that explains rather than one that is recited. */
    val arabic: String? = null,
    /** What a note or a reward is called, when not "Note" or "The reward". */
    val label: String? = null,
    /** How many times, for a count. */
    val times: Int? = null,
    /** Where a link leads: a surah, from an ayah, or another chapter of duas. */
    val surah: Int? = null,
    val from: Int? = null,
    val dua: Int? = null,
)

@Serializable
data class DuaAudioMap(
    val version: Int,
    val base: String,
    val reciter: String = "",
    /** uid -> part number (1-based, as a string) -> one or more recordings. */
    val readings: Map<String, Map<String, List<DuaTrack>>> = emptyMap(),
)

@Serializable
data class DuaTrack(val path: String, val seconds: Int = 0, val bytes: Long = 0, val label: String? = null)

@Serializable
data class HijriEventsFile(val events: List<HijriEvent>)

@Serializable
data class HijriEvent(val key: String, val name: String, val month: Int, val day: Int)

@Serializable
data class QuranIndex(
    val totalSurahs: Int,
    val totalAyahs: Int,
    val surahs: List<SurahInfo>,
)

@Serializable
data class SurahInfo(
    val number: Int,
    val nameArabic: String,
    val nameSimple: String,
    val nameEnglish: String,
    val revelationPlace: String,
    val ayahCount: Int,
)

@Serializable
data class Surah(
    val number: Int,
    val nameArabic: String,
    val nameSimple: String,
    val nameEnglish: String,
    val revelationPlace: String,
    val ayahCount: Int,
    /** Whether a separate Bismillah opens the surah (false for Al-Fatihah and At-Tawbah). */
    val bismillahPre: Boolean,
    val ayahs: List<Ayah>,
)

@Serializable
data class Ayah(
    val n: Int,
    /** Plain Arabic text (Tanzil). */
    val ar: String,
    /** Arabic with inline tajweed tags and the end-of-ayah marker. */
    val tj: String,
    /** Saheeh International translation. */
    val en: String,
    /** Present on the 14 sajdah verses: the number of that sajdah. */
    val sajdah: Int? = null,
)

@Serializable
data class JuzFile(val totalJuz: Int, val totalAyahs: Int, val juz: List<Juz>)

@Serializable
data class Juz(
    val number: Int,
    val start: AyahRef,
    val end: AyahRef,
    val ayahCount: Int,
    val surahs: List<JuzSurahRange>,
)

@Serializable
data class AyahRef(val surah: Int, val ayah: Int)

@Serializable
data class JuzSurahRange(val surah: Int, val from: Int, val to: Int)

/** words-N.json: per ayah, a list of [arabic word, English gloss] pairs, in recitation order. */
@Serializable
data class SurahWords(val number: Int, val ayahs: List<List<List<String>>>) {
    fun wordsOf(ayah: Int): List<Word> = ayahs.getOrNull(ayah - 1).orEmpty().mapIndexed { index, pair ->
        Word(position = index + 1, arabic = pair.getOrElse(0) { "" }, gloss = pair.getOrElse(1) { "" })
    }
}

data class Word(val position: Int, val arabic: String, val gloss: String)

@Serializable
data class AppConfig(@SerialName("audioSource") val audioSource: String = "own")
