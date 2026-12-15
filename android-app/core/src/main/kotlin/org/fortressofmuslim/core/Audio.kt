package org.fortressofmuslim.core

data class Reciter(val id: String, val name: String)

/**
 * Where recitation comes from: the same files, laid out the same way, as the PWA uses
 * (js/quran-audio.js). 'own' is the media host and the default; 'external' is everyayah.com and
 * audio.qurancdn.com. The Admin Console picks one through GET /v1/app-config.
 */
object QuranAudio {
    val reciters = listOf(
        Reciter("Alafasy_128kbps", "Mishary Rashid Alafasy"),
        Reciter("Husary_128kbps", "Mahmoud Khalil Al-Husary"),
        Reciter("Abdul_Basit_Murattal_192kbps", "Abdul Basit (Murattal)"),
        Reciter("Minshawy_Murattal_128kbps", "Mohamed Siddiq El-Minshawi"),
        Reciter("Abdurrahmaan_As-Sudais_192kbps", "Abdul Rahman Al-Sudais"),
        Reciter("Saood_ash-Shuraym_128kbps", "Saud Al-Shuraim"),
    )
    const val DEFAULT_RECITER = "Alafasy_128kbps"
    const val MEDIA_HOST = "https://media.fortressofmuslim.org"
    const val API_BASE = "https://api.fortressofmuslim.org"

    fun reciter(id: String): Reciter = reciters.firstOrNull { it.id == id } ?: reciters.first()

    private fun pad(value: Int) = value.toString().padStart(3, '0')

    fun fileName(surah: Int, ayah: Int) = "${pad(surah)}${pad(ayah)}.mp3"

    fun ayahUrl(reciter: String, surah: Int, ayah: Int, source: String = "own"): String = when (source) {
        "external" -> "https://everyayah.com/data/$reciter/${fileName(surah, ayah)}"
        else -> "$MEDIA_HOST/quran/$reciter/${fileName(surah, ayah)}"
    }

    fun wordUrl(surah: Int, ayah: Int, position: Int, source: String = "own"): String {
        val name = "${pad(surah)}_${pad(ayah)}_${pad(position)}.mp3"
        return if (source == "external") "https://audio.qurancdn.com/wbw/$name" else "$MEDIA_HOST/quran/wbw/$name"
    }

    /** The same file from the other source, for a retry when one fails. */
    fun otherSource(source: String) = if (source == "own") "external" else "own"

    /** The Bismillah, as this reciter recited it at the head of Al-Fatihah. */
    fun bismillahUrl(reciter: String, source: String = "own") = ayahUrl(reciter, 1, 1, source)

    /**
     * The items a surah plays as, in order: the Bismillah first where the surah opens with one
     * (ayah 0 stands for it), then each ayah from [fromAyah].
     */
    fun playlist(surah: Surah, fromAyah: Int = 1, toAyah: Int = surah.ayahCount, bismillah: Boolean = true): List<Int> {
        val ayahs = (fromAyah..toAyah).toList()
        return if (bismillah && surah.bismillahPre && fromAyah == 1) listOf(0) + ayahs else ayahs
    }
}

object DuaAudio {
    fun url(base: String, track: DuaTrack) = "${base.trimEnd('/')}/${track.path}"
}

/**
 * Repeating a range for learning and memorising, as the PWA's Repeat panel does: each ayah
 * [perAyah] times, the whole range [rounds] times (0 = until stopped, which plays one round on a loop).
 */
/** [pause] is the silent gap in seconds after each ayah plays, time to recite it back (0, 2 or 5). */
data class RangeSpec(val from: Int, val to: Int, val perAyah: Int, val rounds: Int, val pause: Int = 0) {
    fun sequence(): List<Int> {
        val one = (from..to).flatMap { a -> List(perAyah.coerceAtLeast(1)) { a } }
        return if (rounds <= 0) one else (1..rounds).flatMap { one }
    }

    companion object {
        val perAyahChoices = listOf(1, 2, 3, 5, 7, 10)
        val roundChoices = listOf(1, 2, 3, 5, 10, 0)
        val pauseChoices = listOf(0, 2, 5)

        fun normalise(from: Int, to: Int, ayahCount: Int): Pair<Int, Int> {
            val a = from.coerceIn(1, ayahCount)
            val b = to.coerceIn(1, ayahCount)
            return minOf(a, b) to maxOf(a, b)
        }
    }
}
