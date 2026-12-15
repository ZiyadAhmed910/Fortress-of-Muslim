package org.fortressofmuslim.app.playback

import android.content.Context
import org.fortressofmuslim.core.QuranAudio
import org.fortressofmuslim.core.Surah
import java.io.File

/**
 * Downloaded recitation lives in the app's own files directory, which Android never clears on its
 * own (unlike the PWA's browser storage): files/audio/<reciter>/SSSAAA.mp3, the same names the media
 * host uses.
 */
object AudioFiles {
    fun reciterDir(context: Context, reciter: String) = File(context.filesDir, "audio/$reciter")

    fun ayahFile(context: Context, reciter: String, surah: Int, ayah: Int) =
        File(reciterDir(context, reciter), QuranAudio.fileName(surah, ayah))

    /** Every file a surah needs offline: its ayahs, plus 1:1 when the surah opens with the Bismillah. */
    fun filesFor(context: Context, reciter: String, surah: Surah): List<Pair<File, Pair<Int, Int>>> {
        val list = (1..surah.ayahCount).map { ayahFile(context, reciter, surah.number, it) to (surah.number to it) }
        return if (surah.bismillahPre) list + (ayahFile(context, reciter, 1, 1) to (1 to 1)) else list
    }

    /** How many of a surah's ayahs are saved for this reciter. */
    fun savedCount(context: Context, reciter: String, surah: Int, ayahCount: Int): Int {
        val dir = reciterDir(context, reciter)
        if (!dir.isDirectory) return 0
        val prefix = surah.toString().padStart(3, '0')
        return dir.list()?.count { it.length == 10 && it.startsWith(prefix) && it.endsWith(".mp3") }?.coerceAtMost(ayahCount) ?: 0
    }

    fun deleteSurah(context: Context, reciter: String, surah: Int) {
        val prefix = surah.toString().padStart(3, '0')
        // 1:1 doubles as every other surah's Bismillah, so it is kept unless Al-Fatihah itself goes.
        reciterDir(context, reciter).listFiles()
            ?.filter { it.name.startsWith(prefix) && (surah == 1 || it.name != "001001.mp3") }
            ?.forEach { it.delete() }
    }

    /** Reciters with anything saved for this surah. */
    fun recitersWith(context: Context, surah: Int, ayahCount: Int): List<String> =
        QuranAudio.reciters.map { it.id }.filter { savedCount(context, it, surah, ayahCount) > 0 }

    fun totalBytes(context: Context): Long =
        File(context.filesDir, "audio").walkTopDown().filter { it.isFile }.sumOf { it.length() }
}
