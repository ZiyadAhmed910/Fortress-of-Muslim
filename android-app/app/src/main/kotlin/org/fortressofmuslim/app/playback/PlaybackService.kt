package org.fortressofmuslim.app.playback

import android.app.PendingIntent
import android.content.Intent
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.ForwardingPlayer
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.MainActivity
import org.fortressofmuslim.core.QuranAudio

/**
 * Recitation and dua audio, played by a Media3 session service: it keeps going with the screen
 * locked or the app in the background, and shows lock-screen, notification and Bluetooth controls.
 * This is the part the PWA can't do reliably (Chrome pauses a background page's media).
 */
class PlaybackService : MediaSessionService() {
    private var session: MediaSession? = null
    private lateinit var player: ExoPlayer
    /** Items already retried from the other host, so a file missing on both doesn't loop. */
    private val retried = HashSet<String>()
    /** A range's silent pause after each ayah (quran-audio.js advanceRange's pauseTimer). */
    private val handler = android.os.Handler(android.os.Looper.getMainLooper())
    private val resumeAfterPause = Runnable { if (PlaybackFlags.range != null) player.play() }
    private var pausingForRange = false

    override fun onCreate() {
        super.onCreate()
        player = ExoPlayer.Builder(this)
            .setAudioAttributes(
                AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_SPEECH).build(),
                /* handleAudioFocus = */ true,
            )
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build()
        player.addListener(listener)

        val open = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        session = MediaSession.Builder(this, SkipPlayer(player))
            .setSessionActivity(open)
            .setCallback(callback)
            .build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = session

    override fun onTaskRemoved(rootIntent: Intent?) {
        // Swiping the app away while paused ends the session; while playing, recitation continues.
        if (!player.playWhenReady || player.mediaItemCount == 0) stopSelf()
    }

    override fun onDestroy() {
        handler.removeCallbacks(resumeAfterPause)
        session?.run {
            player.release()
            release()
        }
        session = null
        super.onDestroy()
    }

    /** Items arrive from the app by id alone; the address is decided here. */
    private val callback = object : MediaSession.Callback {
        override fun onAddMediaItems(
            mediaSession: MediaSession,
            controller: MediaSession.ControllerInfo,
            mediaItems: MutableList<MediaItem>,
        ): ListenableFuture<MutableList<MediaItem>> {
            retried.clear()
            val resolved = mediaItems.mapNotNull { item -> MediaKey.parse(item.mediaId)?.let { MediaItems.build(this@PlaybackService, it) } }
            return Futures.immediateFuture(resolved.toMutableList())
        }
    }

    private val listener = object : Player.Listener {
        override fun onPlaybackStateChanged(state: Int) {
            if (state == Player.STATE_ENDED) continueIntoNextSurah()
        }

        override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
            handler.removeCallbacks(resumeAfterPause)
            val gap = PlaybackFlags.range?.second?.pause ?: 0
            if (gap > 0 && player.playWhenReady &&
                (reason == Player.MEDIA_ITEM_TRANSITION_REASON_AUTO || reason == Player.MEDIA_ITEM_TRANSITION_REASON_REPEAT)
            ) {
                // The ayah just finished: hold the next one at its start for the pause, then go on.
                // Posted, so the pause's own listener calls run now rather than after this one.
                handler.post {
                    pausingForRange = true
                    player.pause()
                    player.seekTo(player.currentMediaItemIndex, 0)
                    pausingForRange = false
                    handler.postDelayed(resumeAfterPause, gap * 1000L)
                }
            }
            val key = MediaKey.parse(mediaItem?.mediaId) as? MediaKey.Ayah ?: return
            // Listening is reading: tomorrow the Quran tab resumes where the recitation reached.
            if (key.ayah > 0) (application as FortressApp).settings.setLastRead(key.surah, key.ayah)
        }

