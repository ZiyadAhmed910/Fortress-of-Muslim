package org.fortressofmuslim.app.ui.online

import android.widget.Toast
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.Api
import org.fortressofmuslim.app.data.AskMeta
import org.fortressofmuslim.app.data.AskSource
import org.fortressofmuslim.app.data.AskTurn
import org.fortressofmuslim.app.ui.Routes
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.ArabicFamily
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.EmptyState
import org.fortressofmuslim.app.ui.web.ModeSwitch
import org.fortressofmuslim.app.ui.web.SvgIcon
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.TextButton
import org.fortressofmuslim.app.ui.web.Topbar
import org.fortressofmuslim.app.ui.web.WebIcon
import org.fortressofmuslim.app.ui.web.WebTextStyle
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp

private val stageLabels = mapOf("retrieving" to "Searching the published sources", "writing" to "Writing the answer")
private val SendIcon = WebIcon("m4 12 16-8-5 16-3-6-8-2Z" to false, "m12 14 8-10" to false)
private val ChevronDown = WebIcon("m6 9 6 6 6-6" to false)
private val Unverified = Color(0xFFB7791F)

/** One question and what came back, as assistant.js keeps it. */
private class Turn(val question: String, val scope: String) {
    var answer by mutableStateOf("")
    var sources by mutableStateOf<List<AskSource>>(emptyList())
    var meta by mutableStateOf(AskMeta())
    var stage by mutableStateOf<String?>("retrieving")
    var error by mutableStateOf<String?>(null)
}

/** The website's Ask Fortress: a conversation over the published sources, the composer pinned below. */
@Composable
fun AskScreen(nav: NavHostController) {
    val p = LocalPwa.current
    val scope = rememberCoroutineScope()
    val conversation = remember { mutableStateListOf<Turn>() }
    var input by rememberSaveable { mutableStateOf("") }
    var filter by rememberSaveable { mutableStateOf("") }
    var sending by remember { mutableStateOf(false) }
    val thread = rememberLazyListState()

    fun send() {
        val question = input.trim()
        if (question.length < 5 || sending) return
        val history = conversation.takeLast(4).map { AskTurn(it.question, it.answer) }
        val turn = Turn(question, filter)
        conversation.add(turn)
        input = ""
        sending = true
        val scopeArg = filter.ifBlank { null }
        scope.launch {
            try {
                Api.askStream(question, scopeArg, history) { name, data ->
                    when (name) {
                        "status" -> turn.stage = (data["stage"] as? JsonPrimitive)?.contentOrNull
                        "sources" -> { turn.sources = Api.decodeSources(data["sources"]); Api.decodeMeta(data["meta"])?.let { turn.meta = it } }
                        "delta" -> turn.answer += (data["text"] as? JsonPrimitive)?.contentOrNull.orEmpty()
                        "replace" -> turn.answer = (data["answer"] as? JsonPrimitive)?.contentOrNull.orEmpty()
                        "done" -> {
                            (data["answer"] as? JsonPrimitive)?.contentOrNull?.let { turn.answer = it }
                            Api.decodeMeta(data["meta"])?.let { turn.meta = it }
                            turn.stage = null
                        }
                        "error" -> { turn.stage = null; turn.error = (data["message"] as? JsonPrimitive)?.contentOrNull ?: "Ask could not answer that." }
                        "end" -> { turn.stage = null; if (turn.answer.isEmpty() && turn.error == null) throw IllegalStateException("The answer was cut short.") }
                    }
                }
            } catch (e: Exception) {
                // As the website does, fall back to the plain request when the stream can't be read.
                try {
                    val answer = Api.ask(question, scopeArg, history)
                    turn.answer = answer.answer; turn.sources = answer.sources; turn.meta = answer.meta; turn.stage = null
                } catch (fallback: Exception) {
                    turn.stage = null; turn.error = fallback.message ?: "Ask could not answer that."
                }
            } finally { sending = false }
        }
    }

    // Keep the newest turn in view, as pinToLatest does.
    LaunchedEffect(conversation.size, conversation.lastOrNull()?.answer?.length, conversation.lastOrNull()?.stage) {
        if (conversation.isNotEmpty()) { thread.scrollToItem(conversation.size - 1); thread.scrollBy(100_000f) }
    }

    Column(
        Modifier.fillMaxSize().imePadding().padding(horizontal = 0.75.rd),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Spacer(Modifier.height(0.75.rd))
        Topbar(Bar("Ask Fortress", "Answers with the sources to check them - online"))
        ModeSwitch("ask")
        Column(Modifier.weight(1f).widthIn(max = 40.rd).fillMaxWidth()) {
            LazyColumn(Modifier.weight(1f).fillMaxWidth(), state = thread) {
                itemsIndexed(conversation) { index, turn -> TurnView(turn, index > 0, nav) }
            }
            Composer(
                input, { input = it }, filter, { filter = it },
                placeholder = if (conversation.isEmpty()) "Ask about a dua, a hadith, or a verse" else "Ask a follow-up, or something new",
                showNew = conversation.any { it.stage == null },
                sending = sending,
                onNew = { conversation.clear(); input = "" },
                onSend = ::send,
            )
        }
    }
}

