package org.fortressofmuslim.app.reminders

import org.fortressofmuslim.app.data.AppSettings
import org.fortressofmuslim.app.data.Hijri
import org.fortressofmuslim.core.HijriEvent
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.format.TextStyle
import java.util.Locale

/**
 * The Sunnah reminders' rules: which days are recommended for fasting, and what each reminder says.
 * Times come from Reminders, which works them out from the prayer times.
 */
object Sunnah {
    data class Message(val title: String, val body: String)

    /** Each Sunnah reminder, with its label and description for Settings. */
    val kinds = listOf(
        Triple("mulk", "Surah Al-Mulk after Isha", "30 minutes after Isha, with a button to play it."),
        Triple("kahf", "Surah Al-Kahf on Friday", "An hour after sunrise on Friday."),
        Triple("sleep", "Before sleep", "Ayat al-Kursi, the last two ayahs of Al-Baqarah and the three Quls, at 10:30 PM or an hour after Isha if that is later."),
        Triple("fasting", "Sunnah fasts", "The evening before Mondays, Thursdays, the white days, Arafah and Ashura. Not in Ramadan or on the days not to fast."),
        Triple("events", "Islamic dates", "The evening before Ramadan, Eid, Arafah, Ashura and the new year."),
        Triple("tahajjud", "Tahajjud", "At the start of the last third of the night."),
    )

    fun enabled(kind: String, s: AppSettings): Boolean = when (kind) {
        "mulk" -> s.sunnahMulk
        "kahf" -> s.sunnahKahf
        "sleep" -> s.sunnahSleep
        "fasting" -> s.sunnahFasting
        "events" -> s.sunnahEvents
        "tahajjud" -> s.sunnahTahajjud
        else -> false
    }

    /** Why [date] is a recommended fast, or null if it isn't one (or is a day not to fast). */
    fun fastFor(date: LocalDate, adjustDays: Int): Message? {
        val h = Hijri.of(date, adjustDays)
        // Eid al-Fitr, Eid al-Adha and the three days after it are not fasted; Ramadan is fasted anyway.
        if (h.month == 9) return null
        if (h.month == 10 && h.day == 1) return null
        if (h.month == 12 && h.day in 10..13) return null
        val weekday = date.dayOfWeek.getDisplayName(TextStyle.FULL, Locale.ENGLISH)
        return when {
            h.month == 12 && h.day == 9 -> Message("Tomorrow is the Day of Arafah", "A day to fast, for those not on Hajj.")
            h.month == 1 && h.day == 10 -> Message("Tomorrow is Ashura", "The 10th of Muharram, a Sunnah fast.")
            h.month == 1 && h.day == 9 -> Message("Tomorrow is the 9th of Muharram", "Fasting it with Ashura, the day after, is Sunnah.")
            h.day == 13 -> Message("The white days start tomorrow", "The 13th, 14th and 15th of ${h.monthName}, Sunnah days to fast.")
            date.dayOfWeek == DayOfWeek.MONDAY || date.dayOfWeek == DayOfWeek.THURSDAY ->
                Message("Tomorrow is $weekday", "A Sunnah day to fast.")
            else -> null
        }
    }

    fun event(e: HijriEvent): Message = when (e.key) {
        "ramadan" -> Message("Ramadan is expected tomorrow", "Ramadan should begin tomorrow, depending on the moon sighting where you are.")
        "eid-al-fitr" -> Message("Eid al-Fitr is expected tomorrow", "Depending on the moon sighting where you are.")
        "eid-al-adha" -> Message("Eid al-Adha is tomorrow", "The day after Arafah.")
        else -> Message("${e.name} is tomorrow", "${Hijri.monthDayText(e.month, e.day)}.")
    }

    val mulk = Message("Surah Al-Mulk", "Recite or listen to Al-Mulk before you sleep.")
    val kahf = Message("Surah Al-Kahf", "It's Friday. Recite or listen to Al-Kahf today.")
    val sleep = Message("Before you sleep", "Ayat al-Kursi, the last two ayahs of Al-Baqarah, and the three Quls.")
    val tahajjud = Message("The last third of the night", "A good time for Tahajjud and dua.")
}
