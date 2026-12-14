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
import org.fortressofmuslim.app.widget.PrayerWidget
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
    private val allKinds = prayerKinds.map { it.first } + listOf("morning", "evening")

    fun offsetHours(date: LocalDate, zone: ZoneId = ZoneId.systemDefault()): Double =
        zone.rules.getOffset(date.atTime(12, 0).atZone(zone).toInstant()).totalSeconds / 3600.0

    private fun at(date: LocalDate, time: ClockTime?, zone: ZoneId): ZonedDateTime? =
        time?.let { LocalDateTime.of(date, java.time.LocalTime.of(it.hours, it.minutes)).atZone(zone) }

    /** When [kind] next happens after [now], or null if it can't be worked out (no location). */
    fun nextTime(kind: String, s: AppSettings, now: ZonedDateTime = ZonedDateTime.now()): ZonedDateTime? {
        val place = s.place ?: return null
        val zone = now.zone
        for (dayOffset in 0L..2L) {
            val date = now.toLocalDate().plusDays(dayOffset)
            val t = PrayerTimes.compute(place.latitude, place.longitude, date, offsetHours(date, zone), s.method, s.asr, s.highLatitude)
            val time = when (kind) {
                "fajr" -> at(date, t.fajr, zone)
                "dhuhr" -> at(date, t.dhuhr, zone)
                "asr" -> at(date, t.asr, zone)
                "maghrib" -> at(date, t.maghrib, zone)
                "isha" -> at(date, t.isha, zone)
                "morning" -> at(date, t.fajr, zone)?.plusMinutes(ADHKAR_OFFSET_MINUTES)
                "evening" -> at(date, t.asr, zone)?.plusMinutes(ADHKAR_OFFSET_MINUTES)
                else -> null
            }
            if (time != null && time.isAfter(now)) return time
        }
        return null
    }

    private fun enabled(kind: String, s: AppSettings): Boolean = s.remindersEnabled && when (kind) {
        "morning" -> s.morningAdhkar
        "evening" -> s.eveningAdhkar
        else -> kind in s.prayerReminders
    }

    private fun pending(context: Context, kind: String, create: Boolean): PendingIntent? {
        val intent = Intent(context, ReminderReceiver::class.java).putExtra(EXTRA_KIND, kind).setAction("reminder.$kind")
        val flags = PendingIntent.FLAG_IMMUTABLE or if (create) PendingIntent.FLAG_UPDATE_CURRENT else PendingIntent.FLAG_NO_CREATE
        return PendingIntent.getBroadcast(context, allKinds.indexOf(kind), intent, flags)
    }

    fun canUseExactAlarms(context: Context): Boolean {
        val alarms = context.getSystemService(AlarmManager::class.java)
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    }

    /** Re-plans every reminder from the current settings. Safe to call any time. */
    fun schedule(context: Context) {
        val app = context.applicationContext as FortressApp
        val s = app.settings.current
        val alarms = context.getSystemService(AlarmManager::class.java)
        for (kind in allKinds) {
            pending(context, kind, create = false)?.let { alarms.cancel(it) }
            if (!enabled(kind, s)) continue
            val time = nextTime(kind, s) ?: continue
            val pi = pending(context, kind, create = true) ?: continue
            val millis = time.toInstant().toEpochMilli()
            // Exact alarms are off by default for new installs on Android 14+. Without them the
            // reminder still comes, a few minutes either side.
            if (canUseExactAlarms(context)) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, millis, pi)
            else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, millis, pi)
        }
        if (s.adhan) app.scope.launch { Adhan.ensureDownloaded(app) }
        PrayerWidget.update(context)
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
