package org.fortressofmuslim.app.reminders

import android.app.AlarmManager
import android.app.Notification
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.MainActivity
import org.fortressofmuslim.app.R
import org.fortressofmuslim.app.data.AppSettings
import org.fortressofmuslim.app.data.Hijri
import org.fortressofmuslim.core.ClockTime
import org.fortressofmuslim.core.PrayerTimes
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZonedDateTime

/**
 * Prayer and adhkar reminders on AlarmManager, so they fire with the app closed (the PWA's only
 * fire while the page is open). Each kind keeps one alarm for its next occurrence; when it fires,
 * the receiver posts the notification and schedules the next one. Morning and evening adhkar come
 * 15 minutes after Fajr and Asr, as in the PWA.
 */
object Reminders {
    val prayerKinds = listOf("fajr" to "Fajr", "dhuhr" to "Dhuhr", "asr" to "Asr", "maghrib" to "Maghrib", "isha" to "Isha")
    private const val ADHKAR_OFFSET_MINUTES = 15L
    private val sunnahKinds = Sunnah.kinds.map { it.first }
    private val allKinds = prayerKinds.map { it.first } + listOf("morning", "evening") + sunnahKinds + "test"

    fun offsetHours(date: LocalDate, zone: ZoneId = ZoneId.systemDefault()): Double =
        zone.rules.getOffset(date.atTime(12, 0).atZone(zone).toInstant()).totalSeconds / 3600.0

    private fun at(date: LocalDate, time: ClockTime?, zone: ZoneId): ZonedDateTime? =
        time?.let { LocalDateTime.of(date, java.time.LocalTime.of(it.hours, it.minutes)).atZone(zone) }

    private fun clockAt(date: LocalDate, hour: Int, minute: Int, zone: ZoneId) = LocalDateTime.of(date, java.time.LocalTime.of(hour, minute)).atZone(zone)

    private fun later(a: ZonedDateTime?, b: ZonedDateTime?) = if (a == null) b else if (b == null) a else maxOf(a, b)

    /** When [kind] next happens after [now], or null if it can't be worked out (no location). */
    fun nextTime(kind: String, s: AppSettings, now: ZonedDateTime = ZonedDateTime.now()): ZonedDateTime? {
        val place = s.place ?: return null
        val zone = now.zone
        val adjust = runCatching { Hijri.adjustment(s).days }.getOrDefault(0)
        fun day(date: LocalDate) =
            PrayerTimes.compute(place.latitude, place.longitude, date, offsetHours(date, zone), s.method, s.asr, s.highLatitude)
        val horizon = if (kind == "events") 400L else if (kind == "fasting") 10L else 8L
        for (dayOffset in 0L..horizon) {
            val date = now.toLocalDate().plusDays(dayOffset)
            val time = when (kind) {
                "fajr", "dhuhr", "asr", "maghrib", "isha", "morning", "evening", "mulk", "sleep", "kahf", "tahajjud" -> {
                    val t = day(date)
                    when (kind) {
                        "fajr" -> at(date, t.fajr, zone)
                        "dhuhr" -> at(date, t.dhuhr, zone)
                        "asr" -> at(date, t.asr, zone)
                        "maghrib" -> at(date, t.maghrib, zone)
                        "isha" -> at(date, t.isha, zone)
                        "morning" -> at(date, t.fajr, zone)?.plusMinutes(ADHKAR_OFFSET_MINUTES)
                        "evening" -> at(date, t.asr, zone)?.plusMinutes(ADHKAR_OFFSET_MINUTES)
                        "mulk" -> at(date, t.isha, zone)?.plusMinutes(30)
                        "sleep" -> later(clockAt(date, 22, 30, zone), at(date, t.isha, zone)?.plusMinutes(60))
                        "kahf" -> if (date.dayOfWeek != java.time.DayOfWeek.FRIDAY) null
                            else (at(date, t.sunrise, zone) ?: at(date, t.fajr, zone)?.plusMinutes(30))?.plusMinutes(60)
                        else -> { // tahajjud: the last third of the night from this Maghrib to the next Fajr
                            val maghrib = at(date, t.maghrib, zone)
                            val fajr = at(date.plusDays(1), day(date.plusDays(1)).fajr, zone)
                            if (maghrib == null || fajr == null) null
                            else fajr.minusSeconds(java.time.Duration.between(maghrib, fajr).seconds / 3)
                        }
                    }
                }
                // The evening before: 9 PM, or 15 minutes after Isha if that is later.
                "fasting", "events" -> {
                    val tomorrow = date.plusDays(1)
                    val due = when (kind) {
                        "fasting" -> Sunnah.fastFor(tomorrow, adjust) != null
                        else -> eventOn(tomorrow, s, adjust) != null
                    }
                    if (!due) null else later(clockAt(date, 21, 0, zone), at(date, day(date).isha, zone)?.plusMinutes(15))
                }
                else -> null
            }
            if (time != null && time.isAfter(now)) return time
        }
        return null
    }

