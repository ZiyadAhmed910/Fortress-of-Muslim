package org.fortressofmuslim.app.ui.quran

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.ui.Routes
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.ArabicFamily
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.EmptyState
import org.fortressofmuslim.app.ui.web.ModeSwitch
import org.fortressofmuslim.app.ui.web.SearchWrap
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.TextButton
import org.fortressofmuslim.app.ui.web.WebLazyPage
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.highlight
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.core.Juz

/** The website's Quran home: search, Surahs / Juz, the count with Clear and Saved, then the list. */
@Composable
fun QuranScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    var byJuz by rememberSaveable { mutableStateOf(false) }
    var savedOnly by rememberSaveable { mutableStateOf(false) }
    var input by rememberSaveable { mutableStateOf("") }
    val query = input.trim().lowercase()
    val surahs = app.content.quranIndex.surahs
    val nameOf = { n: Int -> app.content.surahInfo(n)?.nameSimple ?: "Surah $n" }
    val arabicScale = if (s.largeArabic) 1.16f else 1f
    val mark = mix(p.accent, 0.34f)

    WebLazyPage(Bar("Quran", "Arabic with English translation - works offline"), bottom = 1.5.rd) {
        item { ModeSwitch("quran") }
        item {
            Column(Modifier.padding(top = 0.2.rd)) {
                SearchWrap(input, { input = it }, if (byJuz) "Search juz by number or surah" else "Search surah by name or number")
                // .quran-browse-modes, then .quran-filter-row. Its .6rem top margin collapses into
                // the search box's larger .85rem bottom margin, so only the bottom one shows.
                Row(Modifier.fillMaxWidth().padding(bottom = 0.6.rd), horizontalArrangement = Arrangement.spacedBy(0.5.rd)) {
                    QChip("Surahs", !byJuz, Modifier.weight(1f)) { byJuz = false }
                    QChip("Juz", byJuz, Modifier.weight(1f)) { byJuz = true }
                }
            }
        }
        if (byJuz) {
            val matches = app.content.juz.filter { juzMatches(it, query, nameOf) }
            item { FilterRow("${matches.size} juz", query.isNotEmpty(), { input = "" }, null) }
            resume(nav)
            if (matches.isEmpty()) item { EmptyState("No juz matched that search.") }
            itemsIndexed(matches, key = { _, j -> "j${j.number}" }) { i, juz ->
                ListRow(i == 0, i == matches.lastIndex, { nav.navigate(Routes.surah(juz.start.surah, juz.start.ayah)) }) {
                    QNumber(juz.number)
                    Names(AnnotatedString("Juz ${juz.number}"), AnnotatedString("${juzRangeLabel(juz, nameOf)} · ${juz.ayahCount} ayahs"))
                    QStar("▶", p.accentStrong, 0.95) {
                        app.player.playSurah(juz.start.surah, juz.start.ayah)
                        nav.navigate(Routes.surah(juz.start.surah, juz.start.ayah))
                    }
                }
            }
        } else {
            val matches = surahs.filter { surah ->
                if (savedOnly && surah.number !in s.favouriteSurahs) return@filter false
                query.isEmpty() || surah.number.toString() == query ||
                    surah.nameSimple.lowercase().contains(query) || surah.nameEnglish.lowercase().contains(query) ||
                    surah.nameArabic.contains(query)
            }
            item {
                FilterRow("${matches.size} surah${if (matches.size == 1) "" else "s"}", query.isNotEmpty(), { input = "" }) {
                    QChip("☆ Saved", savedOnly) { savedOnly = !savedOnly }
                }
            }
            if (savedOnly) savedAyahs(nav, s.favouriteAyahs) else resume(nav)
            if (matches.isEmpty()) item {
                EmptyState(if (savedOnly) "No favourite surahs yet. Tap a star to save one." else "No surah matched that search.")
            }
            itemsIndexed(matches, key = { _, it -> it.number }) { i, surah ->
                val faved = surah.number in s.favouriteSurahs
                ListRow(i == 0, i == matches.lastIndex, { nav.navigate(Routes.surah(surah.number)) }) {
                    QNumber(surah.number)
                    Names(
                        highlight(surah.nameSimple, query, mark),
                        highlight(surah.nameEnglish, query, mark) + AnnotatedString(" · ${surah.ayahCount} ayahs · ${if (surah.revelationPlace == "makkah") "Meccan" else "Medinan"}"),
                    )
                    T(surah.nameArabic, (1.3 * arabicScale).rsp, p.accentStrong, family = ArabicFamily)
                    QStar(if (faved) "★" else "☆", if (faved) Color(0xFFD0A215) else p.muted, 1.2) { app.settings.toggleFavouriteSurah(surah.number) }
                }
            }
        }
    }
}

