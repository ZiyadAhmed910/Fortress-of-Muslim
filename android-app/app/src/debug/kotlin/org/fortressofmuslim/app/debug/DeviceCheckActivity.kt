package org.fortressofmuslim.app.debug

import android.app.Activity
import android.content.ComponentName
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.util.Log
import android.view.Gravity
import android.widget.FrameLayout
import androidx.media3.common.MediaItem
import androidx.media3.session.MediaBrowser
import androidx.media3.session.SessionToken
import androidx.core.content.ContextCompat
import kotlinx.coroutines.runBlocking
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.playback.PlaybackService
import org.fortressofmuslim.app.reminders.Adhan
import org.fortressofmuslim.app.reminders.ReminderReceiver
import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.app.data.Hijri
import org.fortressofmuslim.app.widget.CalendarWidget
import org.fortressofmuslim.app.widget.DuaWidget
import org.fortressofmuslim.app.widget.PrayerWidget
import org.fortressofmuslim.app.widget.QuranWidget
import org.fortressofmuslim.app.widget.QuranPlayerWidget
import org.fortressofmuslim.app.playback.MediaKey
import org.fortressofmuslim.app.widget.Widgets
import java.time.ZonedDateTime

/**
 * Only in debug builds. The emulator check opens it with `--es check <what>`:
 *   widget        draws the prayer widget at four sizes, to screenshot them
 *   widgets-more  draws the calendar, dua and Quran widgets large
 *   widgets-small draws them small
 *   sunnah        turns the Sunnah reminders on, logs when each comes next, fires four, and sends a test
 *   adhan         plays the adhan as Settings' "Hear the adhan" does
 *   adhan-stop    stops it
 *   remind-asr    turns the adhan on and fires the Asr reminder, as the alarm would
 *   widget-player draws the Quran player widget playing, paused and idle, at its sizes
 *   player-controls presses the player widget's Play, Next, Previous and Pause, logging what it shows
 *   browse        browses the media library as Android Auto does, and plays Al-Ikhlas from it
 */
