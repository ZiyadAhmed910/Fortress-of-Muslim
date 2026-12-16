package org.fortressofmuslim.app.ui.duas

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.playback.MediaKey
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.ArabicFamily
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.Icons
import org.fortressofmuslim.app.ui.web.RoundButton
import org.fortressofmuslim.app.ui.web.StarCircle
import org.fortressofmuslim.app.ui.web.SvgIcon
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.WebIcon
import org.fortressofmuslim.app.ui.web.WebLazyPage
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.cssLinear
import org.fortressofmuslim.app.ui.web.isNarrow
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.app.ui.web.themeShadow
import org.fortressofmuslim.core.Dua
import org.fortressofmuslim.core.DuaSegment
import kotlin.math.abs

/** reader.js ROLE_NOTES: what a part is, when it is not a plain supplication. */
private val roleNotes = mapOf(
    "framed" to ("In context" to "The narration around the words, as the book gives them."),
    "instruction" to ("Guidance" to "What to do here -- there are no set words to recite."),
    "virtue" to ("Virtue" to "The reward of a deed, not words to recite."),
)

/** reader.js segmentClass: Arabic script reads as Arabic, a quoted line as a translation. */
private fun segmentClass(seg: DuaSegment): String {
    if (seg.kind == "context") return "context"
    val text = seg.text.trim()
    if (text.any { it in '؀'..'ۿ' }) return "arabic"
    if (text.startsWith('‘') || text.startsWith('“')) return "translation"
    return seg.kind
}

/**
 * The website's reader: one part of one dua at a time. Previous and next step through the parts,
 * then on to the neighbouring dua in the list the person came from; a sideways swipe does the same.
 */
@Composable
fun DuaReaderScreen(nav: NavHostController, id: Int, group: String) {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    val list = remember(group) { duasInGroup(app.content.duas, group, s).ifEmpty { app.content.duas } }
    var index by rememberSaveable { mutableIntStateOf(list.indexOfFirst { it.id == id }.coerceAtLeast(0)) }
    var part by rememberSaveable { mutableIntStateOf(0) }
    val dua = list[index.coerceIn(0, list.lastIndex)]
    val parts = dua.parts.size.coerceAtLeast(1)
    val context = LocalContext.current
    val listState = rememberLazyListState()
    LaunchedEffect(index, part) { listState.scrollToItem(0) }

    fun previous() {
        if (part > 0) part -= 1 else if (index > 0) { index -= 1; part = list[index].parts.size.coerceAtLeast(1) - 1 }
    }
    fun next() {
        if (part < parts - 1) part += 1 else if (index < list.lastIndex) { index += 1; part = 0 }
    }

    // Back from the reader stops the dua recording, as the website does.
    val leave = { app.player.stopIf { it is org.fortressofmuslim.app.playback.MediaKey.DuaPart }; nav.popBackStack(); Unit }
    androidx.activity.compose.BackHandler(onBack = leave)

    WebLazyPage(
        Bar("${dua.id}. ${dua.title}", "${part + 1} of $parts", back = leave, logo = false),
        state = listState,
        bottom = 5.4.rd,
        overlay = {
            ReaderControls(
                canPrevious = !(index == 0 && part == 0),
                canNext = !(index == list.lastIndex && part == parts - 1),
                onPrevious = ::previous,
                onNext = ::next,
                onShare = {
                    val send = Intent(Intent.ACTION_SEND).setType("text/plain")
                        .putExtra(Intent.EXTRA_TITLE, dua.title).putExtra(Intent.EXTRA_TEXT, entryText(dua))
                    context.startActivity(Intent.createChooser(send, null))
                },
                onCopy = {
                    context.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(dua.title, entryText(dua)))
                    Toast.makeText(context, "Copied full dua.", Toast.LENGTH_SHORT).show()
                },
                onZoomOut = { app.settings.setFontScale(s.fontScale - 0.12f) },
                onZoomIn = { app.settings.setFontScale(s.fontScale + 0.12f) },
            )
        },
    ) {
        item(key = "card") {
            ReaderCard(
                dua, part, s.fontScale, if (s.largeArabic) 1.16f else 1f,
                starred = dua.id in s.favouriteDuas,
                onStar = { app.settings.toggleFavouriteDua(dua.id) },
                onSwipe = { if (it < 0) next() else previous() },
            )
        }
    }
}

