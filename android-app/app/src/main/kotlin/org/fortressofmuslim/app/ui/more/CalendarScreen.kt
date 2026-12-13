package org.fortressofmuslim.app.ui.more

import android.icu.text.DateFormat
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.Hijri
import org.fortressofmuslim.app.data.UpcomingEvent
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.ModeSwitch
import org.fortressofmuslim.app.ui.web.SvgIcon
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.WebIcon
import org.fortressofmuslim.app.ui.web.WebLazyPage
import org.fortressofmuslim.app.ui.web.WorshipPageBottom
import org.fortressofmuslim.app.ui.web.WorshipSubnav
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.core.HijriAdjustment
import org.fortressofmuslim.core.HijriRegions
import java.time.LocalDate
import java.time.ZoneId
import java.util.Date
import java.util.Locale

/** toLocaleDateString(undefined, {...}) on the website: the device's own way of writing a date. */
private fun localDate(date: LocalDate, skeleton: String): String =
    DateFormat.getInstanceForSkeleton(skeleton, Locale.getDefault())
        .format(Date.from(date.atTime(12, 0).atZone(ZoneId.systemDefault()).toInstant()))

private fun shortDate(date: LocalDate) = localDate(date, "EEEMMMd")

private fun shiftText(days: Int): String {
    if (days == 0) return "the Umm al-Qura calendar (Saudi Arabia)"
    val count = if (kotlin.math.abs(days) == 1) "a day" else "${kotlin.math.abs(days)} days"
    return if (days < 0) "Umm al-Qura, $count behind" else "Umm al-Qura, $count ahead"
}

/** conventionNote in js/calendar.js: which rule the dates follow, and why. */
private fun conventionNote(a: HijriAdjustment): String {
    val from = if (a.regionFrom == "location") "from your prayer location" else "from this device's time zone"
    return when (a.source) {
        "manual" -> "Dates follow ${shiftText(a.days)}, as you set it. Your local announcement is the final word."
        "region" -> "Dates follow ${shiftText(a.days)} for ${a.regionName} ($from). ${a.region?.note.orEmpty()} Change it below if your local announcement differs."
        else -> "Dates follow the Umm al-Qura calendar (Saudi Arabia). Your local moon sighting may differ by a day -- change it below if it does."
    }
}

private fun optionLabel(days: Int): String {
    if (days == 0) return "Umm al-Qura (Saudi Arabia)"
    val count = if (kotlin.math.abs(days) == 1) "1 day" else "${kotlin.math.abs(days)} days"
    return if (days < 0) "$count behind Umm al-Qura" else "$count ahead of Umm al-Qura"
}

/** The website's Islamic Calendar tab. */
@Composable
fun CalendarScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    val adjustment = remember(s.hijriAdjust, s.place) { Hijri.adjustment(s) }
    val today = LocalDate.now()
    val hijri = remember(adjustment, today) { Hijri.of(today, adjustment.days) }
    val upcoming = remember(adjustment, today) { Hijri.upcoming(app.content.hijriEvents, today, adjustment.days) }

    WebLazyPage(
        Bar("Islamic Calendar", "Today in the Hijri calendar - works offline"),
        bottom = WorshipPageBottom,
        overlay = { WorshipSubnav("calendar", nav) },
    ) {
        item(key = "mode") { ModeSwitch("worship") }
        item(key = "home") {
            Column(
                Modifier.widthIn(max = 46.rd).fillMaxWidth().padding(top = 0.2.rd, bottom = 5.5.rd),
                verticalArrangement = Arrangement.spacedBy(0.75.rd),
            ) {
                TodayCard("${hijri.day} ${hijri.monthName} ${hijri.year} AH", localDate(today, "EEEEMMMMdy"))
                upcoming.firstOrNull()?.let { next ->
                    NextCard(next.event.name, if (next.daysUntil == 0L) "Today" else "${Hijri.countdown(next.daysUntil)} · ${shortDate(next.date)}")
                }
                T(
                    "THE YEAR AHEAD", 0.8.rsp, p.muted, Modifier.padding(top = 0.4.rd), weight = 800, letterSpacing = 0.06,
                )
                if (upcoming.isNotEmpty()) YearList(upcoming)
                T(conventionNote(adjustment), 0.75.rsp, p.muted, lineHeight = 1.4)
                ConventionSelect(s.hijriAdjust, adjustment) { app.settings.setHijriAdjust(it) }
            }
        }
    }
}

