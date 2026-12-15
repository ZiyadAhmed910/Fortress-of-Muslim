package org.fortressofmuslim.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.Glyph
import org.fortressofmuslim.app.ui.web.Icons
import org.fortressofmuslim.app.ui.web.RoundButton
import org.fortressofmuslim.app.ui.web.SvgIcon
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.WebIcon
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.boxShadow
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp

// The website's tour icons (js/onboarding.js ICONS), for the glyphs the app has no copy of yet.
private fun w(vararg d: String) = WebIcon(*d.map { it to false }.toTypedArray())
private val Offline = w("M3 15a4 4 0 0 1 3.6-4 6 6 0 0 1 11.6 1.2A3.5 3.5 0 0 1 17.5 19H7a4 4 0 0 1-4-4Z", "m9 12 2 2 4-4")
private val Listen = w("M4 9v6h4l5 4V5L8 9H4Z", "M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11")
private val Shortcut = w(
    "M8.5 2.5h7a2.5 2.5 0 0 1 2.5 2.5v14a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 19V5a2.5 2.5 0 0 1 2.5-2.5Z",
    "M10 18.5h4", "M9 8.5h6M9 11.5h6",
)
private val PlayStroke = w("M8 5v14l11-7z")
private val Clock = w("M12 3a9 9 0 1 0 9 9", "M12 7v5l3 2")

private enum class Visual { Offline, Nav, Duas, Quran, Prayer, Settings, Shortcut }

/** Where a step's button goes: a page of the app, or the Settings dialog. */
private data class Action(val label: String, val route: String? = null, val settings: Boolean = false)

private data class Step(val title: String, val body: String, val visual: Visual, val action: Action? = null)

// js/onboarding.js STEPS, word for word, with the last step worded for an installed app.
private val steps = listOf(
    Step(
        "Works without a connection",
        "Duas and their recitation, the whole Quran, prayer times, qibla, the tasbih counter and the Islamic calendar all run on your device. Only Hadith and Ask need the internet.",
        Visual.Offline,
    ),
    Step(
        "Everything sits on one bar",
        "These five tabs are the whole app. Prayer holds prayer times, qibla, the tasbih counter and the Islamic calendar.",
        Visual.Nav,
    ),
    Step(
        "Read and listen to the duas",
        "Hisn al-Muslim, with Arabic, transliteration and translation. Tap Listen on a dua to hear it recited -- morning and evening wordings each have their own. Star the ones you return to.",
        Visual.Duas, Action("Open the duas", route = "home"),
    ),
    Step(
        "Read and listen to the Quran",
        "All 114 surahs with English translation and tajweed colouring. Tap play on any ayah and the recitation carries on through the surah.",
        Visual.Quran, Action("Open the Quran", route = "quran"),
    ),
    Step(
        "Prayer times, qibla and the calendar",
        "Worked out from your location, which never leaves your device -- or type coordinates in by hand. The Islamic calendar follows the moon-sighting practice where you are, and you can move it a day to match your local announcement.",
        Visual.Prayer, Action("Show prayer times", route = "prayer"),
    ),
    Step(
        "Make it yours",
        "Settings is behind this icon, at the top right. Choose a reciter, turn on word-by-word meanings, set prayer and adhkar reminders, and under Data save the recitation for offline listening and see what is stored on your phone.",
        Visual.Settings, Action("Open Settings", settings = true),
    ),
    Step(
        "Add it to your home screen",
        "On Android, press and hold the app's icon to jump straight to Prayer Times, Qibla, Tasbih or the Quran.",
        Visual.Shortcut,
    ),
)

/**
 * The website's first-run tour (.onboarding): a small card over the dimmed app, shown once and
 * skippable from every step. Taking a step's offer ends the tour and goes there.
 */