@Composable
private fun ReaderCard(
    dua: Dua, part: Int, fs: Float, arabicScale: Float, starred: Boolean, onStar: () -> Unit, onSwipe: (Float) -> Unit,
) {
    val p = LocalPwa.current
    val screenHeight = LocalConfiguration.current.screenHeightDp.dp
    val radius = 0.9.rd
    val role = dua.partRoles.getOrNull(part) ?: "supplication"
    Column(
        Modifier.padding(top = 0.45.rd).fillMaxWidth()
            .heightIn(min = screenHeight - 11.rd)
            .themeShadow(radius)
            .box(radius, p.paper)
            .drawBehind {
                if (p.dark) {
                    drawRect(Brush.verticalGradient(listOf(Color(0x06FFFFFF), Color(0x00FFFFFF)), startY = 0f, endY = 12.rd.toPx()))
                } else {
                    val rem = 16.dp.toPx()
                    drawRect(cssLinear(120f, size, listOf(0f to Color(0x73FFFFFF), 0.42f to Color(0x00FFFFFF), 1f to Color(0x00FFFFFF))))
                    drawRect(Brush.radialGradient(listOf(Color(0x33D8D8D0), Color(0x00D8D8D0)), center = Offset(size.width * 0.75f, size.height * 0.7f), radius = 20 * rem))
                    drawRect(Brush.radialGradient(listOf(Color(0xF2FFFFFF), Color(0x00FFFFFF)), center = Offset(size.width * 0.2f, size.height * 0.12f), radius = 18 * rem))
                }
            }
            .pointerInput(dua.id, part) {
                var dx = 0f
                detectHorizontalDragGestures(onDragStart = { dx = 0f }, onDragEnd = { if (abs(dx) > 56.dp.toPx()) onSwipe(dx) }) { _, amount -> dx += amount }
            }
            .padding(1.rd),
    ) {
        // .reader-heading: the title centred, the star on the right, a hairline under both.
        Row(
            Modifier.fillMaxWidth()
                .drawBehind { drawLine(p.line, Offset(0f, size.height - 0.5f), Offset(size.width, size.height - 0.5f), 1.dp.toPx()) }
                .padding(bottom = 0.65.rd),
            horizontalArrangement = Arrangement.spacedBy(0.7.rd),
            verticalAlignment = Alignment.Top,
        ) {
            T("${dua.id}. ${dua.title}", (1.18 * fs).rsp, p.ink, Modifier.weight(1f), weight = 700, lineHeight = 1.28, align = TextAlign.Center)
            Box(Modifier.width(2.55.rd)) { StarCircle(starred, 2.45.rd, 1.45, onStar) }
        }
        T(
            "${part + 1}/${dua.parts.size}", (0.98 * fs).rsp, p.muted, align = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().padding(top = 0.65.rd, bottom = 1.2.rd),
        )
        DuaAudio(dua, part)
        // .dua-content: a 1.25rem gap between the role note and each segment.
        Column(verticalArrangement = Arrangement.spacedBy(1.25.rd)) {
            roleNotes[role]?.let { (label, detail) -> RoleNote(role, label, detail, fs) }
            dua.parts.getOrNull(part).orEmpty().forEach { seg -> Segment(seg.text, segmentClass(seg), role, fs, arabicScale) }
        }
    }
}

@Composable
private fun RoleNote(role: String, label: String, detail: String, fs: Float) {
    val p = LocalPwa.current
    val virtue = role == "virtue"
    val rule = if (virtue) Color(0xFFB8892A) else p.accent
    Row(
        Modifier.fillMaxWidth().height(IntrinsicSize.Min)
            .box(0.6.rd, if (virtue) mix(Color(0xFFD4A23A), 0.11f) else mix(p.accent, 0.09f), border = null),
    ) {
        Spacer(Modifier.width(3.dp).fillMaxHeight().background(rule))
        Column(
            Modifier.padding(start = 0.75.rd - 3.dp, end = 0.75.rd, top = 0.55.rd, bottom = 0.55.rd),
            verticalArrangement = Arrangement.spacedBy(0.18.rd),
        ) {
            T(
                label.uppercase(), 0.72.rsp,
                if (virtue) (if (p.dark) Color(0xFFE7C178) else Color(0xFF9A6F17)) else p.accentStrong,
                weight = 750, letterSpacing = 0.07,
            )
            T(detail, (0.84 * fs).rsp, p.muted, lineHeight = 1.4)
        }
    }
}

/**
 * Each kind of text set as the website's .segment rules set it. The reader card sets plain text at
 * 1.18rem with a 1.48 line height; elsewhere (a hadith) it is 1rem at the normal line height.
 */
