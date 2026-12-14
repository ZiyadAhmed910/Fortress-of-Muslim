package org.fortressofmuslim.app.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.R
import org.fortressofmuslim.app.data.AppSettings
import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.core.ClockTime
import org.fortressofmuslim.core.PrayerTimes
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

/**
 * The next-prayer widget. It is drawn from the same calculation as the Prayer Times screen, and
 * redrawn at each prayer time by an alarm, after settings change, and every 30 minutes as a backstop.
 * The countdown is a Chronometer, so it ticks on the home screen without waking the app.
 */
class PrayerWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = update(context)

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) = update(context)

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == ACTION_REFRESH) update(context) else super.onReceive(context, intent)
    }

    override fun onDisabled(context: Context) {
        context.getSystemService(AlarmManager::class.java).cancel(refreshIntent(context))
    }

    data class Next(val key: String, val label: String, val at: ZonedDateTime, val day: LocalDate, val times: List<Triple<String, String, ClockTime?>>)

    companion object {
        const val ACTION_REFRESH = "org.fortressofmuslim.app.widget.REFRESH"

        /** The next of the five prayers after [now], with that day's times; null without a location. */
        fun next(s: AppSettings, now: ZonedDateTime = ZonedDateTime.now()): Next? {
            val place = s.place ?: return null
            for (dayOffset in 0L..2L) {
                val date = now.toLocalDate().plusDays(dayOffset)
                val t = PrayerTimes.compute(place.latitude, place.longitude, date, Reminders.offsetHours(date, now.zone), s.method, s.asr, s.highLatitude)
                val list = t.prayers()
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
            val ids = manager.getAppWidgetIds(ComponentName(context, PrayerWidget::class.java))
            if (ids.isEmpty()) return
            val s = (context.applicationContext as FortressApp).settings.current
            val now = ZonedDateTime.now()
            val next = next(s, now)
            for (id in ids) {
                val minHeight = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110)
                manager.updateAppWidget(id, views(context, next, now, showRow = minHeight >= 96))
            }
            scheduleRefresh(context, next)
        }

        internal fun views(context: Context, next: Next?, now: ZonedDateTime, showRow: Boolean): RemoteViews {
            val v = RemoteViews(context.packageName, R.layout.widget_prayer)
            v.setOnClickPendingIntent(R.id.widget_root, Reminders.openPrayer(context, "widget"))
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
            v.setViewVisibility(R.id.row, if (showRow) View.VISIBLE else View.GONE)
            for ((key, _, time) in next.times) {
                val cell = cellId(key) ?: continue
                v.setTextViewText(timeId(key)!!, time?.let { "%d:%02d".format(if (it.hours % 12 == 0) 12 else it.hours % 12, it.minutes) } ?: "--:--")
                if (key == next.key) v.setInt(cell, "setBackgroundResource", R.drawable.widget_next_bg)
                else v.setInt(cell, "setBackgroundResource", 0)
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

        private fun refreshIntent(context: Context): PendingIntent = PendingIntent.getBroadcast(
            context, 9201, Intent(context, PrayerWidget::class.java).setAction(ACTION_REFRESH),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )

        /** Redraw the moment the next prayer comes in. No wake-up: if the screen is off, it waits. */
        private fun scheduleRefresh(context: Context, next: Next?) {
            val alarms = context.getSystemService(AlarmManager::class.java)
            val pi = refreshIntent(context)
            alarms.cancel(pi)
            val at = next?.at?.toInstant()?.toEpochMilli()?.plus(1_000) ?: return
            if (Reminders.canUseExactAlarms(context)) alarms.setExact(AlarmManager.RTC, at, pi)
            else alarms.setWindow(AlarmManager.RTC, at, 60_000, pi)
        }
    }
}
