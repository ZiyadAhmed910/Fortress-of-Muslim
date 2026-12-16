package org.fortressofmuslim.app.data

import android.icu.util.IslamicCalendar
import android.icu.util.TimeZone
import org.fortressofmuslim.core.HijriAdjustment
import org.fortressofmuslim.core.HijriEvent
import org.fortressofmuslim.core.HijriRegions
import java.time.LocalDate
import java.time.ZoneOffset

data class HijriDate(val year: Int, val month: Int, val day: Int) {
    val monthName get() = HijriRegions.months[month - 1]
    override fun toString() = "$day $monthName $year AH"
}

data class UpcomingEvent(val event: HijriEvent, val date: LocalDate, val daysUntil: Long, val hijri: HijriDate)

/**
 * The Umm al-Qura calendar from the platform (the same one the PWA gets from Intl), shifted by the
 * region's or the person's adjustment.
 */
object Hijri {
    fun of(date: LocalDate, adjustDays: Int): HijriDate {
        val cal = IslamicCalendar(TimeZone.GMT_ZONE)
        cal.calculationType = IslamicCalendar.CalculationType.ISLAMIC_UMALQURA
        cal.timeInMillis = date.plusDays(adjustDays.toLong()).atTime(12, 0).toInstant(ZoneOffset.UTC).toEpochMilli()
        return HijriDate(cal.get(IslamicCalendar.YEAR), cal.get(IslamicCalendar.MONTH) + 1, cal.get(IslamicCalendar.DAY_OF_MONTH))
    }

    fun adjustment(s: AppSettings): HijriAdjustment = HijriRegions.resolve(
        s.hijriAdjust, s.place?.latitude, s.place?.longitude, java.util.TimeZone.getDefault().id,
    )

    fun upcoming(events: List<HijriEvent>, from: LocalDate, adjustDays: Int): List<UpcomingEvent> {
        val found = LinkedHashMap<String, UpcomingEvent>()
        for (offset in 0L..390L) {
            val date = from.plusDays(offset)
            val h = of(date, adjustDays)
            events.filter { it.month == h.month && it.day == h.day && it.key !in found }.forEach {
                found[it.key] = UpcomingEvent(it, date, offset, h)
            }
            if (found.size == events.size) break
        }
        return found.values.sortedBy { it.daysUntil }
    }

    fun monthDayText(month: Int, day: Int) = "$day ${HijriRegions.months[month - 1]}"

    fun countdown(days: Long): String = when (days) {
        0L -> "Today"
        1L -> "Tomorrow"
        else -> "in $days days"
    }
}
