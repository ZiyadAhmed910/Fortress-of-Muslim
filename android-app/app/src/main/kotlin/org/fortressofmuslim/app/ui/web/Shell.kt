package org.fortressofmuslim.app.ui.web

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.ui.components.Logo
import org.fortressofmuslim.app.ui.components.LocalNav
import org.fortressofmuslim.app.ui.openTab
import org.fortressofmuslim.app.ui.theme.LocalPwa

// The website's frame: .app-shell, the sticky .topbar, the .content-mode-switch, and the floating
// bars fixed to the bottom of the screen (.advanced-bottom-nav, .reader-controls, .worship-subnav).

/** The viewport is phone-sized: responsive.css's max-width: 30rem rules apply. */
@Composable
fun isPhone(): Boolean = LocalConfiguration.current.screenWidthDp <= 480

/** responsive.css's max-width: 390px rules apply. */
@Composable
fun isNarrow(): Boolean = LocalConfiguration.current.screenWidthDp <= 390

/** What the top bar shows: the title, the subtitle, and whether the back button and logo show. */
data class Bar(val title: String, val subtitle: String = "", val back: (() -> Unit)? = null, val logo: Boolean = true)

/**
 * A page of the website: the .app-shell padding (.75rem around), the sticky .topbar, then the
 * page's content in a scrolling column of [maxWidth] (main is 960px; each view narrows it further).
 * [overlay] holds whatever the page fixes to the bottom of the screen.
 */
@Composable
fun WebLazyPage(
    bar: Bar,
    mode: String? = null,
    state: LazyListState = rememberLazyListState(),
    maxWidth: Dp = 960.dp,
    bottom: Dp = 0.dp,
    overlay: @Composable BoxScope.() -> Unit = {},
    pinned: (@Composable () -> Unit)? = null,
    content: LazyListScope.() -> Unit,
) {
    // .topbar is position: sticky; top: 0 on the website, so it never scrolls away. A sticky header
    // inside the list could still be carried off by a fling, so the bar is drawn over the list
    // instead, and the list starts below it and scrolls on underneath it.
    val density = LocalDensity.current
    var barHeight by remember { mutableStateOf(0.dp) }
    Box(Modifier.fillMaxSize()) {
        LazyColumn(
            Modifier.fillMaxSize(),
            state = state,
            contentPadding = PaddingValues(start = 0.75.rd, end = 0.75.rd, top = barHeight, bottom = 0.9.rd + bottom),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            content()
        }
        // The Duas / Quran / Hadith / Ask / Prayer switch stays with the bar, so the other sections
        // are one tap away however far down the page is scrolled (Ziyad asked for this on Dec 13;
        // on the website the switch scrolls away with the page).
        Column(
            Modifier.align(Alignment.TopCenter).fillMaxWidth().padding(horizontal = 0.75.rd)
                .onSizeChanged { barHeight = with(density) { it.height.toDp() } },
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Topbar(bar)
            if (mode != null) {
                Box(Modifier.widthIn(max = 960.dp).fillMaxWidth().background(topbarBackground()), contentAlignment = Alignment.TopCenter) {
                    ModeSwitch(mode, pinned = true)
                }
            }
            // A page's search box (and anything that goes with it) stays here too, so it can be
            // reached without scrolling back up (Ziyad asked on Dec 13).
            if (pinned != null) {
                Box(Modifier.fillMaxWidth().background(topbarBackground()), contentAlignment = Alignment.TopCenter) {
                    Box(Modifier.widthIn(max = maxWidth).fillMaxWidth()) { pinned() }
                }
            }
        }
        overlay()
    }
}

/** The same page for content that is not a long list. */
@Composable
fun WebPage(
    bar: Bar,
    bottom: Dp = 0.dp,
    overlay: @Composable BoxScope.() -> Unit = {},
    content: @Composable () -> Unit,
) {
    WebLazyPage(bar, bottom = bottom, overlay = overlay) {
        item(key = "page") { Box(Modifier.widthIn(max = 960.dp).fillMaxWidth()) { content() } }
    }
}

/** .topbar's background: see-through enough that the page shows faintly beneath it. */
@Composable
fun topbarBackground(): Color {
    val p = LocalPwa.current
    return if (p.dark) Color(0xEB080B0D) else mix(p.paperStrong, 0.86f)
}