class DeviceCheckActivity : Activity() {
    private var browser: MediaBrowser? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val app = application as FortressApp
        val root = FrameLayout(this).apply { setBackgroundColor(Color.rgb(40, 40, 40)) }
        setContentView(root)
        when (intent.getStringExtra("check")) {
            "widget" -> {
                val next = PrayerWidget.next(app.settings.current)
                val now = ZonedDateTime.now()
                val hijri = runCatching { Hijri.of(now.toLocalDate(), Hijri.adjustment(app.settings.current).days).toString() }.getOrNull()
                Log.i(TAG, "widget next=${next?.label} at=${next?.at}")
                show(root, listOf(
                    Triple(PrayerWidget.views(this, next, now, PrayerWidget.Size.SMALL, hijri), 300, 76),
                    Triple(PrayerWidget.views(this, next, now, PrayerWidget.Size.STACK, hijri), 160, 150),
                    Triple(PrayerWidget.views(this, next, now, PrayerWidget.Size.WIDE, hijri), 340, 140),
                    Triple(PrayerWidget.views(this, next, now, PrayerWidget.Size.ROW, hijri), 340, 96),
                    Triple(PrayerWidget.views(this, next, now, PrayerWidget.Size.TALL, hijri), 340, 210),
                ))
                Widgets.updateAll(this)
            }
            "widgets-more" -> {
                val t = CalendarWidget.today(this)
                val dua = DuaWidget.pick(this)
                val q = QuranWidget.suggest(app.settings.current)
                Log.i(TAG, "calendar hijri=${t.hijri} next=${t.next?.let(CalendarWidget::eventText)} days=${t.month.size}")
                Log.i(TAG, "dua group=${dua?.group} title=${dua?.dua?.title} ${dua?.position}/${dua?.count}")
                Log.i(TAG, "quran suggest=${q.surah}:${q.ayah} ${q.label}")
                show(root, listOf(
                    Triple(CalendarWidget.views(this, t, CalendarWidget.Size.SMALL_EVENT), 160, 150),
                    Triple(CalendarWidget.views(this, t, CalendarWidget.Size.MONTH), 250, 300),
                    Triple(DuaWidget.views(this, dua, DuaWidget.Size.MEDIUM, showMeaning = true), 340, 230),
                    Triple(QuranWidget.views(this, q, QuranWidget.Size.FULL), 340, 140),
                ))
            }
            "widgets-small" -> {
                val t = CalendarWidget.today(this)
                show(root, listOf(
                    Triple(CalendarWidget.views(this, t, CalendarWidget.Size.WIDE), 300, 150),
                    Triple(DuaWidget.views(this, DuaWidget.pick(this), DuaWidget.Size.SMALL, showMeaning = false), 300, 90),
                    Triple(QuranWidget.views(this, QuranWidget.suggest(app.settings.current), QuranWidget.Size.SMALL), 300, 90),
                ))
            }
            "sunnah" -> {
                runBlocking { app.settings.setRemindersEnabled(true); listOf("mulk", "kahf", "sleep", "fasting", "events", "tahajjud").forEach { app.settings.setSunnah(it, true) } }
                val st = app.settings.current
                for (k in listOf("fajr", "isha", "mulk", "kahf", "sleep", "fasting", "events", "tahajjud")) Log.i(TAG, "sunnah next $k=${Reminders.nextTime(k, st)}")
                Log.i(TAG, "sunnah nextReminder=${Reminders.nextReminder(st)}")
                for (k in listOf("mulk", "kahf", "fasting", "events")) sendBroadcast(Intent(this, ReminderReceiver::class.java).putExtra(Reminders.EXTRA_KIND, k))
                Reminders.sendTest(this)
                Log.i(TAG, "sunnah fired mulk kahf fasting events; test in 10s")
            }
            "adhan" -> { Adhan.start(this, "test", "Adhan", ""); Log.i(TAG, "adhan started, recording on phone=${Adhan.file(this).exists()}, rings=${Adhan.phoneRings(this)}") }
            "adhan-stop" -> { Adhan.stop(this); Log.i(TAG, "adhan stop sent") }
            "remind-asr" -> {
                runBlocking { app.settings.setAdhan(true) }
                sendBroadcast(Intent(this, ReminderReceiver::class.java).putExtra(Reminders.EXTRA_KIND, "asr"))
                Log.i(TAG, "asr reminder fired with the adhan on")
            }
            "widget-player" -> {
                val st = app.settings.current
                val playing = QuranPlayerWidget.Tile(MediaKey.Ayah(67, 2), playing = true, hasNext = true, hasPrevious = true)
                val paused = QuranPlayerWidget.Tile(MediaKey.Ayah(2, 255), playing = false, hasNext = true, hasPrevious = true)
                show(root, listOf(
                    Triple(QuranPlayerWidget.views(this, playing, st, QuranPlayerWidget.Size.LARGE), 340, 230),
                    Triple(QuranPlayerWidget.views(this, paused, st, QuranPlayerWidget.Size.MEDIUM), 340, 150),
                    Triple(QuranPlayerWidget.views(this, null, st, QuranPlayerWidget.Size.MEDIUM), 340, 150),
                    Triple(QuranPlayerWidget.views(this, playing, st, QuranPlayerWidget.Size.SMALL), 300, 64),
                ))
            }
            "player-controls" -> {
                val h = android.os.Handler(mainLooper)
                fun press(action: String) = sendBroadcast(Intent(this, QuranPlayerWidget::class.java).setAction(action))
                fun log(step: String) = Log.i(TAG, "player $step: ${QuranPlayerWidget.current}")
                log("before")
                press(QuranPlayerWidget.ACTION_TOGGLE)
                h.postDelayed({ log("after play"); press(QuranPlayerWidget.ACTION_NEXT) }, 6000)
                h.postDelayed({ log("after next"); press(QuranPlayerWidget.ACTION_NEXT) }, 9000)
                h.postDelayed({ log("after next 2"); press(QuranPlayerWidget.ACTION_PREVIOUS) }, 12000)
                h.postDelayed({ log("after previous"); press(QuranPlayerWidget.ACTION_TOGGLE) }, 15000)
                h.postDelayed({ log("after pause") }, 17000)
            }
            "browse" -> browse()
        }
    }

    /** Draws widget views at the given sizes in dp, one under another, to screenshot them. */
    private fun show(root: FrameLayout, items: List<Triple<android.widget.RemoteViews, Int, Int>>) {
        val d = resources.displayMetrics.density
        var top = 40
        for ((views, w, h) in items) {
            val view = runCatching { views.apply(this, root) }.getOrElse { Log.e(TAG, "widget draw failed", it); continue }
            val lp = FrameLayout.LayoutParams((w * d).toInt(), (h * d).toInt(), Gravity.TOP or Gravity.CENTER_HORIZONTAL)
            lp.topMargin = (top * d).toInt()
            root.addView(view, lp)
            top += h + 12
        }
    }

    private fun browse() {
        val main = ContextCompat.getMainExecutor(this)
        val token = SessionToken(this, ComponentName(this, PlaybackService::class.java))
        val future = MediaBrowser.Builder(this, token).buildAsync()
        future.addListener({
            val b = runCatching { future.get() }.getOrElse { Log.e(TAG, "browse connect failed", it); return@addListener }
            browser = b
            val rootF = b.getLibraryRoot(null)
            rootF.addListener({
                val root = rootF.get().value
                Log.i(TAG, "browse root=${root?.mediaId}")
                val top = b.getChildren(root?.mediaId ?: "root", 0, 50, null)
                top.addListener({
                    Log.i(TAG, "browse top=" + top.get().value?.joinToString { it.mediaId + "/" + it.mediaMetadata.title })
                    val surahs = b.getChildren("surahs", 0, 200, null)
                    surahs.addListener({
                        val list = surahs.get().value.orEmpty()
                        Log.i(TAG, "browse surahs=${list.size} first=${list.firstOrNull()?.mediaMetadata?.title} last=${list.lastOrNull()?.mediaMetadata?.title}")
                        b.setMediaItem(MediaItem.Builder().setMediaId("surah:112").build())
                        b.prepare(); b.play()
                        Log.i(TAG, "browse play surah:112")
                    }, main)
                }, main)
            }, main)
        }, main)
    }

    override fun onDestroy() {
        browser?.release()
        super.onDestroy()
    }

    companion object { const val TAG = "FortressCheck" }
}
