package org.fortressofmuslim.app.ui.duas

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.ZoomOut
import androidx.compose.material.icons.outlined.ZoomIn
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.launch
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.playback.MediaKey
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.CircleIconButton
import org.fortressofmuslim.app.ui.components.FloatingNavClearance
import org.fortressofmuslim.app.ui.components.StarButton
import org.fortressofmuslim.app.ui.components.arabicStyle
import org.fortressofmuslim.app.ui.components.pwaCard
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.core.Dua
import org.fortressofmuslim.core.DuaSegment

/** Swipe left and right through the duas of the group the person came from, as in the PWA. */
@Composable
fun DuaReaderScreen(nav: NavHostController, id: Int, group: String) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    val list = remember(group) { duasInGroup(app.content.duas, group, s).ifEmpty { app.content.duas } }
    val start = list.indexOfFirst { it.id == id }.coerceAtLeast(0)
    val pager = rememberPagerState(initialPage = start) { list.size }
    val scope = rememberCoroutineScope()
    val current = list[pager.currentPage.coerceIn(0, list.lastIndex)]
    val context = LocalContext.current

    Column(Modifier.fillMaxSize()) {
        AppBar(groupLabel(group), onBack = { nav.popBackStack() }, subtitle = "${pager.currentPage + 1} of ${list.size}", showLogo = false)
        Box(Modifier.weight(1f).fillMaxWidth()) {
            HorizontalPager(pager, Modifier.fillMaxSize(), key = { list[it].id }) { page ->
                DuaPage(list[page])
            }
            // The website's floating reader controls (.reader-controls): previous, share, copy, smaller, larger, next.
            val shape = RoundedCornerShape(50)
            Row(
                Modifier.align(Alignment.BottomCenter).padding(10.dp)
                    .shadow(14.dp, shape, ambientColor = p.shadow, spotColor = p.shadow)
                    .clip(shape)
                    .background(p.paperStrong.copy(alpha = 0.94f))
                    .border(1.dp, p.line, shape)
                    .padding(6.dp),
                horizontalArrangement = Arrangement.spacedBy(7.dp),
            ) {
                CircleIconButton(Icons.AutoMirrored.Filled.KeyboardArrowLeft, "Previous dua", { if (pager.currentPage > 0) scope.launch { pager.animateScrollToPage(pager.currentPage - 1) } }, size = 42.dp)
                CircleIconButton(Icons.Outlined.Share, "Share dua", {
                    val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, shareText(current))
                    context.startActivity(Intent.createChooser(send, "Share dua"))
                }, size = 42.dp)
                CircleIconButton(Icons.Outlined.ContentCopy, "Copy dua", {
                    context.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(current.title, shareText(current)))
                    Toast.makeText(context, "Copied", Toast.LENGTH_SHORT).show()
                }, size = 42.dp)
                CircleIconButton(Icons.Outlined.ZoomOut, "Smaller text", { app.settings.setArabicSize(s.arabicSize - 2f) }, size = 42.dp)
                CircleIconButton(Icons.Outlined.ZoomIn, "Larger text", { app.settings.setArabicSize(s.arabicSize + 2f) }, size = 42.dp)
                CircleIconButton(Icons.AutoMirrored.Filled.KeyboardArrowRight, "Next dua", { if (pager.currentPage < list.lastIndex) scope.launch { pager.animateScrollToPage(pager.currentPage + 1) } }, size = 42.dp)
            }
        }
    }
}

