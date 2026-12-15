package org.fortressofmuslim.app.ui.web

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import org.fortressofmuslim.app.ui.theme.LocalPwa

// Pieces of the duas pages, from home.css and reader.css.

data class Chip(val key: String, val label: String, val count: Int?, val active: Boolean)

/** .filter-strip / .mood-chips: a sideways-scrolling row of .filter-chip buttons. */
@Composable
fun ChipStrip(chips: List<Chip>, onSelect: (String) -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier.horizontalScroll(rememberScrollState()).padding(top = 0.1.rd, bottom = 0.7.rd),
        horizontalArrangement = Arrangement.spacedBy(0.45.rd),
    ) {
        chips.forEach { FilterChip(it.label, it.count, it.active) { onSelect(it.key) } }
    }
}

/** .filter-chip with its .chip-count. */
@Composable
fun FilterChip(label: String, count: Int?, active: Boolean, onClick: () -> Unit) {
    val p = LocalPwa.current
    val color = if (active) Color.White else p.muted
    Row(
        Modifier.box(0.dp, if (active) p.accentStrong else mix(p.paperStrong, 0.88f), pill = true, border = if (active) mix(p.accentStrong, 0.6f, p.line) else p.line)
            .press(onClick = onClick)
            .padding(horizontal = 0.75.rd, vertical = 0.48.rd),
    ) {
        T(label, 0.86.rsp, color, weight = 700, maxLines = 1, modifier = Modifier.alignByBaseline())
        if (count != null) {
            T(
                "$count", 0.72.rsp, color, weight = 800, maxLines = 1,
                modifier = Modifier.alignByBaseline().padding(start = 0.3.rd)
                    .box(0.dp, mix(color, 0.16f), pill = true, border = null).padding(horizontal = 0.42.rd, vertical = 0.05.rd),
            )
        }
    }
}

/** .dua-row: title and meta, with the round star on the right. */
@Composable
fun DuaRow(title: String, meta: String, starred: Boolean, onOpen: () -> Unit, onStar: () -> Unit, modifier: Modifier = Modifier) {
    val p = LocalPwa.current
    Row(
        modifier.widthIn(max = 960.dp).fillMaxWidth()
            .boxShadow(0.8.rd, 8.dp, 20.dp, Color(0x14362A18))
            .box(0.8.rd, mix(p.paper, 0.94f, Color.White))
            .press(onClick = onOpen)
            .padding(start = 0.95.rd, end = 0.7.rd, top = 0.78.rd, bottom = 0.78.rd),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(0.65.rd),
    ) {
        Column(Modifier.weight(1f)) {
            T(title, 1.rsp, p.ink, weight = 700, lineHeight = 1.35, maxLines = 1)
            T(meta, 0.83.rsp, p.muted, Modifier.padding(top = 0.22.rd), maxLines = 1)
        }
        Box(Modifier.size(2.7.rd, 2.35.rd), contentAlignment = Alignment.CenterStart) {
            StarCircle(starred, 2.35.rd, 1.3, onStar, border = true, background = Color.Transparent, shadow = false)
        }
    }
}

/** .row-star / .star-button: ☆, or a gold ★ when saved. */
@Composable
fun StarCircle(on: Boolean, size: Dp, glyphRem: Double, onClick: () -> Unit, border: Boolean = true, background: Color? = null, shadow: Boolean = true) {
    val p = LocalPwa.current
    val color = if (on) Color(0xFFD99A1F) else p.accentStrong
    if (shadow) {
        RoundButton(size, onClick) { Glyph(if (on) "★" else "☆", glyphRem.rsp, color) }
    } else {
        Box(
            Modifier.size(size).box(0.dp, background ?: Color.Transparent, pill = true, border = if (border) p.line else null).press(onClick = onClick),
            contentAlignment = Alignment.Center,
        ) { Glyph(if (on) "★" else "☆", glyphRem.rsp, color) }
    }
}

/** .load-more-button. */
@Composable
fun LoadMoreButton(text: String, onClick: () -> Unit) {
    val p = LocalPwa.current
    Box(
        Modifier.padding(top = 1.rd).widthIn(max = 18.rd).fillMaxWidth()
            .boxShadow(0.dp, 6.dp, 18.dp, Color(0x14282219), pill = true)
            .box(0.dp, p.paperStrong, pill = true)
            .press(onClick = onClick)
            .padding(horizontal = 1.rd, vertical = 0.74.rd),
        contentAlignment = Alignment.Center,
    ) { T(text, 1.rsp, p.accentStrong, weight = 800, align = TextAlign.Center) }
}

/** .empty-state: a dashed box with a muted, centred line. */
@Composable
fun EmptyState(text: String, modifier: Modifier = Modifier) {
    val p = LocalPwa.current
    T(
        text, 1.rsp, p.muted, align = TextAlign.Center,
        modifier = modifier.fillMaxWidth().dashedBox(0.9.rd, p.line, mix(p.paper, 0.76f)).padding(horizontal = 1.rd, vertical = 2.2.rd),
    )
}

/** A 1px dashed border, as CSS border: 1px dashed draws it. */
fun Modifier.dashedBox(radius: Dp, color: Color, background: Color): Modifier = drawBehind {
    val r = CornerRadius(radius.toPx())
    drawRoundRect(background, cornerRadius = r)
    val w = 1.dp.toPx()
    drawRoundRect(
        color, topLeft = androidx.compose.ui.geometry.Offset(w / 2, w / 2),
        size = androidx.compose.ui.geometry.Size(size.width - w, size.height - w), cornerRadius = r,
        style = Stroke(w, pathEffect = PathEffect.dashPathEffect(floatArrayOf(3 * w, 3 * w))),
    )
}.padding(1.dp)