@Composable
fun Segment(text: String, cls: String, role: String, fs: Float, arabicScale: Float, body: androidx.compose.ui.unit.TextUnit = (1.18 * fs).rsp, line: Double? = 1.48) {
    val p = LocalPwa.current
    when (cls) {
        "arabic" -> T(
            text, (1.55 * fs * arabicScale).rsp, p.ink, Modifier.fillMaxWidth(), lineHeight = 1.9, align = TextAlign.Right,
            family = ArabicFamily, style = TextStyle(textDirection = TextDirection.Rtl),
        )
        "transliteration" -> T(text, body, p.ink, weight = 600, lineHeight = line)
        "translation" -> T(
            text, body,
            when {
                role == "instruction" || role == "virtue" -> p.ink
                p.dark -> Color(0xFFEEE7DC)
                else -> mix(p.ink, 0.88f, p.muted)
            },
            lineHeight = line,
        )
        "context" -> T(text, (0.95 * fs).rsp, p.muted, italic = true, lineHeight = 1.5)
        "reference" -> Column {
            Spacer(Modifier.fillMaxWidth().height(1.dp).background(p.line))
            T(text, (0.78 * fs).rsp, p.muted, Modifier.padding(top = 0.8.rd), lineHeight = 1.5)
        }
        "comment" -> Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min)) {
            Spacer(Modifier.width(3.dp).fillMaxHeight().background(p.accent))
            T(text, (1.03 * fs).rsp, if (p.dark) Color(0xFFD0C8BA) else p.muted, Modifier.padding(start = 0.85.rd), italic = true, lineHeight = line)
        }
        else -> T(text, body, p.ink, lineHeight = line)
    }
}

/** .dua-audio: "Recited by" and one Listen button per recording, or nothing for a silent part. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun DuaAudio(dua: Dua, part: Int) {
    val p = LocalPwa.current
    val app = FortressApp.instance
    val tracks = remember(dua.uid, part) { app.content.duaTracks(dua.uid, part) }
    if (tracks.isEmpty()) return
    val playing by app.player.state.collectAsStateWithLifecycle()
    val reciter = app.content.duaAudio.reciter
    FlowRow(
        Modifier.fillMaxWidth().padding(top = 4.dp, bottom = 14.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        if (reciter.isNotBlank()) T("Recited by $reciter", 0.82.rsp, p.muted, Modifier.fillMaxWidth(), align = TextAlign.Center)
        tracks.forEachIndexed { i, track ->
            val key = playing.key as? MediaKey.DuaPart
            val on = key != null && key.uid == dua.uid && key.part == part && key.index == i && playing.isPlaying
            Row(
                Modifier.heightIn(min = 40.dp).box(0.dp, p.paperStrong, pill = true, border = if (on) p.accent else p.line)
                    .press { if (on) app.player.toggle() else app.player.playDuaTrack(dua.uid, part, i) }
                    .padding(start = 10.dp, end = 14.dp, top = 6.dp, bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                SvgIcon(if (on) Icons.Pause else Icons.Play, 20.dp, p.accent)
                T(track.label ?: "Listen", 1.rsp, p.ink, weight = 600)
                T("%d:%02d".format(track.seconds / 60, track.seconds % 60), 0.83.rsp, p.muted, weight = 500)
            }
        }
    }
}

/** .reader-controls: previous, share, copy, zoom out, zoom in, next, in a pill fixed to the bottom. */
@Composable
private fun BoxScope.ReaderControls(
    canPrevious: Boolean, canNext: Boolean, onPrevious: () -> Unit, onNext: () -> Unit,
    onShare: () -> Unit, onCopy: () -> Unit, onZoomOut: () -> Unit, onZoomIn: () -> Unit,
) {
    val p = LocalPwa.current
    val narrow = isNarrow()
    val column = if (narrow) 2.35.rd else 2.65.rd
    val button = if (narrow) 2.2.rd else 2.45.rd
    val gap = if (narrow) 0.26.rd else 0.42.rd
    Row(
        Modifier.align(Alignment.BottomCenter).padding(bottom = 0.7.rd, start = 0.5.rd, end = 0.5.rd)
            .widthIn(max = 28.rd).fillMaxWidth()
            .themeShadow(0.dp, pill = true)
            .box(0.dp, mix(p.paperStrong, 0.9f), pill = true)
            .padding(0.42.rd),
        horizontalArrangement = Arrangement.spacedBy(gap, Alignment.CenterHorizontally),
    ) {
        val tools: List<Triple<WebIcon, Boolean, () -> Unit>> = listOf(
            Triple(Icons.Previous, canPrevious, onPrevious),
            Triple(Icons.Share, true, onShare),
            Triple(Icons.Copy, true, onCopy),
            Triple(Icons.ZoomOut, true, onZoomOut),
            Triple(Icons.ZoomIn, true, onZoomIn),
            Triple(Icons.Next, canNext, onNext),
        )
        tools.forEach { (icon, enabled, onClick) ->
            Box(Modifier.width(column), contentAlignment = Alignment.Center) {
                RoundButton(button, onClick, enabled) { SvgIcon(icon, 1.35.rd, p.accentStrong, stroke = 2.15f) }
            }
        }
    }
}

/** reader.js entryText: the number and title, then each part (labelled when there are several). */
fun entryText(dua: Dua): String {
    val body = dua.parts.mapIndexed { i, part ->
        val lines = part.joinToString("\n") { it.text }
        if (dua.parts.size > 1) "Part ${i + 1}/${dua.parts.size}\n$lines" else lines
    }.joinToString("\n\n")
    return "${dua.id}. ${dua.title}\n\n$body"
}

fun shareText(dua: Dua): String = entryText(dua)
