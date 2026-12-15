package org.fortressofmuslim.app.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.os.Bundle
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.R
import org.fortressofmuslim.app.data.AppSettings
import java.time.DayOfWeek
import java.time.ZonedDateTime

/**
 * The Quran widget suggests a surah for now: Al-Mulk from Isha until Fajr, Al-Kahf on Friday
 * (from Thursday's Maghrib), and otherwise where you left off. Play opens it and starts the recitation.
 */
class QuranWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = Widgets.updateAll(context)

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) = update(context)

    override fun onDisabled(context: Context) = Widgets.scheduleRefresh(context)

    data class Suggestion(val surah: Int, val ayah: Int, val label: String, val reason: String)

    enum class Size(val size: SizeF) { SMALL(SizeF(100f, 40f)), FULL(SizeF(180f, 110f)) }

    companion object {
        fun suggest(s: AppSettings, now: ZonedDateTime = ZonedDateTime.now()): Suggestion {
            val date = now.toLocalDate()
            val t = Widgets.day(s, date, now)
            fun time(c: org.fortressofmuslim.core.ClockTime?, h: Int) = c?.let { Widgets.at(date, it.hours, it.minutes, now) } ?: Widgets.at(date, h, 0, now)
            val fajr = time(t?.fajr, 5); val maghrib = time(t?.maghrib, 18); val isha = time(t?.isha, 20)
            val night = !now.isBefore(isha) || now.isBefore(fajr)
            val friday = (now.dayOfWeek == DayOfWeek.FRIDAY && now.isBefore(maghrib)) ||
                (now.dayOfWeek == DayOfWeek.THURSDAY && !now.isBefore(maghrib))
            return when {
                friday && !night -> Suggestion(18, 1, "FRIDAY", "Recite Al-Kahf on Friday.")
                night -> Suggestion(67, 1, "AFTER ISHA", "Recite Al-Mulk at night, after Isha.")
                s.lastReadSurah != null -> Suggestion(s.lastReadSurah, s.lastReadAyah.coerceAtLeast(1), "CONTINUE READING", "From ayah ${s.lastReadAyah.coerceAtLeast(1)}.")
                else -> Suggestion(1, 1, "START READING", "The Opening, recited in every prayer.")
            }
        }

        fun update(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = Widgets.ids(context, QuranWidget::class.java)
            if (ids.isEmpty()) return
            val q = suggest(Widgets.settings(context))
            for (id in ids) {
                manager.updateAppWidget(id, Widgets.responsive(context, manager, id, Size.entries.map { it.size }) { size ->
                    views(context, q, Size.entries.first { it.size == size })
                })
            }
        }

        internal fun views(context: Context, q: Suggestion, size: Size): RemoteViews {
            val v = RemoteViews(context.packageName, R.layout.widget_quran)
            val info = runCatching { FortressApp.instance.content.surahInfo(q.surah) }.getOrNull()
            v.setTextViewText(R.id.q_label, q.label)
            v.setTextViewText(R.id.q_name, info?.nameSimple ?: "Surah ${q.surah}")
            v.setTextViewText(R.id.q_arabic, info?.nameArabic ?: "")
            v.setTextViewText(R.id.q_sub, info?.let { "${it.nameEnglish} · ${it.ayahCount} ayahs" } ?: "")
            v.setTextViewText(R.id.q_reason, q.reason)
            val open = Widgets.open(context, "quran-open", "surah/${q.surah}/${q.ayah}")
            v.setOnClickPendingIntent(R.id.widget_root, open)
            v.setOnClickPendingIntent(R.id.q_open, open)
            v.setOnClickPendingIntent(R.id.q_play, Widgets.open(context, "quran-play", "play/${q.surah}/${q.ayah}"))
            if (size == Size.SMALL) {
                v.setViewVisibility(R.id.q_sub, View.GONE)
                v.setViewVisibility(R.id.q_reason, View.GONE)
                v.setViewVisibility(R.id.q_open, View.GONE)
                v.setViewVisibility(R.id.q_label, View.GONE)
            }
            return v
        }
    }
}