/** quran-juz.js juzRangeLabel: "Al-Fatihah 1 – Al-Baqarah 141". */
private fun juzRangeLabel(juz: Juz, nameOf: (Int) -> String): String {
    val from = "${nameOf(juz.start.surah)} ${juz.start.ayah}"
    val to = if (juz.start.surah == juz.end.surah) juz.end.ayah.toString() else "${nameOf(juz.end.surah)} ${juz.end.ayah}"
    return "$from – $to"
}

/** quran-juz.js juzMatches: by number, "juz N" / "para N", or a surah name inside its range. */
private fun juzMatches(juz: Juz, query: String, nameOf: (Int) -> String): Boolean {
    if (query.isEmpty()) return true
    if (juz.number.toString() == query) return true
    if ("juz ${juz.number}".startsWith(query) || "para ${juz.number}".startsWith(query)) return true
    return juz.surahs.any { nameOf(it.surah).lowercase().contains(query) }
}

/** .resume-card: "Continue reading" and where, on the accent colour. */
private fun LazyListScope.resume(nav: NavHostController) {
    item(key = "resume") {
        val app = FortressApp.instance
        val s by app.settings.state.collectAsStateWithLifecycle()
        val last = s.lastReadSurah ?: return@item
        val info = app.content.surahInfo(last) ?: return@item
        val p = LocalPwa.current
        Row(
            Modifier.padding(bottom = 0.7.rd).fillMaxWidth().box(0.8.rd, p.accentStrong, border = null)
                .press { nav.navigate(Routes.surah(last, s.lastReadAyah)) }
                .padding(horizontal = 1.rd, vertical = 0.8.rd),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(0.8.rd),
        ) {
            Column(Modifier.weight(1f)) {
                T("Continue reading", 0.76.rsp, Color.White, Modifier.alpha(0.85f))
                T("${info.nameSimple} $last:${s.lastReadAyah.coerceAtLeast(1)}", 1.rsp, Color.White, Modifier.padding(top = 0.1.rd), weight = 700)
            }
            T("›", 1.4.rsp, Color.White, lineHeight = 1.0)
        }
    }
}

/** .saved-block: the saved ayahs above the saved surahs, each opening at its verse. */
private fun LazyListScope.savedAyahs(nav: NavHostController, keys: Set<String>) {
    val ayahs = keys.mapNotNull { key ->
        val parts = key.split(":").mapNotNull { it.toIntOrNull() }
        if (parts.size == 2) parts[0] to parts[1] else null
    }.sortedWith(compareBy({ it.first }, { it.second }))
    if (ayahs.isEmpty()) return
    item(key = "saved-head") {
        val p = LocalPwa.current
        T(
            "SAVED AYAHS (${ayahs.size})", 0.74.rsp, p.muted, Modifier.padding(start = 0.2.rd, end = 0.2.rd, bottom = 0.45.rd),
            weight = 800, letterSpacing = 0.06,
        )
    }
    itemsIndexed(ayahs, key = { _, it -> "a${it.first}:${it.second}" }) { i, (surah, ayah) ->
        val app = FortressApp.instance
        val p = LocalPwa.current
        val text = remember(surah, ayah) { app.content.surah(surah).ayahs.getOrNull(ayah - 1)?.en.orEmpty() }
        Column(
            Modifier.padding(bottom = if (i == ayahs.lastIndex) 0.9.rd else 0.dp).listCell(i == 0, i == ayahs.lastIndex)
                .press { nav.navigate(Routes.surah(surah, ayah)) }
                .padding(horizontal = 0.9.rd, vertical = 0.75.rd),
            verticalArrangement = Arrangement.spacedBy(0.2.rd),
        ) {
            T("${app.content.surahInfo(surah)?.nameSimple.orEmpty()} $surah:$ayah", 0.76.rsp, p.accentStrong, weight = 800)
            if (text.isNotEmpty()) T(text, 0.86.rsp, p.muted, lineHeight = 1.4, maxLines = 2)
        }
    }
}

/** .quran-filter-row: the count on the left, Clear (while searching) and an optional chip on the right. */
@Composable
private fun FilterRow(count: String, searching: Boolean, onClear: () -> Unit, chip: (@Composable () -> Unit)?) {
    val p = LocalPwa.current
    Row(
        Modifier.fillMaxWidth().padding(bottom = 0.6.rd),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(0.75.rd),
    ) {
        T(count, 1.rsp, p.ink, Modifier.weight(1f))
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.5.rd)) {
            if (searching) TextButton("Clear", onClear, 1.rsp)
            chip?.invoke()
        }
    }
}