/** .assistant-bar: the textarea, then the sources select, New, and the Ask button. */
@Composable
private fun Composer(
    value: String, onChange: (String) -> Unit, filter: String, onFilter: (String) -> Unit,
    placeholder: String, showNew: Boolean, sending: Boolean, onNew: () -> Unit, onSend: () -> Unit,
) {
    val p = LocalPwa.current
    var open by remember { mutableStateOf(false) }
    val options = listOf("" to "All sources", "dua" to "Duas", "hadith" to "Hadith", "quran" to "Quran verses")
    Column(
        Modifier.padding(top = 0.7.rd).fillMaxWidth()
            .drawBehind {
                // box-shadow: 0 -10px 24px -18px rgb(0 0 0 / 45%), a faint shade along the top edge
                // (the -18px spread leaves only a few soft pixels showing above the box).
                val h = 7.dp.toPx()
                drawRect(
                    androidx.compose.ui.graphics.Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.09f)), startY = -h, endY = 0f),
                    topLeft = Offset(14.dp.toPx(), -h), size = androidx.compose.ui.geometry.Size(size.width - 28.dp.toPx(), h),
                )
            }
            .box(1.rd, p.paperStrong)
            .navigationBarsPadding()
            .padding(horizontal = 0.6.rd, vertical = 0.55.rd),
        verticalArrangement = Arrangement.spacedBy(0.35.rd),
    ) {
        BasicTextField(
            value = value,
            onValueChange = { onChange(it.take(500)) },
            textStyle = WebTextStyle.copy(color = p.ink, fontSize = 1.rsp, lineHeight = 1.5.em),
            cursorBrush = SolidColor(p.ink),
            maxLines = 6,
            modifier = Modifier.fillMaxWidth().heightIn(min = 2.6.rd, max = 9.rd),
            decorationBox = { inner ->
                Box(Modifier.padding(horizontal = 0.35.rd, vertical = 0.45.rd), contentAlignment = Alignment.CenterStart) {
                    if (value.isEmpty()) T(placeholder, 1.rsp, Color(0xFF757575), lineHeight = 1.5)
                    inner()
                }
            },
        )
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.5.rd)) {
            Box {
                Row(
                    Modifier.box(0.6.rd, p.paper).press { open = true }.padding(horizontal = 0.6.rd, vertical = 0.4.rd),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(0.6.rd),
                ) {
                    T(options.first { it.first == filter }.second, 0.82.rsp, p.ink, weight = 700)
                    SvgIcon(ChevronDown, 0.9.rd, p.ink, stroke = 2.5f)
                }
                DropdownMenu(open, onDismissRequest = { open = false }, containerColor = p.paperStrong) {
                    options.forEach { (v, label) ->
                        DropdownMenuItem(text = { T(label, 0.95.rsp, p.ink) }, onClick = { onFilter(v); open = false })
                    }
                }
            }
            if (showNew) TextButton("New", onNew)
            Row(
                Modifier.alpha(if (sending) 0.55f else 1f).widthIn(min = 5.5.rd).heightIn(min = 2.5.rd)
                    .clip(RoundedCornerShape(0.7.rd)).background(p.accentStrong).press(!sending, onSend).padding(horizontal = 0.9.rd),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(0.45.rd, Alignment.CenterHorizontally),
            ) {
                SvgIcon(SendIcon, 1.15.rd, p.onAccentStrong)
                T("Ask", 1.rsp, p.onAccentStrong, weight = 850)
            }
        }
    }
}

