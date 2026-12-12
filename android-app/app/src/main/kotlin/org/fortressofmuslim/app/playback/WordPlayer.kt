package org.fortressofmuslim.app.playback

import android.media.AudioAttributes
import android.media.MediaPlayer
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.core.QuranAudio

/** Plays one word of word-by-word audio. Kept apart from recitation so a tap doesn't clear the queue. */
object WordPlayer {
    private var player: MediaPlayer? = null

    fun play(surah: Int, ayah: Int, position: Int) {
        release()
        val source = FortressApp.instance.appConfig.audioSource
        start(QuranAudio.wordUrl(surah, ayah, position, source)) {
            start(QuranAudio.wordUrl(surah, ayah, position, QuranAudio.otherSource(source))) {}
        }
    }

    private fun start(url: String, onError: () -> Unit) {
        val p = MediaPlayer()
        player = p
        p.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
        p.setOnPreparedListener { it.start() }
        p.setOnCompletionListener { release() }
        p.setOnErrorListener { _, _, _ -> release(); onError(); true }
        try {
            p.setDataSource(url)
            p.prepareAsync()
        } catch (e: Exception) {
            release(); onError()
        }
    }

    fun release() {
        player?.release()
        player = null
    }
}
