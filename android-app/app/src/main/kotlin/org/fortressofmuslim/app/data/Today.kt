package org.fortressofmuslim.app.data

import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.core.DayTimes
import org.fortressofmuslim.core.NextPrayer
import org.fortressofmuslim.core.PrayerTimes
import java.time.LocalDate
import java.time.LocalTime

/** Today's prayer times for the saved place and method, or null before a location is set. */
fun todayTimes(s: AppSettings, date: LocalDate = LocalDate.now()): DayTimes? {
    val place = s.place ?: return null
    return PrayerTimes.compute(place.latitude, place.longitude, date, Reminders.offsetHours(date), s.method, s.asr, s.highLatitude)
}

fun nextPrayer(s: AppSettings): NextPrayer? {
    val times = todayTimes(s) ?: return null
    val now = LocalTime.now()
    return PrayerTimes.next(times, now.hour + now.minute / 60.0 + now.second / 3600.0)
}

fun minutesLabel(minutes: Int): String {
    val h = minutes / 60
    val m = minutes % 60
    return when {
        h == 0 -> "in $m min"
        m == 0 -> "in $h h"
        else -> "in $h h $m min"
    }
}
