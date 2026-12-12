package org.fortressofmuslim.app.ui.online

import org.fortressofmuslim.app.ui.components.ModeSwitch
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import org.fortressofmuslim.app.ui.components.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavHostController
import kotlinx.coroutines.launch
import org.fortressofmuslim.app.data.Api
import org.fortressofmuslim.app.data.AskAnswer
import org.fortressofmuslim.app.data.AskSource
import org.fortressofmuslim.app.data.AskTurn
import org.fortressofmuslim.app.ui.Routes
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.arabicStyle

private class Turn(val question: String, val scope: String?) {
    var answer by mutableStateOf<AskAnswer?>(null)
    var error by mutableStateOf<String?>(null)
}

/** Ask a question and get an answer grounded in the published duas, verses and hadith, with its sources. */
@Composable
fun AskScreen(nav: NavHostController) {
    val scope = rememberCoroutineScope()
    val turns = remember { mutableStateListOf<Turn>() }
    var question by remember { mutableStateOf("") }
    var filter by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val list = rememberLazyListState()
    LaunchedEffect(turns.size, busy) { if (turns.isNotEmpty()) list.animateScrollToItem(turns.lastIndex) }

    fun send() {
        val q = question.trim()
        if (q.isEmpty() || busy) return
        val history = turns.mapNotNull { t -> t.answer?.let { AskTurn(t.question, it.answer) } }
        val turn = Turn(q, filter)
        turns.add(turn)
        question = ""
        busy = true
        scope.launch {
            try { turn.answer = Api.ask(q, filter, history) } catch (e: Exception) { turn.error = e.message }
            busy = false
        }
    }

    Column(Modifier.fillMaxSize().imePadding()) {
        AppBar("Ask", subtitle = "Answers cite the published sources")
        ModeSwitch("ask")
        LazyColumn(Modifier.weight(1f).fillMaxWidth(), state = list, contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            if (turns.isEmpty()) item {
                Text(
                    "Ask about a dua, a verse or a hadith. Answers are built only from the sources the site publishes, and each one lists them.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            items(turns) { t ->
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(t.question + if (t.scope == "quran") "  · Quran" else "", style = MaterialTheme.typography.titleMedium)
                    val a = t.answer
                    when {
                        t.error != null -> Text(t.error!!, color = MaterialTheme.colorScheme.error)
                        a == null -> Row(verticalAlignment = Alignment.CenterVertically) { CircularProgressIndicator(Modifier.padding(end = 12.dp)); Text("Searching the published sources") }
                        else -> {
                            Text(a.answer, style = MaterialTheme.typography.bodyLarge)
                            if (a.meta.includesUnverifiedSource) Text("Some sources haven't been checked against the original yet.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            a.sources.forEach { SourceCard(it, nav) }
                            a.meta.remainingToday?.let { Text("$it questions remaining today on this connection.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                        }
                    }
                }
            }
        }
        Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = filter == null, onClick = { filter = null }, label = { Text("All sources") })
            FilterChip(selected = filter == "quran", onClick = { filter = "quran" }, label = { Text("Quran") })
        }
        Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(value = question, onValueChange = { question = it }, placeholder = { Text("Ask a question") }, modifier = Modifier.weight(1f), maxLines = 4)
            IconButton(onClick = { send() }, enabled = !busy && question.isNotBlank()) { Icon(Icons.AutoMirrored.Filled.Send, "Ask") }
        }
    }
}

@Composable
private fun SourceCard(source: AskSource, nav: NavHostController) {
    var open by remember { mutableStateOf(false) }
    Card(Modifier.fillMaxWidth().clickable { open = !open }) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("[${source.index}] ${source.reference.ifBlank { source.collection }}", style = MaterialTheme.typography.labelLarge)
            Text(if (source.verificationStatus == "verified") "Checked against source" else "Source not checked yet", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (open) {
                source.arabic?.let { Text(it, style = arabicStyle(22.sp), modifier = Modifier.fillMaxWidth()) }
                source.translation?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                val target = when {
                    source.contentType == "quran" && source.surah != null -> Routes.surah(source.surah, source.ayah ?: 1)
                    source.contentType == "hadith" -> "hadith/${android.net.Uri.encode(source.id)}"
                    else -> null
                }
                if (target != null) Text(
                    if (source.contentType == "quran") "Open in the Quran" else "Open the hadith",
                    color = MaterialTheme.colorScheme.primary,
                    style = MaterialTheme.typography.labelLarge,
                    modifier = Modifier.clickable { nav.navigate(target) }.padding(vertical = 4.dp),
                )
            }
        }
    }
}