    /** The Islamic date on [date] that the events reminder speaks of. Arafah and Ashura come with the fasting reminder when that is on. */
    fun eventOn(date: LocalDate, s: AppSettings, adjust: Int): org.fortressofmuslim.core.HijriEvent? {
        val h = Hijri.of(date, adjust)
        val events = runCatching { FortressApp.instance.content.hijriEvents }.getOrDefault(emptyList())
        return events.firstOrNull { it.month == h.month && it.day == h.day && !(s.sunnahFasting && s.remindersEnabled && it.key in listOf("arafah", "ashura")) }
    }

    fun enabled(kind: String, s: AppSettings): Boolean = s.remindersEnabled && when (kind) {
        "morning" -> s.morningAdhkar
        "evening" -> s.eveningAdhkar
        in sunnahKinds -> Sunnah.enabled(kind, s)
        "test" -> false
        else -> kind in s.prayerReminders
    }

    fun label(kind: String): String = prayerKinds.firstOrNull { it.first == kind }?.second ?: when (kind) {
        "morning" -> "Morning adhkar"
        "evening" -> "Evening adhkar"
        "mulk" -> "Surah Al-Mulk"
        "kahf" -> "Surah Al-Kahf"
        "sleep" -> "Before sleep"
        "fasting" -> "Sunnah fast"
        "events" -> "Islamic date"
        "tahajjud" -> "Tahajjud"
        else -> kind
    }

    /** The soonest reminder that is switched on, for Settings. */
    fun nextReminder(s: AppSettings, now: ZonedDateTime = ZonedDateTime.now()): Pair<String, ZonedDateTime>? =
        allKinds.filter { enabled(it, s) }.mapNotNull { k -> nextTime(k, s, now)?.let { label(k) to it } }.minByOrNull { it.second }

    private fun pending(context: Context, kind: String, create: Boolean): PendingIntent? {
        val intent = Intent(context, ReminderReceiver::class.java).putExtra(EXTRA_KIND, kind).setAction("reminder.$kind")
        val flags = PendingIntent.FLAG_IMMUTABLE or if (create) PendingIntent.FLAG_UPDATE_CURRENT else PendingIntent.FLAG_NO_CREATE
        return PendingIntent.getBroadcast(context, allKinds.indexOf(kind), intent, flags)
    }

    fun canUseExactAlarms(context: Context): Boolean {
        val alarms = context.getSystemService(AlarmManager::class.java)
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    }

    fun notificationsAllowed(context: Context): Boolean = NotificationManagerCompat.from(context).areNotificationsEnabled()

    /** Whether the phone may pause the app to save battery (Samsung's "Optimized" or "Restricted"). */
    fun batteryRestricted(context: Context): Boolean =
        !context.getSystemService(android.os.PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName)

