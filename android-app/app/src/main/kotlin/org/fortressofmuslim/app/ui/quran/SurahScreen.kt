package org.fortressofmuslim.app.ui.quran

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.DownloadDone
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.runtime.CompositionLocalProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.downloads.Downloads
import org.fortressofmuslim.app.playback.AudioFiles
import org.fortressofmuslim.app.playback.MediaKey
import org.fortressofmuslim.app.playback.WordPlayer
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.arabicStyle
import org.fortressofmuslim.app.ui.theme.LocalDarkTheme
import org.fortressofmuslim.core.Ayah
import org.fortressofmuslim.core.QuranAudio
import org.fortressofmuslim.core.Tajweed
import org.fortressofmuslim.core.arabicNumber

private val repeatLabels = listOf("off" to "No repeat", "ayah" to "Repeat ayah", "surah" to "Repeat surah")

@OptIn(kotlinx.coroutines.FlowPreview::class)
@Composable
fun SurahScreen(nav: NavHostController, number: Int, startAyah: Int) {
    val app = FortressApp.instance
    val context = LocalContext.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    val now by app.player.state.collectAsStateWithLifecycle()
    val surah = remember(number) { app.content.surah(number) }
    val words = remember(number, s.wordByWord) { if (s.wordByWord) app.content.words(number) else null }
    // Item 0 is the header, so ayah n sits at index n.
    val list = rememberLazyListState(initialFirstVisibleItemIndex = startAyah.coerceIn(0, surah.ayahCount))
    val current = (now.key as? MediaKey.Ayah)?.takeIf { it.surah == number }
    val playingHere = current != null && now.isPlaying
    var menu by remember { mutableStateOf(false) }
    var reciterDialog by remember { mutableStateOf(false) }
    var rangeDialog by remember { mutableStateOf(false) }

    val downloadName = Downloads.workName(s.reciter, number)
    val progress by remember(downloadName) { Downloads.progress(context, downloadName) }.collectAsStateWithLifecycle(null)
    var savedTick by remember { mutableIntStateOf(0) }
    val saved = remember(s.reciter, number, progress, savedTick) { AudioFiles.savedCount(context, s.reciter, number, surah.ayahCount) }

    // Follow the recitation.
    LaunchedEffect(current?.ayah, s.autoScroll) {
        val ayah = current?.ayah ?: return@LaunchedEffect
        if (s.autoScroll && ayah > 0) list.animateScrollToItem(ayah)
    }
    // Remember where they are reading.
    LaunchedEffect(number) {
        snapshotFlow { list.firstVisibleItemIndex }.distinctUntilChanged().debounce(1500).collect { index ->
            app.settings.setLastRead(number, index.coerceIn(1, surah.ayahCount))
        }
    }

    Column(Modifier.fillMaxSize()) {
        AppBar(
            title = "${surah.number}. ${surah.nameSimple}",
            subtitle = "${surah.nameEnglish} · ${surah.ayahCount} ayahs · ${QuranAudio.reciter(s.reciter).name}",
            onBack = { nav.popBackStack() },
            actions = {
                IconButton(onClick = {
                    if (playingHere) app.player.toggle()
                    else app.player.playSurah(number, (list.firstVisibleItemIndex).coerceIn(1, surah.ayahCount))
                }) { Icon(if (playingHere) Icons.Filled.Pause else Icons.Filled.PlayArrow, if (playingHere) "Pause" else "Play") }
                IconButton(onClick = { app.settings.toggleFavouriteSurah(number) }) {
                    val fav = number in s.favouriteSurahs
                    Icon(if (fav) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder, if (fav) "Remove favourite" else "Add favourite")
                }
                IconButton(onClick = { menu = true }) { Icon(Icons.Filled.MoreVert, "More") }
                DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                    DropdownMenuItem(text = { Text("Reciter: ${QuranAudio.reciter(s.reciter).name}") }, onClick = { menu = false; reciterDialog = true })
                    repeatLabels.forEach { (key, label) ->
                        DropdownMenuItem(
                            text = { Text(label) },
                            leadingIcon = { RadioButton(selected = s.repeat == key, onClick = null) },
                            onClick = { app.settings.setRepeat(key); menu = false; app.player.refreshRepeatLater() },
                        )
                    }
                    DropdownMenuItem(text = { Text("Repeat a range…") }, onClick = { menu = false; rangeDialog = true })
                    HorizontalDivider()
                    DropdownMenuItem(
                        text = { Text(if (s.wordByWord) "Hide word by word" else "Show word by word") },
                        onClick = { app.settings.setWordByWord(!s.wordByWord); menu = false },
                    )
                    DropdownMenuItem(
                        text = { Text(if (s.tajweed) "Hide tajweed colours" else "Show tajweed colours") },
                        onClick = { app.settings.setTajweed(!s.tajweed); menu = false },
                    )
                    DropdownMenuItem(
                        text = { Text(if (s.quranTranslation) "Hide translation" else "Show translation") },
                        onClick = { app.settings.setQuranTranslation(!s.quranTranslation); menu = false },
                    )
                }
            },
        )
        DownloadBar(
            saved = saved,
            total = surah.ayahCount,
            running = progress,
            onDownload = { Downloads.downloadSurah(context, s.reciter, number) },
            onCancel = { Downloads.cancel(context, downloadName) },
            onDelete = { AudioFiles.deleteSurah(context, s.reciter, number); savedTick++ },
        )
        LazyColumn(state = list, modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 24.dp)) {
            item {
                Column(Modifier.fillMaxWidth().padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(surah.nameArabic, style = arabicStyle(30.sp))
                    if (surah.bismillahPre) {
                        val bismillahHere = current?.ayah == 0
                        Text(
                            "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
                            style = arabicStyle(s.arabicSize.sp).copy(textAlign = TextAlign.Center),
                            color = if (bismillahHere) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.padding(top = 8.dp),
                        )
                    }
                }
            }
            items(surah.ayahs, key = { it.n }) { ayah ->
                AyahItem(
                    surah = number,
                    ayah = ayah,
                    highlighted = current?.ayah == ayah.n,
                    favourite = "$number:${ayah.n}" in s.favouriteAyahs,
                    arabicSize = s.arabicSize,
                    tajweed = s.tajweed,
                    translation = s.quranTranslation,
                    words = words?.wordsOf(ayah.n),
                    onPlay = { app.player.playSurah(number, ayah.n) },
                    onFavourite = { app.settings.toggleFavouriteAyah(number, ayah.n) },
                )
                HorizontalDivider()
            }
        }
    }

    if (rangeDialog) {
        RangeDialog(
            ayahCount = surah.ayahCount,
            start = list.firstVisibleItemIndex.coerceIn(1, surah.ayahCount),
            onDismiss = { rangeDialog = false },
            onStart = { spec -> rangeDialog = false; app.player.playRange(number, spec) },
        )
    }

    if (reciterDialog) {
        AlertDialog(
            onDismissRequest = { reciterDialog = false },
            title = { Text("Reciter") },
            text = {
                Column {
                    QuranAudio.reciters.forEach { r ->
                        Row(Modifier.fillMaxWidth().clickable { app.settings.setReciter(r.id); reciterDialog = false }.padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                            RadioButton(selected = s.reciter == r.id, onClick = null)
                            Text(r.name, modifier = Modifier.padding(start = 12.dp))
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { reciterDialog = false }) { Text("Close") } },
        )
    }
}

@Composable
private fun DownloadBar(
    saved: Int,
    total: Int,
    running: org.fortressofmuslim.app.downloads.DownloadProgress?,
    onDownload: () -> Unit,
    onCancel: () -> Unit,
    onDelete: () -> Unit,
) {
    Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            val label = when {
                running != null && running.total > 0 -> "Downloading ${running.done} of ${running.total}"
                running != null -> "Waiting to download"
                saved >= total -> "Saved for offline listening"
                saved > 0 -> "$saved of $total ayahs saved"
                else -> "Stream, or save this surah for offline"
            }
            Text(label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.weight(1f))
            when {
                running != null -> TextButton(onClick = onCancel) { Text("Cancel") }
                saved >= total -> {
                    Icon(Icons.Filled.DownloadDone, null, tint = MaterialTheme.colorScheme.primary)
                    IconButton(onClick = onDelete) { Icon(Icons.Filled.Delete, "Delete download") }
                }
                else -> IconButton(onClick = onDownload) { Icon(Icons.Filled.Download, "Download surah") }
            }
        }
        if (running != null && running.total > 0) LinearProgressIndicator(progress = { running.done.toFloat() / running.total }, modifier = Modifier.fillMaxWidth())
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AyahItem(
    surah: Int,
    ayah: Ayah,
    highlighted: Boolean,
    favourite: Boolean,
    arabicSize: Float,
    tajweed: Boolean,
    translation: Boolean,
    words: List<org.fortressofmuslim.core.Word>?,
    onPlay: () -> Unit,
    onFavourite: () -> Unit,
) {
    val dark = LocalDarkTheme.current
    val bg = if (highlighted) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f) else Color.Transparent
    val arabic: AnnotatedString = remember(ayah.n, tajweed, dark) {
        buildAnnotatedString {
            if (tajweed) {
                Tajweed.parse(ayah.tj).forEach { run ->
                    val c = run.rule?.let { Tajweed.colors[it] }
                    if (c != null) withStyle(SpanStyle(color = Color(0xFF000000 or (if (dark) c.second else c.first)))) { append(run.text) }
                    else append(run.text)
                }
            } else append(ayah.ar)
            append(" ۝")
            append(arabicNumber(ayah.n))
        }
    }
    Column(Modifier.fillMaxWidth().background(bg).padding(horizontal = 16.dp, vertical = 12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("$surah:${ayah.n}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
            if (ayah.sajdah != null) {
                Text(
                    "Sajdah",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.padding(start = 8.dp).background(MaterialTheme.colorScheme.primary, RoundedCornerShape(6.dp)).padding(horizontal = 6.dp, vertical = 2.dp),
                )
            }
            Spacer(Modifier.weight(1f))
            IconButton(onClick = onPlay) { Icon(Icons.Filled.PlayArrow, "Play from this ayah") }
            IconButton(onClick = onFavourite) { Icon(if (favourite) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder, if (favourite) "Remove favourite" else "Add favourite") }
        }
        Text(arabic, style = arabicStyle(arabicSize.sp), modifier = Modifier.fillMaxWidth())
        if (!words.isNullOrEmpty()) {
            Spacer(Modifier.height(8.dp))
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    words.forEach { w ->
                        Column(
                            Modifier
                                .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(8.dp))
                                .clickable { WordPlayer.play(surah, ayah.n, w.position) }
                                .padding(horizontal = 8.dp, vertical = 4.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Text(w.arabic, style = arabicStyle((arabicSize * 0.8f).sp))
                            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                                Text(w.gloss, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }
        }
        if (translation) {
            Spacer(Modifier.height(6.dp))
            Text(ayah.en, style = MaterialTheme.typography.bodyLarge)
        }
    }
}

@Composable
private fun RangeDialog(ayahCount: Int, start: Int, onDismiss: () -> Unit, onStart: (org.fortressofmuslim.core.RangeSpec) -> Unit) {
    var from by remember { mutableStateOf(start.toString()) }
    var to by remember { mutableStateOf(minOf(start + 4, ayahCount).toString()) }
    var perAyah by remember { mutableIntStateOf(3) }
    var rounds by remember { mutableIntStateOf(3) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Repeat a range") },
        text = {
            Column {
                Row {
                    androidx.compose.material3.OutlinedTextField(from, { from = it.filter(Char::isDigit).take(3) }, label = { Text("From ayah") }, singleLine = true, modifier = Modifier.weight(1f).padding(end = 8.dp))
                    androidx.compose.material3.OutlinedTextField(to, { to = it.filter(Char::isDigit).take(3) }, label = { Text("To ayah") }, singleLine = true, modifier = Modifier.weight(1f))
                }
                Text("Each ayah", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    org.fortressofmuslim.core.RangeSpec.perAyahChoices.forEach { n ->
                        org.fortressofmuslim.app.ui.components.FilterChip(selected = perAyah == n, onClick = { perAyah = n }, label = { Text("${n}×") })
                    }
                }
                Text("Whole range", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    org.fortressofmuslim.core.RangeSpec.roundChoices.forEach { n ->
                        org.fortressofmuslim.app.ui.components.FilterChip(selected = rounds == n, onClick = { rounds = n }, label = { Text(if (n == 0) "∞" else "${n}×") })
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = {
                val (a, b) = org.fortressofmuslim.core.RangeSpec.normalise(from.toIntOrNull() ?: 1, to.toIntOrNull() ?: 1, ayahCount)
                onStart(org.fortressofmuslim.core.RangeSpec(a, b, perAyah, rounds))
            }) { Text("Start") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
    )
}
