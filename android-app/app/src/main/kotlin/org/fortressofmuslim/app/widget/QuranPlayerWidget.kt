package org.fortressofmuslim.app.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import androidx.media3.common.Player
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.R
import org.fortressofmuslim.app.data.AppSettings
import org.fortressofmuslim.app.playback.MediaKey

/**
 * The Quran player on the home screen. While a surah is recited it shows the verse being recited,
 * in Arabic and English, and moves on verse by verse; its buttons play, pause and step one ayah
 * back or forward, without opening the app. When nothing is playing it shows the ayah where you
 * left off, and Play carries on reciting from there. Tapping it opens that surah at that ayah.
 */
class QuranPlayerWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = update(context)

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) = update(context)

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        if (action !in listOf(ACTION_TOGGLE, ACTION_NEXT, ACTION_PREVIOUS)) return super.onReceive(context, intent)
        val app = context.applicationContext as FortressApp
        val playing = current?.key
        val job = when (action) {
            ACTION_TOGGLE -> if (playing != null) app.player.toggle() else resumeAt(app.settings.current).let { (surah, ayah) ->
                app.player.playSurah(surah, ayah, bismillah = ayah <= 1)
            }
            ACTION_NEXT -> step(app, 1)
            else -> step(app, -1)
        }
        // The press counts as using the app, so the recitation may start its notification from here.
        val pending = goAsync()
        job.invokeOnCompletion { runCatching { pending.finish() } }
    }

    /**
     * One ayah forward or back. Within the queue that is the next or previous item; at either end of
     * it the step carries on into the neighbouring surah, or back to an ayah before where play began.
     */
    private fun step(app: FortressApp, delta: Int): kotlinx.coroutines.Job {
        val tile = current ?: Tile(null)
        val key = tile.key as? MediaKey.Ayah
        if (key == null || (if (delta > 0) tile.hasNext else tile.hasPrevious)) return if (delta > 0) app.player.next() else app.player.previous()
        val content = app.content
        return when {
            delta > 0 && key.surah < 114 -> app.player.playSurah(key.surah + 1, 1)
            delta < 0 && key.ayah > 1 -> app.player.playSurah(key.surah, key.ayah - 1, bismillah = false)
            delta < 0 && key.surah > 1 -> app.player.playSurah(key.surah - 1, content.surahInfo(key.surah - 1)?.ayahCount ?: 1, bismillah = false)
            else -> if (delta > 0) app.player.next() else app.player.previous()
        }
    }

    /** What the playback service is doing, as the widget shows it. */
    data class Tile(
        val key: MediaKey?,
        val title: String = "",
        val playing: Boolean = false,
        val loading: Boolean = false,
        val hasNext: Boolean = false,
        val hasPrevious: Boolean = false,
    )

    enum class Size(val size: SizeF) { SMALL(SizeF(110f, 40f)), MEDIUM(SizeF(180f, 130f)), LARGE(SizeF(250f, 190f)) }

    companion object {
        const val ACTION_TOGGLE = "org.fortressofmuslim.app.widget.PLAYER_TOGGLE"
        const val ACTION_NEXT = "org.fortressofmuslim.app.widget.PLAYER_NEXT"
        const val ACTION_PREVIOUS = "org.fortressofmuslim.app.widget.PLAYER_PREVIOUS"

        /** Set by the playback service; null when nothing is loaded (the service has stopped). */
        @Volatile var current: Tile? = null
            private set

        /** The surah and ayah where reading or listening stopped last. */
        fun resumeAt(s: AppSettings): Pair<Int, Int> = (s.lastReadSurah ?: 1) to s.lastReadAyah.coerceAtLeast(1)

        /** Called by the service on every player event; redraws only when what the widget shows changed. */
        fun publish(context: Context, player: Player?) {
            val tile = player?.takeIf { it.mediaItemCount > 0 && it.playbackState != Player.STATE_IDLE }?.let {
                Tile(
                    key = MediaKey.parse(it.currentMediaItem?.mediaId),
                    title = it.currentMediaItem?.mediaMetadata?.title?.toString().orEmpty(),
                    playing = it.playWhenReady && it.playbackState != Player.STATE_ENDED,
                    loading = it.playWhenReady && it.playbackState == Player.STATE_BUFFERING,
                    hasNext = it.hasNextMediaItem(),
                    hasPrevious = it.hasPreviousMediaItem(),
                )
            }?.takeIf { it.key != null }
            if (tile == current) return
            current = tile
            update(context)
        }

        fun update(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = Widgets.ids(context, QuranPlayerWidget::class.java)
            if (ids.isEmpty()) return
            val tile = current
            val s = Widgets.settings(context)
            for (id in ids) {
                manager.updateAppWidget(id, Widgets.responsive(context, manager, id, Size.entries.map { it.size }) { size ->
                    views(context, tile, s, Size.entries.first { it.size == size })
                })
            }
        }

        internal fun shorten(text: String, max: Int): String {
            if (text.length <= max) return text
            val cut = text.lastIndexOf(' ', max).takeIf { it > max / 2 } ?: max
            return text.substring(0, cut).trimEnd() + " …"
        }

        internal fun views(context: Context, tile: Tile?, s: AppSettings, size: Size): RemoteViews {
            val small = size == Size.SMALL
            val v = RemoteViews(context.packageName, if (small) R.layout.widget_player_small else R.layout.widget_player)
            val content = FortressApp.instance.content
            val t = tile ?: Tile(null)
            val key = t.key
            val idle = key == null

            fun verse(surah: Int, ayah: Int, label: String) {
                val info = content.surahInfo(surah)
                val data = runCatching { content.surah(surah) }.getOrNull()
                // Ayah 0 is the Bismillah that opens a surah: the first verse of Al-Fatihah.
                val text = if (ayah == 0) runCatching { content.surah(1).ayahs.first() }.getOrNull() else data?.ayahs?.getOrNull(ayah - 1)
                val count = info?.ayahCount ?: data?.ayahCount ?: 0
                v.setTextViewText(R.id.p_title, info?.nameSimple ?: "Surah $surah")
                v.setTextViewText(R.id.p_sub, if (ayah == 0) "Bismillah" else if (count > 0) "Ayah $ayah of $count" else "Ayah $ayah")
                if (!small) {
                    v.setTextViewText(R.id.p_label, label)
                    // A long verse is cut at a word, so what shows stays readable; the app has the rest.
                    val room = if (size == Size.LARGE) 320 else 170
                    v.setTextViewText(R.id.p_arabic, shorten(text?.ar.orEmpty(), room))
                    v.setTextViewText(R.id.p_translation, shorten(text?.en.orEmpty(), 220))
                    v.setViewVisibility(R.id.p_arabic, View.VISIBLE)
                    v.setViewVisibility(R.id.p_translation, if (size == Size.LARGE) View.VISIBLE else View.GONE)
                    v.setViewVisibility(R.id.p_label, if (size == Size.LARGE) View.VISIBLE else View.GONE)
                    v.setViewVisibility(R.id.p_progress, if (count > 0) View.VISIBLE else View.GONE)
                    v.setProgressBar(R.id.p_progress, count.coerceAtLeast(1), ayah.coerceIn(0, count.coerceAtLeast(1)), false)
                }
                v.setOnClickPendingIntent(R.id.widget_root, Widgets.open(context, "player-open", "surah/$surah/${ayah.coerceAtLeast(1)}"))
            }

            when (key) {
                is MediaKey.Ayah -> verse(key.surah, key.ayah, when {
                    t.loading -> "LOADING"
                    t.playing -> "NOW RECITING"
                    else -> "PAUSED"
                })
                is MediaKey.DuaPart -> {
                    v.setTextViewText(R.id.p_title, t.title.substringBefore(" · ").ifBlank { "Dua" })
                    v.setTextViewText(R.id.p_sub, "Dua audio")
                    if (!small) {
                        v.setTextViewText(R.id.p_label, if (t.playing) "NOW PLAYING" else "PAUSED")
                        v.setViewVisibility(R.id.p_label, View.VISIBLE)
                        v.setViewVisibility(R.id.p_arabic, View.INVISIBLE)
                        v.setViewVisibility(R.id.p_translation, View.GONE)
                        v.setViewVisibility(R.id.p_progress, View.GONE)
                    }
                    v.setOnClickPendingIntent(R.id.widget_root, Widgets.open(context, "player-open", "duas"))
                }
                null -> {
                    val (surah, ayah) = resumeAt(s)
                    verse(surah, ayah, if (s.lastReadSurah != null) "CONTINUE READING" else "START READING")
                }
            }

            val playing = t.playing
            v.setImageViewResource(R.id.p_play, if (playing) R.drawable.ic_w_pause else R.drawable.ic_w_play)
            v.setContentDescription(R.id.p_play, if (playing) "Pause" else "Play")
            v.setOnClickPendingIntent(R.id.p_play, Widgets.broadcast(context, QuranPlayerWidget::class.java, ACTION_TOGGLE, 9401))
            // Stepping needs a recitation to step through; with nothing loaded, only Play shows.
            v.setViewVisibility(R.id.p_prev, if (idle) View.INVISIBLE else View.VISIBLE)
            v.setViewVisibility(R.id.p_next, if (idle) View.INVISIBLE else View.VISIBLE)
            v.setInt(R.id.p_prev, "setImageAlpha", if (t.hasPrevious) 255 else 90)
            v.setInt(R.id.p_next, "setImageAlpha", if (t.hasNext) 255 else 90)
            v.setOnClickPendingIntent(R.id.p_prev, Widgets.broadcast(context, QuranPlayerWidget::class.java, ACTION_PREVIOUS, 9402))
            v.setOnClickPendingIntent(R.id.p_next, Widgets.broadcast(context, QuranPlayerWidget::class.java, ACTION_NEXT, 9403))
            return v
        }
    }
}
