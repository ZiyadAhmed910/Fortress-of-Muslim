package org.fortressofmuslim.app.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.graphics.Color
import android.os.Bundle
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.R
import org.fortressofmuslim.app.data.Hijri
import org.fortressofmuslim.app.data.HijriDate
import org.fortressofmuslim.app.data.UpcomingEvent
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

/**
 * The Hijri calendar widget: today's Hijri date with the normal date, the next Islamic date with
 * the days left (from the same list as the Calendar screen), and the month at the largest size.
 */
class CalendarWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = Widgets.updateAll(context)

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) = update(context)

    override fun onDisabled(context: Context) = Widgets.scheduleRefresh(context)

    data class Today(val date: LocalDate, val hijri: HijriDate, val next: UpcomingEvent?, val month: List<Pair<LocalDate, HijriDate>>, val eventDays: Set<LocalDate>)

    enum class Size(val layout: Int, val size: SizeF) {
        SMALL(R.layout.widget_calendar_small, SizeF(100f, 40f)),
        SMALL_EVENT(R.layout.widget_calendar_small, SizeF(100f, 130f)),
        WIDE(R.layout.widget_calendar, SizeF(200f, 100f)),
        MONTH(R.layout.widget_calendar, SizeF(200f, 250f)),
    }

    companion object {
        fun today(context: Context, date: LocalDate = LocalDate.now()): Today {
            val s = Widgets.settings(context)
            val adjust = runCatching { Hijri.adjustment(s).days }.getOrDefault(0)
            val hijri = Hijri.of(date, adjust)
            val events = runCatching { FortressApp.instance.content.hijriEvents }.getOrDefault(emptyList())
            val upcoming = Hijri.upcoming(events, date, adjust)
            // This Hijri month, from its 1st to its last day.
            val first = date.minusDays((hijri.day - 1).toLong())
            val month = (0L..30L).map { first.plusDays(it) }.map { it to Hijri.of(it, adjust) }.filter { it.second.month == hijri.month }
            val eventDays = upcoming.map { it.date }.toSet()
            return Today(date, hijri, upcoming.firstOrNull(), month, eventDays)
        }

        fun update(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = Widgets.ids(context, CalendarWidget::class.java)
            if (ids.isEmpty()) return
            val t = today(context)
            for (id in ids) {
                manager.updateAppWidget(id, Widgets.responsive(context, manager, id, Size.entries.map { it.size }) { size ->
                    views(context, t, Size.entries.first { it.size == size })
                })
            }
        }

        fun eventText(e: UpcomingEvent): String = "${e.event.name} · ${Hijri.countdown(e.daysUntil)}"

        internal fun views(context: Context, t: Today, size: Size): RemoteViews {
            val v = RemoteViews(context.packageName, size.layout)
            v.setOnClickPendingIntent(R.id.widget_root, Widgets.open(context, "calendar", "calendar"))
            v.setTextViewText(R.id.cal_day, t.hijri.day.toString())
            v.setTextViewText(R.id.cal_month, "${t.hijri.monthName} ${t.hijri.year}")
            v.setTextViewText(R.id.cal_greg, t.date.format(DateTimeFormatter.ofPattern("EEEE d MMMM", Locale.ENGLISH)))
            val event = t.next?.let(::eventText)
            if (size == Size.SMALL) {
                v.setViewVisibility(R.id.cal_event, View.GONE)
            } else {
                v.setViewVisibility(R.id.cal_event, if (event != null) View.VISIBLE else View.GONE)
                v.setTextViewText(R.id.cal_event, event ?: "")
            }
            if (size == Size.WIDE || size == Size.MONTH) {
                val white = t.hijri.day in 13..15
                v.setViewVisibility(R.id.cal_note, if (white) View.VISIBLE else View.GONE)
                if (white) v.setTextViewText(R.id.cal_note, "One of the white days, the 13th to 15th.")
            }
            if (size == Size.MONTH) {
                v.setViewVisibility(R.id.cal_grid, View.VISIBLE)
                // Weeks start on Sunday. Column of the 1st, then the days in order.
                val lead = t.month.first().first.dayOfWeek.let { if (it == DayOfWeek.SUNDAY) 0 else it.value }
                val weeks = (lead + t.month.size + 6) / 7
                for (r in 0 until 6) v.setViewVisibility(weekId(r), if (r < weeks) View.VISIBLE else View.GONE)
                for (i in 0 until 42) {
                    val cell = dayId(i)
                    val entry = t.month.getOrNull(i - lead)
                    v.setTextViewText(cell, entry?.second?.day?.toString() ?: "")
                    val today = entry?.first == t.date
                    val white = entry != null && entry.second.day in 13..15
                    v.setInt(
                        cell, "setBackgroundResource",
                        when {
                            today -> R.drawable.widget_next_bg
                            entry != null && entry.first in t.eventDays -> R.drawable.widget_event_bg
                            else -> 0
                        },
                    )
                    v.setTextColor(cell, if (white) Color.parseColor("#FFE7C581") else Color.parseColor("#FFFFF0C5"))
                }
            }
            return v
        }

        private fun weekId(r: Int) = listOf(R.id.cal_week0, R.id.cal_week1, R.id.cal_week2, R.id.cal_week3, R.id.cal_week4, R.id.cal_week5)[r]

        private val dayIds = intArrayOf(
            R.id.cal_d0, R.id.cal_d1, R.id.cal_d2, R.id.cal_d3, R.id.cal_d4, R.id.cal_d5, R.id.cal_d6,
            R.id.cal_d7, R.id.cal_d8, R.id.cal_d9, R.id.cal_d10, R.id.cal_d11, R.id.cal_d12, R.id.cal_d13,
            R.id.cal_d14, R.id.cal_d15, R.id.cal_d16, R.id.cal_d17, R.id.cal_d18, R.id.cal_d19, R.id.cal_d20,
            R.id.cal_d21, R.id.cal_d22, R.id.cal_d23, R.id.cal_d24, R.id.cal_d25, R.id.cal_d26, R.id.cal_d27,
            R.id.cal_d28, R.id.cal_d29, R.id.cal_d30, R.id.cal_d31, R.id.cal_d32, R.id.cal_d33, R.id.cal_d34,
            R.id.cal_d35, R.id.cal_d36, R.id.cal_d37, R.id.cal_d38, R.id.cal_d39, R.id.cal_d40, R.id.cal_d41,
        )

        private fun dayId(i: Int) = dayIds[i]
    }
}