/** .chip-toggle: a pill, accent-tinted when active. */
@Composable
fun QChip(label: String, active: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val p = LocalPwa.current
    Box(
        modifier.box(0.dp, if (active) mix(p.accent, 0.15f) else p.paperStrong, pill = true, border = if (active) p.accentStrong else p.line)
            .press(onClick = onClick)
            .padding(horizontal = 0.85.rd, vertical = 0.5.rd),
        contentAlignment = Alignment.Center,
    ) {
        T(label, 0.85.rsp, if (active) p.accentStrong else p.muted, weight = 700, maxLines = 1)
    }
}

/**
 * One cell of a .surah-list: paper inside one rounded box drawn with an inset 1px line, and a
 * hairline (an inset top shadow) between cells.
 */
@Composable
fun Modifier.listCell(first: Boolean, last: Boolean, radius: Dp = 0.85.rd): Modifier {
    val p = LocalPwa.current
    val shape = RoundedCornerShape(
        topStart = if (first) radius else 0.dp, topEnd = if (first) radius else 0.dp,
        bottomStart = if (last) radius else 0.dp, bottomEnd = if (last) radius else 0.dp,
    )
    return this.fillMaxWidth().clip(shape).background(p.paper).drawBehind {
        val w = 1.dp.toPx()
        val r = radius.toPx()
        val arc = Size(2 * r - w, 2 * r - w)
        val stroke = Stroke(w)
        // The outer ring: sides always, top on the first cell, bottom on the last.
        drawLine(p.line, Offset(w / 2, if (first) r else 0f), Offset(w / 2, if (last) size.height - r else size.height), w)
        drawLine(p.line, Offset(size.width - w / 2, if (first) r else 0f), Offset(size.width - w / 2, if (last) size.height - r else size.height), w)
        if (first) {
            drawLine(p.line, Offset(r, w / 2), Offset(size.width - r, w / 2), w)
            drawArc(p.line, 180f, 90f, false, Offset(w / 2, w / 2), arc, style = stroke)
            drawArc(p.line, 270f, 90f, false, Offset(size.width - 2 * r + w / 2, w / 2), arc, style = stroke)
        } else {
            drawLine(p.line, Offset(0f, w / 2), Offset(size.width, w / 2), w)
        }
        if (last) {
            drawLine(p.line, Offset(r, size.height - w / 2), Offset(size.width - r, size.height - w / 2), w)
            drawArc(p.line, 90f, 90f, false, Offset(w / 2, size.height - 2 * r + w / 2), arc, style = stroke)
            drawArc(p.line, 0f, 90f, false, Offset(size.width - 2 * r + w / 2, size.height - 2 * r + w / 2), arc, style = stroke)
        }
    }
}

/** .surah-row: number, names, then whatever the row carries, 0.8rem apart. */
@Composable
private fun ListRow(first: Boolean, last: Boolean, onClick: () -> Unit, content: @Composable RowScope.() -> Unit) {
    Row(
        Modifier.listCell(first, last).press(onClick = onClick).padding(horizontal = 0.9.rd, vertical = 0.8.rd),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(0.8.rd),
        content = content,
    )
}

@Composable
private fun RowScope.Names(title: AnnotatedString, sub: AnnotatedString) {
    val p = LocalPwa.current
    Column(Modifier.weight(1f)) {
        T(title, 1.rsp, p.ink, weight = 700)
        T(sub, 0.79.rsp, p.muted, Modifier.padding(top = 0.12.rd))
    }
}

/** .surah-number: the accent-tinted circle with the number. */
@Composable
fun QNumber(n: Int) {
    val p = LocalPwa.current
    Box(Modifier.size(2.2.rd).box(0.dp, mix(p.accent, 0.16f), pill = true, border = null), contentAlignment = Alignment.Center) {
        T("$n", 0.85.rsp, p.accentStrong, weight = 700)
    }
}

/** .star-toggle: a bare 2.2rem circle holding one glyph. */
@Composable
fun QStar(glyph: String, color: Color, sizeRem: Double, onClick: () -> Unit) {
    Box(Modifier.size(2.2.rd).clip(RoundedCornerShape(50)).press(onClick = onClick), contentAlignment = Alignment.Center) {
        T(glyph, sizeRem.rsp, color, lineHeight = 1.0, align = TextAlign.Center)
    }
}