/** .assistant-turn */
@Composable
private fun TurnView(turn: Turn, ruled: Boolean, nav: NavHostController) {
    val p = LocalPwa.current
    val s by FortressApp.instance.settings.state.collectAsStateWithLifecycle()
    val fs = s.fontScale
    Column(
        Modifier.fillMaxWidth()
            .drawBehind { if (ruled) drawLine(p.line, Offset(0f, 0.5f), Offset(size.width, 0.5f), 1.dp.toPx()) }
            .padding(vertical = 0.9.rd),
        verticalArrangement = Arrangement.spacedBy(0.6.rd),
    ) {
        T(
            turn.question + if (turn.scope == "quran") " Quran" else "", (0.92 * fs).rsp, p.ink, weight = 600,
            modifier = Modifier.fillMaxWidth()
                .clip(RoundedCornerShape(0.8.rd, 0.8.rd, 0.8.rd, 0.2.rd)).background(p.paper)
                .border(1.dp, p.line, RoundedCornerShape(0.8.rd, 0.8.rd, 0.8.rd, 0.2.rd))
                .padding(horizontal = 0.8.rd, vertical = 0.55.rd),
        )
        turn.error?.let { EmptyState(it) }
        val stage = turn.stage
        if (stage != null && turn.answer.isEmpty()) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(0.2.rd, Alignment.CenterHorizontally), verticalAlignment = Alignment.CenterVertically) {
                Thinking(Modifier.padding(horizontal = 0.4.rd, vertical = 1.4.rd))
                T(stageLabels[stage] ?: "Thinking", (0.85 * fs).rsp, p.muted)
            }
        }
        if (turn.answer.isNotEmpty()) {
            val streaming = stage == "writing"
            Column(
                Modifier.padding(top = 1.rd).fillMaxWidth()
                    .drawBehind {
                        drawLine(p.line, Offset(0f, 0.5f), Offset(size.width, 0.5f), 1.dp.toPx())
                        drawLine(p.line, Offset(0f, size.height - 0.5f), Offset(size.width, size.height - 0.5f), 1.dp.toPx())
                    }
                    .padding(vertical = 0.85.rd),
            ) {
                T(turn.answer + if (streaming) " ▍" else "", 1.rsp, p.ink, lineHeight = 1.65)
            }
        }
        if (stage == null && turn.sources.isNotEmpty()) {
            Column(Modifier.padding(top = 0.75.rd), verticalArrangement = Arrangement.spacedBy(0.45.rd)) {
                turn.sources.forEach { SourceView(it, nav, fs) }
            }
        }
        if (stage == null && turn.meta.includesUnverifiedSource) {
            T("At least one source below has not been checked against its original text yet -- each is marked.", 0.78.rsp, p.muted, lineHeight = 1.45)
        }
        if (stage == null) turn.meta.remainingToday?.let {
            T("$it questions remaining today on this connection.", 0.78.rsp, p.muted, lineHeight = 1.45)
        }
    }
}

