package org.fortressofmuslim.app.playback

import android.content.Context
import android.net.Uri
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.core.DuaAudio
import org.fortressofmuslim.core.QuranAudio

/**
 * Every item the player handles is named by its media id, and the service turns the id back into
 * an address. That keeps the address decision (downloaded file, media host, or the fallback host)
 * in one place, and lets the service continue into the next surah on its own with the screen off.
 *
 *   q:<surah>:<ayah>             an ayah; ayah 0 is the surah's opening Bismillah
 *   d:<uid>:<part>:<index>       a dua recording (part 0-based, index into that part's recordings)
 */
sealed interface MediaKey {
    data class Ayah(val surah: Int, val ayah: Int) : MediaKey
    data class DuaPart(val uid: String, val part: Int, val index: Int) : MediaKey

    fun id(): String = when (this) {
        is Ayah -> "q:$surah:$ayah"
        is DuaPart -> "d:$uid:$part:$index"
    }

    companion object {
        fun parse(id: String?): MediaKey? {
            val parts = id?.split(':') ?: return null
            return when (parts.firstOrNull()) {
                "q" -> if (parts.size == 3) Ayah(parts[1].toIntOrNull() ?: return null, parts[2].toIntOrNull() ?: return null) else null
                "d" -> if (parts.size == 4) DuaPart(parts[1], parts[2].toIntOrNull() ?: return null, parts[3].toIntOrNull() ?: return null) else null
                else -> null
            }
        }
    }
}

object MediaItems {
    /** Builds the playable item for an id. [source] overrides the configured host (for the retry). */
    fun build(context: Context, key: MediaKey, source: String? = null): MediaItem? {
        val app = context.applicationContext as FortressApp
        val content = app.content
        val src = source ?: app.appConfig.audioSource
        return when (key) {
            is MediaKey.Ayah -> {
                val reciter = app.settings.current.reciter
                val info = content.surahInfo(key.surah) ?: return null
                val (fileSurah, fileAyah) = if (key.ayah == 0) 1 to 1 else key.surah to key.ayah
                val local = AudioFiles.ayahFile(context, reciter, fileSurah, fileAyah)
                val uri = if (local.isFile && local.length() > 0 && source == null) Uri.fromFile(local)
                else Uri.parse(QuranAudio.ayahUrl(reciter, fileSurah, fileAyah, src))
                val title = if (key.ayah == 0) "${info.nameSimple} · Bismillah" else "${info.nameSimple} · Ayah ${key.ayah}"
                MediaItem.Builder()
                    .setMediaId(key.id())
                    .setUri(uri)
                    .setMediaMetadata(
                        MediaMetadata.Builder()
                            .setTitle(title)
                            .setArtist(QuranAudio.reciter(reciter).name)
                            .setAlbumTitle("Surah ${info.nameSimple}")
                            // The surah's own picture, as on the website's lock screen; it is bundled,
                            // so the session's bitmap loader reads it from the app's assets.
                            .setArtworkUri(Uri.parse("asset:///art/surah/" + key.surah.toString().padStart(3, '0') + ".jpg"))
                            .setMediaType(MediaMetadata.MEDIA_TYPE_MUSIC)
                            .build(),
                    )
                    .build()
            }
            is MediaKey.DuaPart -> {
                val dua = content.duas.firstOrNull { it.uid == key.uid } ?: return null
                val track = content.duaTracks(key.uid, key.part).getOrNull(key.index) ?: return null
                val local = java.io.File(context.filesDir, "duas/${track.path}")
                val uri = if (local.isFile && local.length() > 0) Uri.fromFile(local) else Uri.parse(DuaAudio.url(content.duaAudio.base, track))
                val label = track.label?.let { " · $it" }.orEmpty()
                MediaItem.Builder()
                    .setMediaId(key.id())
                    .setUri(uri)
                    .setMediaMetadata(
                        MediaMetadata.Builder()
                            .setTitle("${dua.title} · Part ${key.part + 1}$label")
                            .setArtist(content.duaAudio.reciter)
                            .setAlbumTitle("Fortress of Muslim")
                            .build(),
                    )
                    .build()
            }
        }
    }
}