@Composable
fun BoxScope.Onboarding(onOpen: (route: String) -> Unit, onSettings: () -> Unit, onDone: () -> Unit) {
    val p = LocalPwa.current
    var step by rememberSaveable { mutableIntStateOf(0) }
    val current = steps[step]
    val last = step == steps.lastIndex
    BackHandler { if (step > 0) step-- else onDone() }
    Box(
        Modifier.matchParentSize().background(mix(Color(0xFF14140F), 0.62f))
            // The dimmed page behind is not a button: taps there do nothing, as on the website.
            .clickable(remember { MutableInteractionSource() }, indication = null) {}
            .systemBarsPadding().padding(1.25.rd),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            Modifier.widthIn(max = 22.rd).fillMaxWidth()
                .boxShadow(1.1.rd, 1.25.rd, 3.rd, Color(0x52000000))
                .box(1.1.rd, p.paperStrong)
                .clickable(remember { MutableInteractionSource() }, indication = null) {}
                .verticalScroll(rememberScrollState())
                .padding(start = 1.35.rd, end = 1.35.rd, top = 1.5.rd, bottom = 1.15.rd),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(0.75.rd),
        ) {
            Box(Modifier.fillMaxWidth().heightIn(min = 4.6.rd).padding(bottom = 0.15.rd), contentAlignment = Alignment.Center) {
                StepVisual(current.visual)
            }
            T(current.title, 1.12.rsp, p.ink, Modifier.fillMaxWidth(), weight = 700, lineHeight = 1.35, align = TextAlign.Center)
            T(current.body, 0.88.rsp, p.muted, Modifier.fillMaxWidth(), lineHeight = 1.55, align = TextAlign.Center)
            current.action?.let { action ->
                // .onboarding-jump
                Box(
                    Modifier.fillMaxWidth().padding(top = 0.15.rd)
                        .box(0.6.rd, Color.Transparent, border = p.accentStrong)
                        .press {
                            onDone()
                            if (action.settings) onSettings() else action.route?.let(onOpen)
                        }
                        .padding(horizontal = 0.9.rd, vertical = 0.6.rd),
                    contentAlignment = Alignment.Center,
                ) { T(action.label, 0.85.rsp, p.accentStrong, weight = 700) }
            }
            // .onboarding-progress: a dot per step, the current one drawn long.
            Row(Modifier.padding(top = 0.15.rd, bottom = 0.35.rd), horizontalArrangement = Arrangement.spacedBy(0.35.rd)) {
                steps.indices.forEach { i ->
                    Box(
                        Modifier.width(if (i == step) 1.35.rd else 0.5.rd).height(0.5.rd)
                            .box(0.dp, if (i == step) p.accentStrong else p.line, pill = true, border = null)
                            .press { step = i },
                    )
                }
            }
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.45.rd)) {
                TourButton("Skip", Color.Transparent, null, p.muted, 500, onDone)
                Spacer(Modifier.weight(1f))
                if (step > 0) TourButton("Back", p.paper, p.line, p.ink, 600) { step-- }
                TourButton(if (last) "Done" else "Next", p.accentStrong, p.accentStrong, Color.White, 600) {
                    if (last) onDone() else step++
                }
            }
        }
    }
}

@Composable
private fun TourButton(text: String, bg: Color, border: Color?, color: Color, weight: Int, onClick: () -> Unit) {
    Box(
        Modifier.box(0.6.rd, bg, border = border).press(onClick = onClick).padding(horizontal = 0.95.rd, vertical = 0.55.rd),
        contentAlignment = Alignment.Center,
    ) { T(text, 0.86.rsp, color, weight = weight) }
}

/** .onboarding-visual: the real control each step talks about, drawn with the app's own icons. */
@Composable
private fun StepVisual(visual: Visual) {
    val p = LocalPwa.current
    when (visual) {
        Visual.Nav -> NavStrip()
        Visual.Settings -> RoundButton(3.rd, {}) { Glyph("⚙", 1.75.rsp, p.accentStrong) }
        else -> Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.5.rd)) {
            val icons = when (visual) {
                Visual.Offline -> listOf(Offline)
                Visual.Duas -> listOf(Icons.Duas, Listen)
                Visual.Quran -> listOf(Icons.Quran, PlayStroke)
                Visual.Prayer -> listOf(Clock, Icons.Calendar)
                else -> listOf(Shortcut)
            }
            icons.forEachIndexed { i, icon ->
                if (i > 0) T("+", 1.1.rsp, p.muted, weight = 300)
                SvgIcon(icon, 3.rd, p.accentStrong, stroke = 1.4f)
            }
        }
    }
}

/** .onboarding-nav: a miniature of the tab bar with Prayer lit. */
@Composable
private fun NavStrip() {
    val p = LocalPwa.current
    val tabs = listOf("Duas" to Icons.Duas, "Quran" to Icons.Quran, "Hadith" to Icons.Hadith, "Ask" to Icons.Ask, "Prayer" to Icons.Prayer)
    Row(
        Modifier.fillMaxWidth().box(0.7.rd, p.paper).padding(horizontal = 0.3.rd, vertical = 0.45.rd),
        horizontalArrangement = Arrangement.spacedBy(0.1.rd),
    ) {
        tabs.forEach { (label, icon) ->
            val on = label == "Prayer"
            val color = if (on) p.accentStrong else p.muted
            Column(
                Modifier.weight(1f).box(0.45.rd, if (on) mix(p.accent, 0.2f) else Color.Transparent, border = null)
                    .padding(horizontal = 0.1.rd, vertical = 0.25.rd),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(0.18.rd),
            ) {
                SvgIcon(icon, 1.5.rd, color, stroke = 1.6f)
                T(label, 0.58.rsp, color, weight = if (on) 700 else 400, letterSpacing = 0.01)
            }
        }
    }
}