/** .calendar-today */
@Composable
private fun TodayCard(hijri: String, gregorian: String) {
    val p = LocalPwa.current
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(0.9.rd))
            .background(Brush.linearGradient(listOf(p.accentStrong, p.accent), Offset.Zero, Offset.Infinite))
            .padding(horizontal = 1.rd, vertical = 1.4.rd),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(0.15.rd),
    ) {
        T("TODAY", 0.72.rsp, Color.White, Modifier.alpha(0.85f), weight = 800, letterSpacing = 0.06, align = TextAlign.Center)
        T(hijri, 1.55.rsp, Color.White, weight = 700, lineHeight = 1.2, align = TextAlign.Center)
        T(gregorian, 0.85.rsp, Color.White, Modifier.alpha(0.9f), align = TextAlign.Center)
    }
}

/** .calendar-next */
@Composable
private fun NextCard(name: String, whenText: String) {
    val p = LocalPwa.current
    Column(
        Modifier.fillMaxWidth().box(0.85.rd, p.paper).padding(horizontal = 1.rd, vertical = 0.85.rd),
        verticalArrangement = Arrangement.spacedBy(0.1.rd),
    ) {
        T("NEXT", 0.72.rsp, p.muted, weight = 800, letterSpacing = 0.06)
        T(name, 1.1.rsp, p.accentStrong, weight = 700)
        T(whenText, 0.85.rsp, p.muted)
    }
}

/** .calendar-list and its .calendar-row items. */
@Composable
private fun YearList(events: List<UpcomingEvent>) {
    val p = LocalPwa.current
    Column(Modifier.fillMaxWidth().box(0.85.rd, p.paper).clip(RoundedCornerShape(0.85.rd))) {
        events.forEachIndexed { index, e ->
            val line = p.line
            Row(
                Modifier.fillMaxWidth()
                    .then(if (e.daysUntil == 0L) Modifier.background(mix(p.accent, 0.12f)) else Modifier)
                    .drawBehind { if (index > 0) drawRect(line, size = androidx.compose.ui.geometry.Size(size.width, 1.dp.toPx())) }
                    .padding(horizontal = 1.rd, vertical = 0.75.rd),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(0.8.rd),
            ) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(0.1.rd)) {
                    T(e.event.name, 1.rsp, p.ink, weight = 700)
                    T("${e.hijri.day} ${e.hijri.monthName} ${e.hijri.year}", 0.78.rsp, p.muted)
                }
                Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(0.1.rd)) {
                    T(shortDate(e.date), 1.rsp, p.ink, weight = 700, align = TextAlign.End)
                    T(Hijri.countdown(e.daysUntil), 0.78.rsp, p.muted, align = TextAlign.End)
                }
            }
        }
    }
}

/** .calendar-settings: "Date convention" and its select, wrapping under each other when narrow. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ConventionSelect(setting: Int?, adjustment: HijriAdjustment, onChange: (Int?) -> Unit) {
    val p = LocalPwa.current
    val regionDays = adjustment.region?.days ?: 0
    val automatic = "Automatic: ${if (regionDays == 0) "Umm al-Qura" else optionLabel(regionDays)}" +
        (adjustment.regionName?.let { " ($it)" } ?: "")
    val options: List<Pair<Int?, String>> = listOf<Pair<Int?, String>>(null to automatic) + HijriRegions.adjustChoices.map { it to optionLabel(it) }
    val current = options.firstOrNull { it.first == setting }?.second ?: automatic
    var open by remember { mutableStateOf(false) }
    FlowRow(
        Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalArrangement = Arrangement.spacedBy(0.5.rd),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        T("Date convention", 0.82.rsp, p.muted, Modifier.padding(end = 0.5.rd))
        Box {
            Row(
                Modifier.heightIn(min = 2.4.rd).box(0.6.rd, p.paperStrong).press { open = true }
                    .padding(horizontal = 0.6.rd, vertical = 0.35.rd),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(0.4.rd),
            ) {
                T(current, 0.82.rsp, p.ink, maxLines = 1)
                SvgIcon(WebIcon("m6 9 6 6 6-6" to false), 0.82.rd, p.ink, stroke = 2.4f)
            }
            DropdownMenu(open, onDismissRequest = { open = false }, containerColor = p.paperStrong) {
                options.forEach { (days, label) ->
                    val on = days == setting
                    DropdownMenuItem(
                        text = { T(label, 0.95.rsp, if (on) p.accentStrong else p.ink, weight = if (on) 700 else 400) },
                        onClick = { onChange(days); open = false },
                    )
                }
            }
        }
    }
}