/** .assistant-thinking: three dots that rise and fade in turn. */
@Composable
internal fun Thinking(modifier: Modifier) {
    val p = LocalPwa.current
    val t = rememberInfiniteTransition(label = "thinking")
    Row(modifier, horizontalArrangement = Arrangement.spacedBy(0.32.rd)) {
        repeat(3) { i ->
            val f by t.animateFloat(0f, 1f, infiniteRepeatable(tween(900, delayMillis = i * 180), RepeatMode.Reverse), label = "dot$i")
            Box(Modifier.offset(y = (-4 * f).dp).size(0.5.rd).alpha(1f - 0.75f * f).clip(CircleShape).background(p.accentStrong))
        }
    }
}

/** .assistant-source: a citation that opens in place, with a way to the record itself. */
@Composable
private fun SourceView(source: AskSource, nav: NavHostController, fs: Float) {
    val p = LocalPwa.current
    val context = LocalContext.current
    var open by remember { mutableStateOf(false) }
    val verified = source.verificationStatus == "verified"
    val edge = if (verified) p.accentStrong else Unverified
    val reference = source.reference.let { r ->
        if (source.collection.isNotEmpty() && r.startsWith(source.collection)) r.removePrefix(source.collection).trim().ifEmpty { r } else r
    }
    val shape = RoundedCornerShape(0.6.rd)
    Column(
        Modifier.fillMaxWidth().clip(shape).background(p.paper).border(1.dp, p.line, shape)
            .drawBehind { drawRect(edge, size = androidx.compose.ui.geometry.Size(3.dp.toPx(), size.height)) },
    ) {
        Row(
            Modifier.fillMaxWidth().press { open = !open }.padding(start = 0.65.rd + 2.dp, end = 0.65.rd, top = 0.5.rd, bottom = 0.5.rd),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(0.5.rd),
        ) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(0.1.rd)) {
                T("[${source.index}] ${source.collection}", (0.72 * fs).rsp, p.muted)
                T(reference, (0.85 * fs).rsp, p.ink, weight = 700)
            }
            T(if (verified) "Checked against source" else "Source not checked yet", 0.75.rsp, if (verified) p.muted else Unverified, weight = if (verified) 400 else 700, maxLines = 1)
            T(if (open) "⌃" else "⌄", 1.rsp, p.muted, lineHeight = 1.0)
        }
        if (open) {
            Column(
                Modifier.fillMaxWidth()
                    .drawBehind { drawLine(p.line, Offset(0f, 0.5f), Offset(size.width, 0.5f), 1.dp.toPx()) }
                    .padding(start = 0.65.rd + 2.dp, end = 0.65.rd, top = 0.55.rd, bottom = 0.6.rd),
                verticalArrangement = Arrangement.spacedBy(0.5.rd),
            ) {
                source.arabic?.takeIf { it.isNotBlank() }?.let {
                    T(it, (1.1 * fs).rsp, p.ink, Modifier.fillMaxWidth(), lineHeight = 1.95, align = TextAlign.Right, family = ArabicFamily, style = TextStyle(textDirection = TextDirection.Rtl))
                }
                source.translation?.takeIf { it.isNotBlank() }?.let { T(it, (0.85 * fs).rsp, p.ink) }
                if (source.arabic.isNullOrBlank() && source.translation.isNullOrBlank()) T("Open the source to read it.", (0.85 * fs).rsp, p.ink)
                val label = when (source.contentType) { "quran" -> "in the Quran"; "hadith" -> "the hadith"; else -> "the dua" }
                Box {
                    TextButton("Open $label", {
                        val app = FortressApp.instance
                        val target = when {
                            source.contentType == "quran" && source.surah != null -> Routes.surah(source.surah, source.ayah ?: 1)
                            source.contentType == "hadith" -> "hadith/${android.net.Uri.encode(source.id)}"
                            else -> app.content.duas.firstOrNull { it.uid == source.id || "dua-${it.id}" == source.id || it.id.toString() == source.id }?.let { Routes.dua(it.id) }
                        }
                        if (target != null) nav.navigate(target)
                        else Toast.makeText(context, "That source could not be opened in the app.", Toast.LENGTH_SHORT).show()
                    }, size = 1.rsp)
                }
            }
        }
    }
}
