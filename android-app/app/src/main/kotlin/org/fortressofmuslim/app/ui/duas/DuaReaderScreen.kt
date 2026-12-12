package org.fortressofmuslim.app.ui.duas

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.widget.Toast
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.playback.MediaKey
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.arabicStyle
import org.fortressofmuslim.core.Dua
import org.fortressofmuslim.core.DuaSegment

/** Swipe left and right through the duas of the group the person came from, as in the PWA. */
@Composable
fun DuaReaderScreen(nav: NavHostController, id: Int, group: String) {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    val list = remember(group) { duasInGroup(app.content.duas, group, s).ifEmpty { app.content.duas } }
    val start = list.indexOfFirst { it.id == id }.coerceAtLeast(0)
    val pager = rememberPagerState(initialPage = start) { list.size }
    val current = list[pager.currentPage.coerceIn(0, list.lastIndex)]
    val context = LocalContext.current

    Column(Modifier.fillMaxSize()) {
        AppBar(
            title = current.title,
            subtitle = "${pager.currentPage + 1} of ${list.size} · ${groupLabel(group)}",
            onBack = { nav.popBackStack() },
            actions = {
                IconButton(onClick = { app.settings.toggleFavouriteDua(current.id) }) {
                    val fav = current.id in s.favouriteDuas
                    Icon(if (fav) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder, if (fav) "Remove favourite" else "Add favourite")
                }
                IconButton(onClick = {
                    val text = shareText(current)
                    context.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(current.title, text))
                    Toast.makeText(context, "Copied", Toast.LENGTH_SHORT).show()
                }) { Icon(Icons.Filled.ContentCopy, "Copy") }
                IconButton(onClick = {
                    val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, shareText(current))
                    context.startActivity(Intent.createChooser(send, "Share dua"))
                }) { Icon(Icons.Filled.Share, "Share") }
            },
        )
        HorizontalPager(pager, Modifier.fillMaxSize(), key = { list[it].id }) { page ->
            DuaPage(list[page])
        }
    }
}

@Composable
private fun DuaPage(dua: Dua) {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    val playing by app.player.state.collectAsStateWithLifecycle()
    LazyColumn(Modifier.fillMaxSize(), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (dua.titleArabic.isNotBlank()) item {
            Text(dua.titleArabic, style = arabicStyle(20.sp), color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.fillMaxWidth())
        }
        itemsIndexed(dua.parts) { index, part ->
            val tracks = remember(dua.uid, index) { app.content.duaTracks(dua.uid, index) }
            val key = playing.key as? MediaKey.DuaPart
            val thisPlaying = key != null && key.uid == dua.uid && key.part == index && playing.isPlaying
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp)) {
                    if (dua.parts.size > 1 || tracks.isNotEmpty()) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(if (dua.parts.size > 1) "Part ${index + 1}" else "", style = MaterialTheme.typography.labelLarge, modifier = Modifier.weight(1f))
                            if (tracks.isNotEmpty()) IconButton(onClick = {
                                if (thisPlaying) app.player.toggle() else app.player.playDuaPart(dua.uid, index, tracks.size)
                            }) {
                                Icon(if (thisPlaying) Icons.Filled.Pause else Icons.Filled.PlayArrow, if (thisPlaying) "Pause" else "Play")
                            }
                        }
                    }
                    part.forEach { seg -> Segment(seg, s.arabicSize, s.showTransliteration, s.showTranslation) }
                }
            }
        }
        item { Spacer(Modifier.height(24.dp)) }
    }
}

@Composable
private fun Segment(seg: DuaSegment, arabicSize: Float, translit: Boolean, translation: Boolean) {
    when (seg.kind) {
        "arabic" -> Text(seg.text, style = arabicStyle(arabicSize.sp), modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp))
        "transliteration" -> if (translit) Text(seg.text, style = MaterialTheme.typography.bodyMedium, fontStyle = FontStyle.Italic, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(vertical = 4.dp))
        "translation" -> if (translation) Text(seg.text, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(vertical = 4.dp))
        "reference" -> Text(seg.text, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 6.dp))
        else -> Text(seg.text, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(vertical = 4.dp))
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
