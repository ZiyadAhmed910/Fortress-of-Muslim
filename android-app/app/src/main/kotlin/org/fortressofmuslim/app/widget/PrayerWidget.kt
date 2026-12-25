package org.fortressofmuslim.app.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import org.fortressofmuslim.app.R
import org.fortressofmuslim.app.data.AppSettings
import org.fortressofmuslim.app.data.Hijri
import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.core.ClockTime
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

/**
 * The next-prayer widget. Every size shows the next prayer's name and time; the countdown has a
 * line of its own, and the day's five times come in only where they fit. It is drawn from the
 * same calculation as the Prayer Times screen, and redrawn at each prayer time by an alarm.
 * The countdown is a Chronometer, so it ticks on the home screen without waking the app. Behind it
 * is the Prayer Times screen's sky as a still picture (WidgetSky), redrawn with each update.
 */
class PrayerWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = Widgets.updateAll(context)

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) = update(context)

    override fun onReceive(context: Context, intent: Intent) {
        // The shared refresh alarm lands here, and redraws every widget.
        if (intent.action == Widgets.ACTION_REFRESH) Widgets.updateAll(context) else super.onReceive(context, intent)
    }

    override fun onDisabled(context: Context) = Widgets.scheduleRefresh(context)

    data class Next(val key: String, val label: String, val at: ZonedDateTime, val day: LocalDate, val times: List<Triple<String, String, ClockTime?>>)

    enum class Size(val layout: Int, val size: SizeF) {
        SMALL(R.layout.widget_prayer_small, SizeF(100f, 40f)),
        STACK(R.layout.widget_prayer_stack, SizeF(100f, 110f)),
        // Wide but short, as some launchers (Samsung's) first draw a 4x2 widget: the five times still show.
        ROW(R.layout.widget_prayer_row, SizeF(200f, 76f)),
        WIDE(R.layout.widget_prayer, SizeF(240f, 130f)),
        TALL(R.layout.widget_prayer, SizeF(240f, 190f)),
    }

    companion object {
        /** The next of the five prayers after [now], with that day's times; null without a location. */
        fun next(s: AppSettings, now: ZonedDateTime = ZonedDateTime.now()): Next? {
            for (dayOffset in 0L..2L) {
                val date = now.toLocalDate().plusDays(dayOffset)
                val list = Widgets.day(s, date, now)?.prayers() ?: return null
                for ((key, label, time) in list) {
                    time ?: continue
                    val at = LocalDateTime.of(date, LocalTime.of(time.hours, time.minutes)).atZone(now.zone)
                    if (at.isAfter(now)) return Next(key, label, at, date, list)
                }
            }
            return null
        }

        fun update(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = Widgets.ids(context, PrayerWidget::class.java)
            if (ids.isEmpty()) return
            val s = Widgets.settings(context)
            val now = ZonedDateTime.now()
            val next = next(s, now)
            val hijri = runCatching { Hijri.of(now.toLocalDate(), Hijri.adjustment(s).days).toString() }.getOrNull()
            val place = s.place
            // From Android 12 the launcher clips the widget to its rounded background and picks a
            // size itself, so two pictures serve every size. Before that, one picture is drawn to
            // the widget's own shape with its corners rounded.
            val shared = if (place != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val local = now.toLocalDateTime()
                mapOf(
                    WidgetSky.WIDE to WidgetSky.draw(384, 240, place.latitude, place.longitude, local, WidgetSky.WIDE),
                    WidgetSky.SMALL to WidgetSky.draw(176, 160, place.latitude, place.longitude, local, WidgetSky.SMALL),
                )
            } else null
            for (id in ids) {
                manager.updateAppWidget(id, Widgets.responsive(context, manager, id, Size.entries.map { it.size }) { size ->
                    val chosen = Size.entries.first { it.size == size }
                    val sky = when {
                        place == null -> null
                        shared != null -> shared[shape(chosen)]
                        else -> runCatching { ownSky(context, manager, id, chosen, place.latitude, place.longitude, now) }.getOrNull()
                    }
                    views(context, next, now, chosen, hijri, sky)
                })
            }
        }

        /** Which of the two sky pictures a size uses: the small ones keep the land lower. */
        internal fun shape(size: Size) = if (size == Size.SMALL || size == Size.STACK) WidgetSky.SMALL else WidgetSky.WIDE

        /** Before Android 12: the sky at the widget's own size, with its corners rounded. */
        private fun ownSky(context: Context, manager: AppWidgetManager, id: Int, size: Size, latitude: Double, longitude: Double, now: ZonedDateTime): Bitmap {
            val o = manager.getAppWidgetOptions(id)
            val wDp = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0).takeIf { it > 0 }?.toFloat() ?: size.size.width
            val hDp = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0).takeIf { it > 0 }?.toFloat() ?: size.size.height
            // At most 1.6 pixels per dp keeps the picture small enough to send to the launcher.
            val scale = minOf(context.resources.displayMetrics.density, 1.6f)
            return WidgetSky.draw((wDp * scale).toInt(), (hDp * scale).toInt(), latitude, longitude, now.toLocalDateTime(), shape(size), cornerPx = 22 * scale)
        }

        internal fun views(context: Context, next: Next?, now: ZonedDateTime, size: Size, hijri: String? = null, sky: Bitmap? = null): RemoteViews {
            val v = RemoteViews(context.packageName, size.layout)
            v.setOnClickPendingIntent(R.id.widget_root, Widgets.open(context, "prayer", "prayer"))
            if (sky != null) v.setImageViewBitmap(R.id.sky, sky)
            if (next == null) {
                v.setTextViewText(R.id.name, "Prayer times")
                v.setTextViewText(R.id.time, "")
                v.setViewVisibility(R.id.countdown, View.GONE)
                v.setViewVisibility(R.id.row, View.GONE)
                v.setViewVisibility(R.id.message, View.VISIBLE)
                v.setTextViewText(R.id.date, "")
                return v
            }
            v.setViewVisibility(R.id.message, View.GONE)
            v.setTextViewText(R.id.name, next.label)
            v.setTextViewText(R.id.time, Reminders.clock(next.at))
            v.setTextViewText(
                R.id.date,
                if (next.day == now.toLocalDate()) "Today" else next.day.format(DateTimeFormatter.ofPattern("EEE d MMM", Locale.ENGLISH)),
            )
            val left = next.at.toInstant().toEpochMilli() - System.currentTimeMillis()
            v.setViewVisibility(R.id.countdown, View.VISIBLE)
            v.setChronometer(R.id.countdown, SystemClock.elapsedRealtime() + left, "in %s", true)
            v.setChronometerCountDown(R.id.countdown, true)
            if (size == Size.TALL && hijri != null) {
                v.setViewVisibility(R.id.hijri, View.VISIBLE)
                v.setTextViewText(R.id.hijri, hijri)
            }
            for ((key, _, time) in next.times) {
                val cell = cellId(key) ?: continue
                v.setTextViewText(timeId(key)!!, time?.let { "%d:%02d".format(if (it.hours % 12 == 0) 12 else it.hours % 12, it.minutes) } ?: "--:--")
                v.setInt(cell, "setBackgroundResource", if (key == next.key) R.drawable.widget_next_bg else 0)
            }
            return v
        }

        private fun cellId(key: String) = when (key) {
            "fajr" -> R.id.cell_fajr; "dhuhr" -> R.id.cell_dhuhr; "asr" -> R.id.cell_asr
            "maghrib" -> R.id.cell_maghrib; "isha" -> R.id.cell_isha; else -> null
        }

        private fun timeId(key: String) = when (key) {
            "fajr" -> R.id.time_fajr; "dhuhr" -> R.id.time_dhuhr; "asr" -> R.id.time_asr
            "maghrib" -> R.id.time_maghrib; "isha" -> R.id.time_isha; else -> null
        }
    }
}
