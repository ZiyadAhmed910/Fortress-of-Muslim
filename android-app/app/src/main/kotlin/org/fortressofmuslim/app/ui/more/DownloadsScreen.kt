package org.fortressofmuslim.app.ui.more

import android.text.format.Formatter
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.downloads.Downloads
import org.fortressofmuslim.app.playback.AudioFiles
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.core.QuranAudio

@Composable
fun DownloadsScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val context = LocalContext.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    val allName = Downloads.allName(s.reciter)
    val all by remember(allName) { Downloads.progress(context, allName) }.collectAsStateWithLifecycle(null)
    var tick by remember { mutableIntStateOf(0) }
    val surahs = app.content.quranIndex.surahs
    val counts = remember(s.reciter, all, tick) { surahs.associate { it.number to AudioFiles.savedCount(context, s.reciter, it.number, it.ayahCount) } }
    val bytes = remember(counts) { AudioFiles.totalBytes(context) }
    val complete = surahs.count { (counts[it.number] ?: 0) >= it.ayahCount }

    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 24.dp)) {
        item { AppBar("Downloads", onBack = { nav.popBackStack() }, subtitle = "${QuranAudio.reciter(s.reciter).name} · ${Formatter.formatShortFileSize(context, bytes)} used") }
        item {
            Column(Modifier.padding(16.dp)) {
                Text("$complete of 114 surahs saved for offline listening.", style = MaterialTheme.typography.bodyLarge)
                val p = all
                if (p != null) {
                    Text(if (p.total > 0) "Downloading: ${p.done} of ${p.total} ayahs, surah ${p.surah}" else "Waiting for a connection", style = MaterialTheme.typography.bodySmall)
                    if (p.total > 0) LinearProgressIndicator(progress = { p.done.toFloat() / p.total }, modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp))
                    OutlinedButton(onClick = { Downloads.cancel(context, allName) }) { Text("Stop") }
                } else if (complete < 114) {
                    Text("The whole Quran is about 6,000 files and can take over 1 GB. Wi-Fi is best.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Button(onClick = { Downloads.downloadAll(context, s.reciter) }, modifier = Modifier.padding(top = 8.dp)) { Text("Download the whole Quran") }
                }
            }
        }
        items(surahs.filter { (counts[it.number] ?: 0) > 0 }, key = { it.number }) { info ->
            val saved = counts[info.number] ?: 0
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("${info.number}. ${info.nameSimple}", style = MaterialTheme.typography.bodyLarge)
                    Text(if (saved >= info.ayahCount) "Complete" else "$saved of ${info.ayahCount} ayahs", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                IconButton(onClick = { AudioFiles.deleteSurah(context, s.reciter, info.number); tick++ }) { Icon(Icons.Filled.Delete, "Delete ${info.nameSimple}") }
            }
            HorizontalDivider()
        }
    }
}