        override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
            // Pausing or playing during the silent pause is the listener's choice; the timer gives way.
            if (!pausingForRange) handler.removeCallbacks(resumeAfterPause)
        }

        override fun onPlayerError(error: PlaybackException) {
            val index = player.currentMediaItemIndex
            val item = player.currentMediaItem ?: return
            val key = MediaKey.parse(item.mediaId) ?: return
            if (key !is MediaKey.Ayah || !retried.add(item.mediaId)) return
            // One retry from the other host, as the PWA does, before giving up on this ayah.
            val other = QuranAudio.otherSource((application as FortressApp).appConfig.audioSource)
            val replacement = MediaItems.build(this@PlaybackService, key, other) ?: return
            player.replaceMediaItem(index, replacement)
            player.prepare()
            player.play()
        }
    }

    /**
     * With repeat off, a finished surah carries straight on into the next one, here in the service
     * so it happens with the screen off too.
     */
    private fun continueIntoNextSurah() {
        val app = application as FortressApp
        if (app.settings.current.repeat != "off") return
        if (PlaybackFlags.range != null) { PlaybackFlags.range = null; return }
        val last = MediaKey.parse(player.currentMediaItem?.mediaId) as? MediaKey.Ayah ?: return
        val info = app.content.surahInfo(last.surah) ?: return
        if (last.ayah != info.ayahCount || last.surah >= 114) return
        openSurah(last.surah + 1)
    }

    /** Plays [number] from its start, its Bismillah first unless [bismillah] is false. */
    private fun openSurah(number: Int, bismillah: Boolean = true) {
        val app = application as FortressApp
        val data = app.content.surah(number)
        val ids = QuranAudio.playlist(data, 1, bismillah = bismillah)
        val items = ids.mapNotNull { MediaItems.build(this, MediaKey.Ayah(data.number, it)) }
        retried.clear()
        player.setMediaItems(items)
        player.prepare()
        player.play()
    }

    /**
     * The lock screen's, notification's and headphones' next and previous (quran-audio.js skipTrack):
     * by ayah, as the player does, or by surah when the setting says so. Forward goes to the start of
     * the next surah; back goes to the start of this one, or to the previous surah when already
     * there, the way a music player's back button works. The app's own player names the item it
     * moves to, so it always moves by ayah.
     */
    private inner class SkipPlayer(base: Player) : ForwardingPlayer(base) {
        private fun playingAyah(): MediaKey.Ayah? =
            if ((application as FortressApp).settings.current.skip == "surah" && PlaybackFlags.range == null)
                MediaKey.parse(player.currentMediaItem?.mediaId) as? MediaKey.Ayah
            else null

        private fun skipSurah(delta: Int): Boolean {
            val now = playingAyah() ?: return false
            if (delta > 0) {
                if (now.surah < 114) openSurah(now.surah + 1)
                return true
            }
            if (now.ayah <= 1 && now.surah > 1) { openSurah(now.surah - 1); return true }
            // Back to this surah's first ayah: in the list already, or the list starts later on.
            val first = (0 until player.mediaItemCount).firstOrNull {
                (MediaKey.parse(player.getMediaItemAt(it).mediaId) as? MediaKey.Ayah)?.ayah == 1
            }
            if (first != null) player.seekToDefaultPosition(first) else openSurah(now.surah, bismillah = false)
            return true
        }

        override fun seekToNext() { if (!skipSurah(1)) super.seekToNext() }
        override fun seekToNextMediaItem() { if (!skipSurah(1)) super.seekToNextMediaItem() }
        override fun seekToPrevious() { if (!skipSurah(-1)) super.seekToPrevious() }
        override fun seekToPreviousMediaItem() { if (!skipSurah(-1)) super.seekToPreviousMediaItem() }

        private val skips = listOf(
            Player.COMMAND_SEEK_TO_NEXT, Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM,
            Player.COMMAND_SEEK_TO_PREVIOUS, Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM,
        )

        // By surah, next and previous stay on the lock screen at a surah's last and first ayah.
        override fun isCommandAvailable(command: Int): Boolean =
            (command in skips && playingAyah() != null) || super.isCommandAvailable(command)

        override fun getAvailableCommands(): Player.Commands {
            val base = super.getAvailableCommands()
            return if (playingAyah() != null) base.buildUpon().addAll(*skips.toIntArray()).build() else base
        }
    }
}