/** .topbar: back button, the title stack with logo, the settings button. */
@Composable
fun Topbar(bar: Bar) {
    val p = LocalPwa.current
    val background = topbarBackground()
    Row(
        Modifier.widthIn(max = 960.dp).fillMaxWidth().background(background).padding(horizontal = 0.35.rd, vertical = 0.45.rd),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(0.5.rd),
    ) {
        Box(Modifier.width(2.75.rd)) {
            if (bar.back != null) RoundButton(2.5.rd, bar.back) { Glyph("‹", 1.45.rsp, p.accentStrong) }
        }
        Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.45.rd)) {
                if (bar.logo) Logo(2.rd)
                T(bar.title, 1.24.rsp, p.ink, weight = 700, lineHeight = 1.2, maxLines = 1)
            }
            if (bar.subtitle.isNotEmpty()) {
                // .brand-title is inline-grid, so it sits on a text baseline and the line keeps its
                // descender room under it: 5px more than the .12rem margin alone.
                T(bar.subtitle, 0.82.rsp, p.muted, Modifier.padding(top = 0.12.rd + if (bar.logo) 5.dp else 0.dp), maxLines = 1, align = TextAlign.Center)
            }
        }
        Box(Modifier.width(2.75.rd)) {
            RoundButton(2.5.rd, { org.fortressofmuslim.app.ui.more.SettingsSheet.open = true }) { Glyph("⚙", 1.45.rsp, p.accentStrong) }
        }
    }
}

/** The five content modes (index.html .content-mode-switch). */
private val modes = listOf(
    Triple("duas", "Duas", Icons.Duas),
    Triple("quran", "Quran", Icons.Quran),
    Triple("hadith", "Hadith", Icons.Hadith),
    Triple("ask", "Ask", Icons.Ask),
    Triple("worship", "Prayer", Icons.Prayer),
)

private fun modeRoute(key: String) = when (key) {
    "duas" -> "home"
    "worship" -> "prayer"
    else -> key
}

/** .content-mode-switch: the Duas / Quran / Hadith / Ask / Prayer switch under the top bar. */
@Composable
fun ModeSwitch(active: String, pinned: Boolean = false) {
    val p = LocalPwa.current
    val nav = LocalNav.current
    val phone = isPhone()
    Row(
        // .home-view's .4rem top padding, then the switch's own .25rem margin.
        // Pinned under the top bar it keeps a little less room around it.
        Modifier.padding(top = if (pinned) 0.3.rd else 0.65.rd, bottom = if (pinned) 0.5.rd else 0.75.rd).widthIn(max = 30.rd).fillMaxWidth()
            .box(0.75.rd, mix(p.paperStrong, 0.92f)).padding(0.25.rd),
        horizontalArrangement = Arrangement.spacedBy(0.2.rd),
    ) {
        modes.forEach { (key, label, icon) ->
            val on = key == active
            val color = if (on) Color.White else p.muted
            val m = Modifier.weight(1f)
                .box(0.5.rd, if (on) p.accentStrong else Color.Transparent, border = null)
                .press { if (!on && nav != null) nav.openTab(modeRoute(key)) }
            if (phone) {
                Column(
                    m.heightIn(min = 3.2.rd).padding(horizontal = 0.15.rd, vertical = 0.35.rd),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(0.12.rd, Alignment.CenterVertically),
                ) {
                    SvgIcon(icon, 1.1.rd, color)
                    T(label, 0.66.rsp, color, weight = 800, letterSpacing = -0.01, maxLines = 1)
                }
            } else {
                Row(
                    m.heightIn(min = 2.55.rd).padding(horizontal = 0.5.rd),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(0.4.rd, Alignment.CenterHorizontally),
                ) {
                    SvgIcon(icon, 1.15.rd, color)
                    T(label, 1.rsp, color, weight = 800, maxLines = 1)
                }
            }
        }
    }
}

/** The six buttons of .advanced-bottom-nav. */
private val bottomItems = listOf(
    Triple("home", "Home", null),
    Triple("favourites", "Favourites", Icons.Favourites),
    Triple("morning", "Morning", Icons.Morning),
    Triple("evening", "Evening", Icons.Evening),
    Triple("moods", "Moods", Icons.Moods),
    Triple("ruqyah", "Ruqyah", Icons.Ruqyah),
)

/** .advanced-bottom-nav, fixed to the bottom of the duas screens. */
@Composable
fun BoxScope.DuasBottomNav(active: String?, onSelect: (String) -> Unit) {
    val p = LocalPwa.current
    val labelSize = if (isNarrow()) 0.68.rsp else 0.64.rsp
    Row(
        Modifier.align(Alignment.BottomCenter).padding(bottom = 0.65.rd, start = 0.5.rd, end = 0.5.rd)
            .widthIn(max = 31.rd).fillMaxWidth()
            .themeShadow(1.1.rd)
            .box(1.1.rd, mix(p.paperStrong, 0.94f))
            .padding(horizontal = 0.35.rd, vertical = 0.44.rd),
    ) {
        bottomItems.forEach { (key, label, icon) ->
            val color = if (key == active) p.accentStrong else p.muted
            Column(
                Modifier.weight(1f).press { onSelect(key) },
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(0.16.rd),
            ) {
                Box(Modifier.size(1.35.rd), contentAlignment = Alignment.Center) {
                    if (icon == null) T("⌂", 1.25.rsp, color, lineHeight = 1.0) else SvgIcon(icon, 1.2.rd, color, stroke = 2.1f)
                }
                T(label, labelSize, color, weight = 700, lineHeight = 1.1, maxLines = 1, align = TextAlign.Center, modifier = Modifier.fillMaxWidth())
            }
        }
    }
}

