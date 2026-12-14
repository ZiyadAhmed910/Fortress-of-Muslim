package org.fortressofmuslim.app.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.R
import org.fortressofmuslim.app.data.AppSettings
import org.fortressofmuslim.core.Dua
import java.time.LocalDate
import java.time.ZonedDateTime

/**
 * The dua widget. In the morning it shows the morning adhkar, after Asr the evening adhkar and
 * after Isha the duas before sleep; the rest of the day, a short dua to learn, a new one each day.
 * Next moves on, and Meaning shows or hides the translation.
 */
class DuaWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = Widgets.updateAll(context)

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) = update(context)

    override fun onDisabled(context: Context) = Widgets.scheduleRefresh(context)

    override fun onReceive(context: Context, intent: Intent) {
        val prefs = prefs(context)
        when (intent.action) {
            ACTION_NEXT -> {
                val group = group(Widgets.settings(context), ZonedDateTime.now()).first
                prefs.edit().putInt("offset_$group", prefs.getInt("offset_$group", 0) + 1).apply()
                update(context)
            }
            ACTION_MEANING -> {
                prefs.edit().putBoolean("meaning", !prefs.getBoolean("meaning", false)).apply()
                update(context)
            }
            else -> super.onReceive(context, intent)
        }
    }

    data class Pick(val group: String, val label: String, val dua: Dua, val arabic: String, val meaning: String, val position: Int, val count: Int)

    enum class Size(val size: SizeF) { SMALL(SizeF(100f, 40f)), MEDIUM(SizeF(180f, 150f)), LARGE(SizeF(240f, 220f)) }

    companion object {
        const val ACTION_NEXT = "org.fortressofmuslim.app.widget.DUA_NEXT"
        const val ACTION_MEANING = "org.fortressofmuslim.app.widget.DUA_MEANING"

        private fun prefs(context: Context) = context.getSharedPreferences("widgets", Context.MODE_PRIVATE)

        /** Which duas fit this time of day, from today's prayer times (or the clock without a location). */
        fun group(s: AppSettings, now: ZonedDateTime): Pair<String, String> {
            val date = now.toLocalDate()
            val t = Widgets.day(s, date, now)
            fun time(c: org.fortressofmuslim.core.ClockTime?, h: Int) = c?.let { Widgets.at(date, it.hours, it.minutes, now) } ?: Widgets.at(date, h, 0, now)
            val fajr = time(t?.fajr, 5); val dhuhr = time(t?.dhuhr, 12); val asr = time(t?.asr, 15); val isha = time(t?.isha, 20)
            return when {
                !now.isBefore(fajr) && now.isBefore(dhuhr) -> "morning" to "MORNING ADHKAR"
                !now.isBefore(asr) && now.isBefore(isha) -> "evening" to "EVENING ADHKAR"
                !now.isBefore(isha) || now.isBefore(fajr) -> "sleep" to "BEFORE SLEEP"
                else -> "learn" to "DUA TO LEARN"
            }
        }

        private fun arabic(d: Dua) = d.parts.firstOrNull()?.firstOrNull { it.kind == "arabic" }?.text.orEmpty()
            .replace("{", "").replace("}", "").replace("*", " ").replace(Regex("\\s+"), " ").trim()

        private fun meaning(d: Dua) = d.parts.firstOrNull()?.firstOrNull { it.kind == "translation" }?.text.orEmpty().trim()

        fun pick(context: Context, now: ZonedDateTime = ZonedDateTime.now()): Pick? {
            val all = runCatching { FortressApp.instance.content.duas }.getOrDefault(emptyList()).filter { arabic(it).isNotEmpty() }
            val (group, label) = group(Widgets.settings(context), now)
            val list = if (group == "learn") {
                all.filter { "ruqyah" !in it.categories && arabic(it).length <= 200 }
            } else {
                all.filter { group in it.categories }
            }.ifEmpty { all }
            if (list.isEmpty()) return null
            val offset = prefs(context).getInt("offset_$group", 0)
            // The dua to learn changes each day; Next moves on from there.
            val base = if (group == "learn") LocalDate.now().toEpochDay().toInt() else 0
            val i = Math.floorMod(base + offset, list.size)
            val d = list[i]
            return Pick(group, label, d, arabic(d), meaning(d), i + 1, list.size)
        }

        fun update(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = Widgets.ids(context, DuaWidget::class.java)
            if (ids.isEmpty()) return
            val p = pick(context)
            val showMeaning = prefs(context).getBoolean("meaning", false)
            for (id in ids) {
                manager.updateAppWidget(id, Widgets.responsive(context, manager, id, Size.entries.map { it.size }) { size ->
                    views(context, p, Size.entries.first { it.size == size }, showMeaning)
                })
            }
        }

        internal fun views(context: Context, p: Pick?, size: Size, showMeaning: Boolean): RemoteViews {
            val v = RemoteViews(context.packageName, R.layout.widget_dua)
            if (p == null) {
                v.setTextViewText(R.id.dua_title, "Duas")
                v.setOnClickPendingIntent(R.id.widget_root, Widgets.open(context, "duas", "duas"))
                return v
            }
            v.setOnClickPendingIntent(R.id.widget_root, Widgets.open(context, "dua", "dua/${p.dua.id}/${if (p.group == "learn") "all" else p.group}"))
            v.setTextViewText(R.id.dua_label, p.label)
            v.setTextViewText(R.id.dua_count, if (p.count > 1) "${p.position} of ${p.count}" else "")
            v.setTextViewText(R.id.dua_title, p.dua.title)
            v.setTextViewText(R.id.dua_arabic, p.arabic)
            v.setTextViewText(R.id.dua_meaning, p.meaning)
            v.setTextViewText(R.id.dua_toggle, if (showMeaning) "Arabic only" else "Meaning")
            v.setOnClickPendingIntent(R.id.dua_next, Widgets.broadcast(context, DuaWidget::class.java, ACTION_NEXT, 9301))
            v.setOnClickPendingIntent(R.id.dua_toggle, Widgets.broadcast(context, DuaWidget::class.java, ACTION_MEANING, 9302))
            when (size) {
                Size.SMALL -> {
                    v.setViewVisibility(R.id.dua_title, View.GONE)
                    v.setViewVisibility(R.id.dua_buttons, View.GONE)
                    v.setViewVisibility(R.id.dua_meaning, View.GONE)
                    v.setViewVisibility(R.id.dua_count, View.GONE)
                }
                else -> {
                    v.setViewVisibility(R.id.dua_meaning, if (showMeaning && p.meaning.isNotEmpty()) View.VISIBLE else View.GONE)
                    v.setInt(R.id.dua_meaning, "setMaxLines", if (size == Size.LARGE) 6 else 3)
                    v.setViewVisibility(R.id.dua_next, if (p.count > 1) View.VISIBLE else View.GONE)
                }
            }
            return v
        }
    }
}
