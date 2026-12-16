package org.fortressofmuslim.app.playback

import android.content.ComponentName
import android.content.Context
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.guava.await
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.core.QuranAudio

data class NowPlaying(
    val key: MediaKey? = null,
    val title: String = "",
    val subtitle: String = "",
    val isPlaying: Boolean = false,
    val isBuffering: Boolean = false,
    val hasNext: Boolean = false,
    val hasPrevious: Boolean = false,
    /** Where the current item sits in the queue, for a range's round count. */
    val index: Int = 0,
)

/** The app's side of the player: a MediaController on the playback service, plus what's playing. */
class PlayerConnection(private val context: Context) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val mutex = Mutex()
    private var controller: MediaController? = null
    private val _state = MutableStateFlow(NowPlaying())
    val state: StateFlow<NowPlaying> = _state

    private suspend fun controller(): MediaController = mutex.withLock {
        controller?.takeIf { it.isConnected } ?: run {
            val token = SessionToken(context, ComponentName(context, PlaybackService::class.java))
            MediaController.Builder(context, token).buildAsync().await().also {
                it.addListener(listener)
                controller = it
                publish(it)
            }
        }
    }

    private val listener = object : Player.Listener {
        override fun onEvents(player: Player, events: Player.Events) = publish(player)
    }

    private fun publish(player: Player) {
        val item = player.currentMediaItem
        _state.value = NowPlaying(
            key = MediaKey.parse(item?.mediaId),
            title = item?.mediaMetadata?.title?.toString().orEmpty(),
            subtitle = item?.mediaMetadata?.artist?.toString().orEmpty(),
            isPlaying = player.isPlaying,
            isBuffering = player.playbackState == Player.STATE_BUFFERING,
            hasNext = player.hasNextMediaItem(),
            hasPrevious = player.hasPreviousMediaItem(),
            index = player.currentMediaItemIndex,
        )
    }

    private fun applyRepeat(c: MediaController) {
        if (PlaybackFlags.range != null) return
        c.repeatMode = when ((context.applicationContext as FortressApp).settings.current.repeat) {
            "ayah" -> Player.REPEAT_MODE_ONE
            "surah" -> Player.REPEAT_MODE_ALL
            else -> Player.REPEAT_MODE_OFF
        }
    }

    /**
     * Plays a surah from [fromAyah], with its Bismillah first when starting at the top. An ayah's own
     * Play passes [bismillah] false, as the website does: the Bismillah line has its own button.
     */
    fun playSurah(surah: Int, fromAyah: Int = 1, bismillah: Boolean = true) = scope.launch {
        PlaybackFlags.range = null
        val app = context.applicationContext as FortressApp
        val data = app.content.surah(surah)
        val ids = QuranAudio.playlist(data, fromAyah, bismillah = bismillah)
        val c = controller()
        c.setMediaItems(ids.map { MediaItem.Builder().setMediaId(MediaKey.Ayah(surah, it).id()).build() })
        applyRepeat(c)
        c.prepare()
        c.play()
    }

    /** Plays one part of a dua: its recording, or each recording in turn where there are several. */
    fun playDuaPart(uid: String, part: Int, count: Int) = scope.launch {
        PlaybackFlags.range = null
        val c = controller()
        c.setMediaItems((0 until count).map { MediaItem.Builder().setMediaId(MediaKey.DuaPart(uid, part, it).id()).build() })
        c.repeatMode = Player.REPEAT_MODE_OFF
        c.prepare()
        c.play()
    }

    /** Plays one recording of a dua's part, as each Listen button on the website does. */
    fun playDuaTrack(uid: String, part: Int, index: Int) = scope.launch {
        PlaybackFlags.range = null
        val c = controller()
        c.setMediaItems(listOf(MediaItem.Builder().setMediaId(MediaKey.DuaPart(uid, part, index).id()).build()))
        c.repeatMode = Player.REPEAT_MODE_OFF
        c.prepare()
        c.play()
    }

    /** Repeats ayahs [spec.from]..[spec.to] of [surah] for memorising; never moves on to the next surah. */
    fun playRange(surah: Int, spec: org.fortressofmuslim.core.RangeSpec) = scope.launch {
        PlaybackFlags.range = surah to spec
        val c = controller()
        c.setMediaItems(spec.sequence().map { MediaItem.Builder().setMediaId(MediaKey.Ayah(surah, it).id()).build() })
        c.repeatMode = if (spec.rounds <= 0) Player.REPEAT_MODE_ALL else Player.REPEAT_MODE_OFF
        c.prepare()
        c.play()
    }

    /** Starts [surah] again from [fromAyah] once DataStore has saved a new reciter. */
    fun playSurahLater(surah: Int, fromAyah: Int) = scope.launch { kotlinx.coroutines.delay(150); playSurah(surah, fromAyah) }

    fun refreshRepeat() = scope.launch { applyRepeat(controller()) }

    /** Applies the repeat setting once DataStore has saved it. */
    fun refreshRepeatLater() = scope.launch { kotlinx.coroutines.delay(150); applyRepeat(controller()) }

    fun toggle() = scope.launch {
        val c = controller()
        if (c.isPlaying) c.pause() else { if (c.playbackState == Player.STATE_IDLE) c.prepare(); c.play() }
    }

    // The app's own player always moves by ayah, whatever the lock-screen setting says, so these
    // name the item rather than calling seekToNext, which the service turns into a surah skip.
    fun next() = scope.launch { val c = controller(); c.nextMediaItemIndex.takeIf { it != C.INDEX_UNSET }?.let(c::seekToDefaultPosition) }
    fun previous() = scope.launch { val c = controller(); c.previousMediaItemIndex.takeIf { it != C.INDEX_UNSET }?.let(c::seekToDefaultPosition) }

    fun stop() = scope.launch {
        PlaybackFlags.range = null
        val c = controller()
        c.stop()
        c.clearMediaItems()
    }

    /** Stops what is playing when it is the kind a reader plays, as the website does when you go Back. */
    fun stopIf(match: (MediaKey) -> Boolean) {
        val key = _state.value.key ?: return
        if (match(key)) stop()
    }

    /** Connect early so the mini player shows a session that outlived the activity. */
    fun connect() = scope.launch { controller() }
}

/** Shared by the app and the playback service, which run in the same process. */
object PlaybackFlags {
    /** Set while a range is repeating, so the service doesn't carry on into the next surah. */
    @Volatile var range: Pair<Int, org.fortressofmuslim.core.RangeSpec>? = null
}