@Composable
private fun DuaPage(dua: Dua) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    val playing by app.player.state.collectAsStateWithLifecycle()
    // The website zooms all reader text together; the Arabic size setting stands in for that scale.
    val scale = s.arabicSize / 28f
    LazyColumn(
        Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 8.dp, bottom = FloatingNavClearance),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        item {
            Column(Modifier.widthIn(max = 720.dp).fillMaxWidth().pwaCard(RoundedCornerShape(14.dp)).padding(horizontal = 18.dp, vertical = 18.dp)) {
                Row(
                    Modifier.fillMaxWidth().drawBehind {
                        drawLine(p.line, Offset(0f, size.height), Offset(size.width, size.height), 1.dp.toPx())
                    }.padding(bottom = 10.dp),
                    verticalAlignment = Alignment.Top,
                ) {
                    Spacer(Modifier.width(39.dp))
                    Text(
                        dua.title, color = p.ink, fontSize = (18.9f * scale).sp, fontWeight = FontWeight.Bold, lineHeight = (24f * scale).sp,
                        textAlign = TextAlign.Center, modifier = Modifier.weight(1f).padding(horizontal = 8.dp),
                    )
                    StarButton(dua.id in s.favouriteDuas, { app.settings.toggleFavouriteDua(dua.id) }, size = 39.dp)
                }
                val parts = dua.parts.size
                Text(
                    "$parts part${if (parts == 1) "" else "s"}", color = p.muted, fontSize = (15.7f * scale).sp,
                    textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 10.dp, bottom = 16.dp),
                )
                if (dua.titleArabic.isNotBlank()) {
                    Text(dua.titleArabic, style = arabicStyle((s.arabicSize * 0.75f).sp), color = p.muted, modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp))
                }
                dua.parts.forEachIndexed { index, part ->
                    if (index > 0) Spacer(Modifier.fillMaxWidth().padding(vertical = 14.dp).height(1.dp).background(p.line))
                    val tracks = remember(dua.uid, index) { app.content.duaTracks(dua.uid, index) }
                    val key = playing.key as? MediaKey.DuaPart
                    val thisPlaying = key != null && key.uid == dua.uid && key.part == index && playing.isPlaying
                    if (parts > 1) {
                        Text("Part ${index + 1}", color = p.accentStrong, fontSize = 12.sp, fontWeight = FontWeight.ExtraBold, modifier = Modifier.padding(bottom = 6.dp))
                    }
                    if (tracks.isNotEmpty()) {
                        Box(Modifier.fillMaxWidth().padding(bottom = 12.dp), contentAlignment = Alignment.Center) {
                            AudioPill(thisPlaying) {
                                if (thisPlaying) app.player.toggle() else app.player.playDuaPart(dua.uid, index, tracks.size)
                            }
                        }
                    }
                    Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
                        part.forEach { seg -> Segment(seg, s.arabicSize, scale, s.showTransliteration, s.showTranslation) }
                    }
                }
            }
        }
    }
}

/** The website's recitation button (.dua-audio-button). */
@Composable
private fun AudioPill(playing: Boolean, onClick: () -> Unit) {
    val p = LocalPwa.current
    val shape = RoundedCornerShape(50)
    Row(
        Modifier.clip(shape).background(p.paperStrong).border(1.dp, if (playing) p.accent else p.line, shape)
            .clickable(onClick = onClick).heightIn(min = 40.dp).padding(start = 10.dp, end = 14.dp, top = 6.dp, bottom = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(if (playing) Icons.Filled.Pause else Icons.Filled.PlayArrow, null, tint = p.accent, modifier = Modifier.size(20.dp))
        Spacer(Modifier.width(8.dp))
        Text(if (playing) "Pause" else "Listen", color = p.ink, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
    }
}

/** Each kind of text set the way the website's reader sets it (reader segment styles in its CSS). */
@Composable
private fun Segment(seg: DuaSegment, arabicSize: Float, scale: Float, translit: Boolean, translation: Boolean) {
    val p = LocalPwa.current
    val body = (18.9f * scale).sp
    when (seg.kind) {
        "arabic" -> Text(seg.text, style = arabicStyle((arabicSize * 0.89f).sp), color = p.ink, textAlign = TextAlign.Right, modifier = Modifier.fillMaxWidth())
        "transliteration" -> if (translit) Text(seg.text, color = p.ink, fontSize = body, fontWeight = FontWeight.SemiBold, lineHeight = body * 1.48f)
        "translation" -> if (translation) Text(seg.text, color = p.ink.copy(alpha = 0.9f), fontSize = body, lineHeight = body * 1.48f)
        "reference" -> Text(seg.text, color = p.accentStrong, fontSize = (14f * scale).sp, fontWeight = FontWeight.SemiBold)
        "context" -> Text(seg.text, color = p.muted, fontSize = (15.2f * scale).sp, fontStyle = FontStyle.Italic, lineHeight = (22.8f * scale).sp)
        else -> Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min)) {
            // .segment.comment: an italic aside behind a blue rule.
            Spacer(Modifier.width(3.dp).fillMaxHeight().background(p.accent))
            Text(seg.text, color = p.muted, fontSize = (16.5f * scale).sp, fontStyle = FontStyle.Italic, lineHeight = (24f * scale).sp, modifier = Modifier.padding(start = 13.dp))
        }
    }
}

fun shareText(dua: Dua): String = buildString {
    appendLine(dua.title)
    appendLine()
    dua.parts.forEach { part ->
        part.filter { it.kind in setOf("arabic", "transliteration", "translation", "reference") }.forEach { appendLine(it.text) }
        appendLine()
    }
    dua.canonicalUrl?.let { append(it) }
}.trim()
