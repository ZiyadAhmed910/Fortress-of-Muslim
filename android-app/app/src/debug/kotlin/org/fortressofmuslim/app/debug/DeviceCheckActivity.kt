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
import org.fortressofmuslim.app.widget.PrayerWidget
import java.time.ZonedDateTime

/**
 * Only in debug builds. The emulator check opens it with `--es check <what>`:
 *   widget        draws the home-screen widget's views full width, to screenshot them
 *   adhan         plays the adhan as Settings' "Hear the adhan" does
 *   adhan-stop    stops it
 *   remind-asr    turns the adhan on and fires the Asr reminder, as the alarm would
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
                Log.i(TAG, "widget next=${next?.label} at=${next?.at}")
                for ((i, showRow) in listOf(true, false).withIndex()) {
                    val view = PrayerWidget.views(this, next, ZonedDateTime.now(), showRow).apply(this, root)
                    val height = if (showRow) 150 else 92
                    val lp = FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, (height * resources.displayMetrics.density).toInt(), Gravity.TOP)
                    lp.topMargin = ((120 + i * 190) * resources.displayMetrics.density).toInt()
                    lp.leftMargin = (16 * resources.displayMetrics.density).toInt(); lp.rightMargin = lp.leftMargin
                    root.addView(view, lp)
                }
                PrayerWidget.update(this)
            }
            "adhan" -> { Adhan.start(this, "test", "Adhan", ""); Log.i(TAG, "adhan started, recording on phone=${Adhan.file(this).exists()}, rings=${Adhan.phoneRings(this)}") }
            "adhan-stop" -> { Adhan.stop(this); Log.i(TAG, "adhan stop sent") }
            "remind-asr" -> {
                runBlocking { app.settings.setAdhan(true) }
                sendBroadcast(Intent(this, ReminderReceiver::class.java).putExtra(Reminders.EXTRA_KIND, "asr"))
                Log.i(TAG, "asr reminder fired with the adhan on")
            }
            "browse" -> browse()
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