    private fun set(context: Context, millis: Long, pi: PendingIntent) {
        val alarms = context.getSystemService(AlarmManager::class.java)
        // Exact alarms are off by default for new installs on Android 14+. Without them the
        // reminder still comes, but the phone may hold it back for a while.
        if (canUseExactAlarms(context)) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, millis, pi)
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, millis, pi)
    }

    /** A test reminder in ten seconds, through the same alarm and notification as the real ones. */
    fun sendTest(context: Context) {
        val pi = pending(context, "test", create = true) ?: return
        set(context, System.currentTimeMillis() + 10_000, pi)
    }

    /** Re-plans every reminder from the current settings. Safe to call any time. */
    fun schedule(context: Context) {
        val app = context.applicationContext as FortressApp
        val s = app.settings.current
        val alarms = context.getSystemService(AlarmManager::class.java)
        for (kind in allKinds) {
            if (kind == "test") continue
            pending(context, kind, create = false)?.let { alarms.cancel(it) }
            if (!enabled(kind, s)) continue
            val time = nextTime(kind, s) ?: continue
            val pi = pending(context, kind, create = true) ?: continue
            set(context, time.toInstant().toEpochMilli(), pi)
        }
        if (s.adhan) app.scope.launch { Adhan.ensureDownloaded(app) }
        org.fortressofmuslim.app.widget.Widgets.updateAll(context)
    }

    fun clock(time: ZonedDateTime): String = ClockTime(time.hour, time.minute, time.hour + time.minute / 60.0).format12()

    fun openPrayer(context: Context, kind: String, screen: String = "prayer"): PendingIntent = PendingIntent.getActivity(
        context, kind.hashCode(),
        Intent(context, MainActivity::class.java).putExtra(EXTRA_SCREEN, screen)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    /** The website's wording: "Asr — 3:12 PM", "It is time for Asr." */
    fun prayerNotification(context: Context, kind: String, label: String, clock: String, silent: Boolean): Notification =
        NotificationCompat.Builder(context, FortressApp.CHANNEL_PRAYER)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("$label — $clock")
            .setContentText("It is time for $label.")
            .setContentIntent(openPrayer(context, kind))
            .setAutoCancel(true)
            .setSilent(silent)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .build()

    fun sunnahNotification(context: Context, kind: String, m: Sunnah.Message, play: Int? = null): Notification {
        val screen = when (kind) { "sleep" -> "duas/sleep"; "fasting", "events" -> "calendar"; else -> play?.let { "surah/$it" } ?: "home" }
        val b = NotificationCompat.Builder(context, FortressApp.CHANNEL_SUNNAH)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(m.title)
            .setContentText(m.body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(m.body))
            .setContentIntent(openPrayer(context, kind, screen))
            .setAutoCancel(true)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
        if (play != null) b.addAction(0, "Play", openPrayer(context, "$kind-play", "play/$play"))
        return b.build()
    }

    fun adhkarNotification(context: Context, kind: String, title: String, body: String, screen: String): Notification =
        NotificationCompat.Builder(context, FortressApp.CHANNEL_ADHKAR)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(body)
            .setContentIntent(openPrayer(context, kind, screen))
            .setAutoCancel(true)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .build()

    const val EXTRA_KIND = "kind"
    const val EXTRA_SCREEN = "screen"
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val kind = intent.getStringExtra(Reminders.EXTRA_KIND) ?: return
        val app = context.applicationContext as FortressApp
        val s = app.settings.current
        val notification = when (kind) {
            "morning" -> Reminders.adhkarNotification(context, kind, "Morning adhkar", "Time for your morning remembrances.", "duas/morning")
            "evening" -> Reminders.adhkarNotification(context, kind, "Evening adhkar", "Time for your evening remembrances.", "duas/evening")
            "test" -> NotificationCompat.Builder(context, FortressApp.CHANNEL_PRAYER)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle("Reminders are working")
                .setContentText("This is how each prayer reminder will arrive.")
                .setContentIntent(Reminders.openPrayer(context, "test"))
                .setAutoCancel(true)
                .build()
            "mulk" -> Reminders.sunnahNotification(context, kind, Sunnah.mulk, play = 67)
            "kahf" -> Reminders.sunnahNotification(context, kind, Sunnah.kahf, play = 18)
            "sleep" -> Reminders.sunnahNotification(context, kind, Sunnah.sleep)
            "tahajjud" -> Reminders.sunnahNotification(context, kind, Sunnah.tahajjud)
            "fasting", "events" -> {
                val adjust = runCatching { Hijri.adjustment(s).days }.getOrDefault(0)
                // Fired the evening before, so "tomorrow" is the day the reminder is about.
                val tomorrow = java.time.LocalDate.now().plusDays(1)
                val m = if (kind == "fasting") Sunnah.fastFor(tomorrow, adjust) else Reminders.eventOn(tomorrow, s, adjust)?.let(Sunnah::event)
                m?.let { Reminders.sunnahNotification(context, kind, it) }
            }
            else -> {
                val label = Reminders.prayerKinds.firstOrNull { it.first == kind }?.second ?: kind
                val clock = Reminders.clock(java.time.ZonedDateTime.now())
                if (s.adhan && Adhan.phoneRings(context)) {
                    // The adhan service shows its own notification with a Stop button, and leaves
                    // the usual one behind when it ends.
                    val started = runCatching { Adhan.start(context, kind, label, clock) }.isSuccess
                    if (started) null else Reminders.prayerNotification(context, kind, label, clock, silent = false)
                } else {
                    Reminders.prayerNotification(context, kind, label, clock, silent = false)
                }
            }
        }
        if (notification != null) runCatching { NotificationManagerCompat.from(context).notify(kind.hashCode(), notification) }
        if (kind == "test") return
        val result = goAsync()
        CoroutineScope(Dispatchers.Default).launch {
            try { Reminders.schedule(app) } finally { result.finish() }
        }
    }
}

/** After a reboot, an app update, or a clock or time-zone change, plan the reminders again. */
class RescheduleReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Reminders.schedule(context)
    }
}