/** Bottom space the duas pages keep for their fixed bar (.home-view padding-bottom: 5.5rem). */
val DuasPageBottom: Dp = 5.5.rd

private val worshipItems = listOf(
    Triple("prayer", "Times", Icons.Times),
    Triple("qibla", "Qibla", Icons.Qibla),
    Triple("tasbih", "Tasbih", Icons.Tasbih),
    Triple("calendar", "Calendar", Icons.Calendar),
)

/** .worship-subnav: Times, Qibla, Tasbih and Calendar, fixed to the bottom of those screens. */
@Composable
fun BoxScope.WorshipSubnav(active: String, nav: NavHostController) {
    val p = LocalPwa.current
    Row(
        Modifier.align(Alignment.BottomCenter).padding(bottom = 0.7.rd, start = 0.75.rd, end = 0.75.rd)
            .widthIn(max = 22.rd).fillMaxWidth()
            .themeShadow(0.dp, pill = true)
            .box(0.dp, mix(p.paperStrong, 0.92f), pill = true)
            .padding(0.3.rd),
        horizontalArrangement = Arrangement.spacedBy(0.25.rd),
    ) {
        worshipItems.forEach { (key, label, icon) ->
            val on = key == active
            val color = if (on) Color.White else p.muted
            Column(
                Modifier.weight(1f).box(0.dp, if (on) p.accentStrong else Color.Transparent, pill = true, border = null)
                    .press { if (!on) nav.openTab(key) }
                    .padding(horizontal = 0.3.rd, vertical = 0.45.rd),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(0.1.rd),
            ) {
                SvgIcon(icon, 1.25.rd, color, stroke = 1.9f)
                T(label, 0.72.rsp, color, weight = 700, maxLines = 1)
            }
        }
    }
}

/** The worship pages keep 5rem at the bottom for their bar (.mode-prayerTimes main). */
val WorshipPageBottom: Dp = 5.rd

/** .section-head: a muted line with an optional text button on the right. */
@Composable
fun SectionHead(text: String, action: String? = null, onAction: () -> Unit = {}, trailing: (@Composable () -> Unit)? = null) {
    val p = LocalPwa.current
    Row(
        Modifier.fillMaxWidth().padding(top = 0.25.rd, bottom = 0.7.rd),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(1.rd),
    ) {
        T(text, 0.92.rsp, p.muted, Modifier.weight(1f))
        if (action != null) TextButton(action, onAction)
        trailing?.invoke()
    }
}

/** .text-button: bold accent text with a small padding. */
@Composable
fun TextButton(text: String, onClick: () -> Unit, size: androidx.compose.ui.unit.TextUnit = 0.92.rsp) {
    val p = LocalPwa.current
    Box(Modifier.heightIn(min = 32.dp).press(onClick = onClick).padding(horizontal = 6.dp, vertical = 4.dp), contentAlignment = Alignment.Center) {
        T(text, size, p.accentStrong, weight = 700)
    }
}

/** .search-wrap: the rounded white search box with the ⌕ glyph. */
@Composable
fun SearchWrap(value: String, onChange: (String) -> Unit, placeholder: String, modifier: Modifier = Modifier) {
    val p = LocalPwa.current
    Row(
        modifier.padding(top = 0.4.rd, bottom = 0.85.rd).fillMaxWidth()
            .themeShadow(1.1.rd)
            .box(1.1.rd, p.paperStrong),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.width(2.4.rd), contentAlignment = Alignment.Center) { T("⌕", 1.7.rsp, p.accentStrong, align = TextAlign.Center) }
        WebInput(value, onChange, placeholder, Modifier.weight(1f).heightIn(min = 3.1.rd))
    }
}

/** A borderless text field set in the page's type (an <input> with no styling of its own). */
@Composable
fun WebInput(value: String, onChange: (String) -> Unit, placeholder: String, modifier: Modifier = Modifier, size: androidx.compose.ui.unit.TextUnit = 1.rsp, singleLine: Boolean = true) {
    val p = LocalPwa.current
    androidx.compose.foundation.text.BasicTextField(
        value = value,
        onValueChange = onChange,
        singleLine = singleLine,
        textStyle = WebTextStyle.copy(color = p.ink, fontSize = size),
        cursorBrush = androidx.compose.ui.graphics.SolidColor(p.ink),
        modifier = modifier,
        decorationBox = { inner ->
            Box(contentAlignment = Alignment.CenterStart) {
                if (value.isEmpty()) T(placeholder, size, Color(0xFF757575), maxLines = 1)
                inner()
            }
        },
    )
}
