package org.fortressofmuslim.app

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Path
import android.graphics.RectF
import android.view.View
import android.view.ViewGroup
import android.widget.Chronometer
import android.widget.FrameLayout
import android.widget.RemoteViews
import androidx.test.core.app.ApplicationProvider
import org.fortressofmuslim.app.data.Place
import org.fortressofmuslim.app.widget.CalendarWidget
import org.fortressofmuslim.app.widget.DuaWidget
import org.fortressofmuslim.app.widget.PrayerWidget
import org.fortressofmuslim.app.widget.QuranPlayerWidget
import org.fortressofmuslim.app.widget.QuranWidget
import org.fortressofmuslim.app.widget.WidgetSky
import org.fortressofmuslim.app.widget.Widgets
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.math.roundToInt

/**
 * Draws the home-screen widgets as pictures: the preview images that launchers show in their
 * widget lists (res/drawable-nodpi/widget_preview_*.png), and the prayer widget's sky through a
 * day. Only runs when WIDGET_PICTURES is set, from .github/workflows/android-widgets.yml.
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w412dp-h915dp-xxhdpi")
class WidgetPicturesTest {
    private val zone = ZoneId.of("Asia/Riyadh")

    @Test
    fun draw() {
        val out = System.getenv("WIDGET_PICTURES")?.takeIf { it.isNotBlank() }?.let(::File) ?: return
        val app = ApplicationProvider.getApplicationContext<FortressApp>()
        runCatching { androidx.work.WorkManager.initialize(app, androidx.work.Configuration.Builder().build()) }
        // Mecca, as in the app's other screenshots.
        java.util.TimeZone.setDefault(java.util.TimeZone.getTimeZone(zone))
        kotlinx.coroutines.runBlocking { app.settings.setPlace(Place(21.4225, 39.8262)) }
        Thread.sleep(400)
        val s = Widgets.settings(app)
        val previews = File(out, "previews").apply { mkdirs() }
        val day = File(out, "day").apply { mkdirs() }

        fun prayer(at: LocalDateTime, size: PrayerWidget.Size, wDp: Int, hDp: Int, file: File) = runCatching {
            val now = at.atZone(zone)
            val next = PrayerWidget.next(s, now)
            val shape = PrayerWidget.shape(size)
            // The same pictures the widget sends on Android 12 and later.
            val sky = if (shape == WidgetSky.WIDE) WidgetSky.draw(384, 240, 21.4225, 39.8262, at, shape)
            else WidgetSky.draw(176, 160, 21.4225, 39.8262, at, shape)
            val v = PrayerWidget.views(app, next, now, size, hijri = "6 Rajab 1448 AH", sky = sky)
            save(app, v, wDp, hDp, file) { root ->
                // The countdown counts from the real clock; show what it would read at this time.
                val left = java.time.Duration.between(now, next!!.at)
                (root.findViewById<View>(R.id.countdown) as? Chronometer)?.let {
                    it.stop(); it.text = "in %d:%02d:%02d".format(left.toHours(), left.toMinutesPart(), left.toSecondsPart())
                }
            }
        }.onFailure { println("prayer ${file.name}: $it"); it.printStackTrace() }

        // The prayer widget through a day, at its usual 4x2 size.
        val date = java.time.LocalDate.of(2026, 12, 26)
        listOf("1-dawn" to "06:05", "2-morning" to "09:30", "3-midday" to "12:10", "4-afternoon" to "15:10", "5-sunset" to "17:35", "6-night" to "21:30").forEach { (name, time) ->
            prayer(date.atTime(java.time.LocalTime.parse(time)), PrayerWidget.Size.WIDE, 250, 130, File(day, "prayer-$name.png"))
        }
        val afternoon = date.atTime(15, 10)
        prayer(afternoon, PrayerWidget.Size.TALL, 250, 190, File(day, "prayer-size-tall.png"))
        prayer(afternoon, PrayerWidget.Size.ROW, 250, 80, File(day, "prayer-size-row.png"))
        prayer(afternoon, PrayerWidget.Size.STACK, 110, 120, File(day, "prayer-size-stack.png"))
        prayer(afternoon, PrayerWidget.Size.SMALL, 120, 50, File(day, "prayer-size-small.png"))

        // Preview images, each at its widget's starting size.
        prayer(afternoon, PrayerWidget.Size.WIDE, 250, 130, File(previews, "widget_preview_prayer.png"))
        // The sky a prayer widget shows before its first update, and in launchers that draw previewLayout.
        File(previews, "widget_sky_default.png").outputStream().use {
            WidgetSky.draw(384, 240, 21.4225, 39.8262, afternoon, WidgetSky.WIDE).compress(Bitmap.CompressFormat.PNG, 100, it)
        }
        runCatching {
            save(app, CalendarWidget.views(app, CalendarWidget.today(app, date), CalendarWidget.Size.WIDE), 200, 110, File(previews, "widget_preview_calendar.png"))
        }.onFailure { println("calendar: $it"); it.printStackTrace() }
        runCatching {
            val pick = DuaWidget.pick(app, afternoon.atZone(zone))
            save(app, DuaWidget.views(app, pick, DuaWidget.Size.LARGE, true), 250, 220, File(previews, "widget_preview_dua.png"))
        }.onFailure { println("dua: $it"); it.printStackTrace() }
        runCatching {
            save(app, QuranWidget.views(app, QuranWidget.suggest(s, afternoon.atZone(zone)), QuranWidget.Size.FULL), 250, 130, File(previews, "widget_preview_quran.png"))
        }.onFailure { println("quran: $it"); it.printStackTrace() }
        runCatching {
            save(app, QuranPlayerWidget.views(app, null, s, QuranPlayerWidget.Size.MEDIUM), 250, 150, File(previews, "widget_preview_player.png"))
        }.onFailure { println("player: $it"); it.printStackTrace() }
    }

    /** Lays the widget out at [wDp] by [hDp], rounds its corners as a launcher does, and saves it. */
    private fun save(app: FortressApp, v: RemoteViews, wDp: Int, hDp: Int, file: File, adjust: (View) -> Unit = {}) {
        val density = app.resources.displayMetrics.density
        val w = (wDp * density).roundToInt(); val h = (hDp * density).roundToInt()
        val host = FrameLayout(app)
        val root = v.apply(app, host)
        host.addView(root, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        adjust(root)
        host.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
        host.layout(0, 0, w, h)
        val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val r = 22 * density
        canvas.clipPath(Path().apply { addRoundRect(RectF(0f, 0f, w.toFloat(), h.toFloat()), r, r, Path.Direction.CW) })
        host.draw(canvas)
        file.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
        println("Saved ${file.path} (${w}x$h)")
    }
}
