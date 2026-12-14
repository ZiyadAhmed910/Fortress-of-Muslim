package org.fortressofmuslim.app.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.SizeF
import android.widget.RemoteViews
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.AppSettings
import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.core.DayTimes
import org.fortressofmuslim.core.PrayerTimes
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZonedDateTime

/**
 * What the four home-screen widgets share: drawing each size from its own layout, and one alarm
 * that redraws them all at the next prayer time or midnight, whichever comes first.
 */
object Widgets {
    const val ACTION_REFRESH = "org.fortressofmuslim.app.widget.REFRESH"

    fun updateAll(context: Context) {
        runCatching { PrayerWidget.update(context) }
        runCatching { CalendarWidget.update(context) }
        runCatching { DuaWidget.update(context) }
        runCatching { QuranWidget.update(context) }
        runCatching { QuranPlayerWidget.update(context) }
        scheduleRefresh(context)
    }

    fun ids(context: Context, cls: Class<*>): IntArray {
        val manager = AppWidgetManager.getInstance(context) ?: return IntArray(0)
        return manager.getAppWidgetIds(ComponentName(context, cls))
    }

    fun settings(context: Context): AppSettings = (context.applicationContext as FortressApp).settings.current

    /**
     * One RemoteViews per size. From Android 12 the launcher picks the largest that fits the
     * widget as it is drawn, so a resize needs no redraw; before that we pick from its options.
     */
    fun responsive(context: Context, manager: AppWidgetManager, id: Int, sizes: List<SizeF>, build: (SizeF) -> RemoteViews): RemoteViews {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) return RemoteViews(sizes.associateWith(build))
        val o = manager.getAppWidgetOptions(id)
        // Portrait: the narrowest width and the tallest height.
        val w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0).toFloat()
        val h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0).toFloat()
        val fits = sizes.filter { it.width <= w && it.height <= h }
        return build(fits.maxByOrNull { it.width * it.height } ?: sizes.minBy { it.width * it.height })
    }

    /** The day's prayer times where the person is, or null without a location. */
    fun day(s: AppSettings, date: LocalDate, now: ZonedDateTime): DayTimes? {
        val place = s.place ?: return null
        return PrayerTimes.compute(place.latitude, place.longitude, date, Reminders.offsetHours(date, now.zone), s.method, s.asr, s.highLatitude)
    }

    fun at(date: LocalDate, hours: Int, minutes: Int, now: ZonedDateTime): ZonedDateTime =
        LocalDateTime.of(date, LocalTime.of(hours, minutes)).atZone(now.zone)

    fun open(context: Context, key: String, screen: String): PendingIntent = Reminders.openPrayer(context, "widget-$key", screen)

    fun broadcast(context: Context, cls: Class<*>, action: String, code: Int): PendingIntent = PendingIntent.getBroadcast(
        context, code, Intent(context, cls).setAction(action),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    private fun refreshIntent(context: Context): PendingIntent = broadcast(context, PrayerWidget::class.java, ACTION_REFRESH, 9201)

    private fun anyPlaced(context: Context) = listOf(PrayerWidget::class.java, CalendarWidget::class.java, DuaWidget::class.java, QuranWidget::class.java)
        .any { ids(context, it).isNotEmpty() }

    /** Redraw at the next prayer or midnight. No wake-up: if the screen is off, it waits. */
    fun scheduleRefresh(context: Context) {
        val alarms = context.getSystemService(AlarmManager::class.java)
        val pi = refreshIntent(context)
        alarms.cancel(pi)
        if (!anyPlaced(context)) return
        val now = ZonedDateTime.now()
        val midnight = now.toLocalDate().plusDays(1).atStartOfDay(now.zone)
        val prayer = PrayerWidget.next(settings(context), now)?.at
        val at = (if (prayer != null && prayer.isBefore(midnight)) prayer else midnight).toInstant().toEpochMilli() + 1_000
        if (Reminders.canUseExactAlarms(context)) alarms.setExact(AlarmManager.RTC, at, pi)
        else alarms.setWindow(AlarmManager.RTC, at, 60_000, pi)
    }
}
