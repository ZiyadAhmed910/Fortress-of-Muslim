package org.fortressofmuslim.app.ui.quran

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.playback.MediaKey
import org.fortressofmuslim.app.playback.PlaybackFlags
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.app.ui.web.themeShadow
import org.fortressofmuslim.core.QuranAudio
import org.fortressofmuslim.core.RangeSpec

/**
 * --reader-controls-height on the website: the surah page measures its control strip and the player
 * sits that far up, plus .5rem. 3.6rem until a strip has been measured.
 */
object PlayerLayout {
    var controlsHeight by mutableStateOf(3.6.rd)
}

/** The website's .quran-player: shown wherever the app is while a recitation is loaded. */
@Composable
fun BoxScope.QuranPlayer() {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val now by app.player.state.collectAsStateWithLifecycle()
    val s by app.settings.state.collectAsStateWithLifecycle()
    val key = now.key as? MediaKey.Ayah ?: return
    var repeatOpen by remember { mutableStateOf(false) }
    var reciterOpen by remember { mutableStateOf(false) }
    val total = remember(key.surah) { app.content.surahInfo(key.surah)?.ayahCount ?: 0 }
    val range = PlaybackFlags.range?.takeIf { it.first == key.surah }?.second
    val label = if (range != null) {
        val perRound = (range.to - range.from + 1) * range.perAyah.coerceAtLeast(1)
        val round = if (perRound > 0) now.index / perRound + 1 else 1
        "${key.surah}:${key.ayah} · ${range.from}–${range.to}" +
            if (range.rounds == 1) "" else " · round $round" + if (range.rounds > 0) "/${range.rounds}" else ""
    } else if (key.ayah == 0) "${key.surah} · Bismillah"
    else "Ayah ${key.surah}:${key.ayah}" + if (total > 0) " of $total" else ""
    val repeatActive = range != null || s.repeat != "off"

    Column(
        Modifier.align(Alignment.BottomCenter).navigationBarsPadding()
            .padding(bottom = 0.7.rd + PlayerLayout.controlsHeight + 0.5.rd, start = 0.5.rd, end = 0.5.rd)
            .widthIn(max = 28.rd).fillMaxWidth()
            .themeShadow(1.rd)
            .box(1.rd, mix(p.paperStrong, 0.96f))
            .padding(horizontal = 0.7.rd, vertical = 0.55.rd),
        verticalArrangement = Arrangement.spacedBy(0.4.rd),
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.35.rd)) {
            PlayerButton("◀◀", onClick = { app.player.previous() })
            PlayerButton(if (now.isPlaying) "❚❚" else "▶", background = p.accentStrong, color = Color.White, size = 0.9, onClick = { app.player.toggle() })
            PlayerButton("▶▶", onClick = { app.player.next() })
            T(label, 0.78.rsp, p.muted, Modifier.weight(1f), maxLines = 1, style = TextStyle(fontFeatureSettings = "tnum"))
            PlayerButton(
                if (range == null && s.repeat == "ayah") "↻1" else "↻",
                color = if (repeatActive) p.accentStrong else p.ink,
                bold = repeatActive,
                onClick = { repeatOpen = true },
            )
            PlayerButton("✕", onClick = { app.player.stop() })
        }
        // .quran-player-reciter select
        Box(Modifier.fillMaxWidth()) {
            Row(
                Modifier.fillMaxWidth().box(0.45.rd, p.paper).press { reciterOpen = true }.padding(horizontal = 0.4.rd, vertical = 0.25.rd),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                T(QuranAudio.reciters.firstOrNull { it.id == s.reciter }?.name ?: s.reciter, 0.74.rsp, p.ink, Modifier.weight(1f), maxLines = 1)
                T("▾", 0.74.rsp, p.muted)
            }
            DropdownMenu(reciterOpen, onDismissRequest = { reciterOpen = false }, containerColor = p.paperStrong) {
                QuranAudio.reciters.forEach { r ->
                    DropdownMenuItem(
                        text = { T(r.name, 0.9.rsp, if (r.id == s.reciter) p.accentStrong else p.ink, weight = if (r.id == s.reciter) 700 else 400) },
                        onClick = {
                            reciterOpen = false
                            if (r.id != s.reciter) {
                                app.settings.setReciter(r.id)
                                // The website carries on from the same ayah in the new voice.
                                if (range == null) app.player.playSurahLater(key.surah, key.ayah.coerceAtLeast(1))
                            }
                        },
                    )
                }
            }
        }
    }
    if (repeatOpen) RepeatDialog(key.surah, key.ayah, total, range, s.repeat) { repeatOpen = false }
}

/** .quran-player-button */
@Composable
private fun PlayerButton(
    text: String, background: Color = Color.Transparent, color: Color = LocalPwa.current.ink,
    size: Double = 0.82, bold: Boolean = false, onClick: () -> Unit,
) {
    Box(
        Modifier.widthIn(min = 2.1.rd).clip(RoundedCornerShape(0.5.rd)).background(background).press(onClick = onClick)
            .padding(horizontal = 0.4.rd, vertical = 0.35.rd),
        contentAlignment = Alignment.Center,
    ) { T(text, size.rsp, color, weight = if (bold) 700 else 400, maxLines = 1) }
}

/** The website's Repeat dialog (#quranRepeatDialog). */
@Composable
private fun RepeatDialog(surah: Int, ayah: Int, total: Int, range: RangeSpec?, repeat: String, onClose: () -> Unit) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val name = remember(surah) { app.content.surahInfo(surah)?.nameSimple ?: "Surah $surah" }
    var mode by remember { mutableStateOf(if (range != null) "range" else repeat) }
    var from by remember { mutableStateOf((range?.from ?: ayah.coerceAtLeast(1)).toString()) }
    var to by remember { mutableStateOf((range?.to ?: total).toString()) }
    var perAyah by remember { mutableStateOf(range?.perAyah ?: 1) }
    var rounds by remember { mutableStateOf(range?.rounds ?: 1) }
    var pause by remember { mutableStateOf(range?.pause ?: 0) }

    fun apply() {
        if (mode == "range") {
            val (a, b) = RangeSpec.normalise(from.toIntOrNull() ?: 1, to.toIntOrNull() ?: total, total)
            app.player.playRange(surah, RangeSpec(a, b, perAyah, rounds, pause))
        } else {
            app.settings.setRepeat(mode)
            if (range != null) app.player.playSurah(surah, ayah.coerceAtLeast(1)) else app.player.refreshRepeatLater()
        }
        onClose()
    }

    Dialog(onDismissRequest = onClose, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Column(
            Modifier.widthIn(max = 27.rd).fillMaxWidth(0.92f).themeShadow(1.rd).box(1.rd, p.paperStrong).padding(1.rd),
        ) {
            // .dialog-head
            Row(Modifier.fillMaxWidth().padding(bottom = 0.75.rd), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.5.rd)) {
                T("Repeat", 1.2.rsp, p.ink, Modifier.weight(1f), weight = 700)
                Box(
                    Modifier.size(2.5.rd).themeShadow(0.dp, pill = true).box(0.dp, mix(p.paperStrong, 0.86f), pill = true).press(onClick = onClose),
                    contentAlignment = Alignment.Center,
                ) { T("×", 1.45.rsp, p.accentStrong, lineHeight = 1.0) }
            }
            // .repeat-modes
            Column(Modifier.padding(bottom = 0.9.rd), verticalArrangement = Arrangement.spacedBy(0.35.rd)) {
                listOf("off" to "Off", "ayah" to "This ayah", "surah" to "This surah", "range" to "A range of ayahs").forEach { (value, text) ->
                    val checked = mode == value
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(0.6.rd)).background(p.paper)
                            .border(if (checked) 2.dp else 1.dp, if (checked) p.accentStrong else p.line, RoundedCornerShape(0.6.rd))
                            .press { mode = value }.padding(horizontal = 0.75.rd, vertical = 0.6.rd),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(0.6.rd),
                    ) {
                        Radio(checked)
                        T(text, 0.9.rsp, p.ink)
                    }
                }
            }
            if (mode == "range") {
                Column(Modifier.padding(bottom = 0.9.rd), verticalArrangement = Arrangement.spacedBy(0.7.rd)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(0.6.rd)) {
                        NumberField("From ayah", from, Modifier.weight(1f)) { from = it }
                        NumberField("To ayah", to, Modifier.weight(1f)) { to = it }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(0.6.rd)) {
                        SelectField("Each ayah", listOf(1 to "Once", 3 to "3 times", 5 to "5 times", 7 to "7 times", 10 to "10 times"), perAyah, Modifier.weight(1f)) { perAyah = it }
                        SelectField("Whole range", listOf(1 to "Once", 3 to "3 times", 5 to "5 times", 10 to "10 times", 0 to "Until I stop"), rounds, Modifier.weight(1f)) { rounds = it }
                    }
                    SelectField("Pause after each ayah", listOf(0 to "None", 2 to "2 seconds", 5 to "5 seconds"), pause, Modifier.fillMaxWidth()) { pause = it }
                    T("$name has $total ayahs.", 0.78.rsp, p.muted)
                }
            }
            // .tasbih-preset-form-actions
            Row(Modifier.fillMaxWidth().padding(top = 0.4.rd), horizontalArrangement = Arrangement.spacedBy(0.6.rd, Alignment.End)) {
                SmallAction("Cancel", secondary = true, onClick = onClose)
                SmallAction("Done", secondary = false, onClick = ::apply)
            }
        }
    }
}

@Composable
private fun Radio(checked: Boolean) {
    val p = LocalPwa.current
    Box(
        Modifier.size(13.dp).border(if (checked) 4.dp else 1.dp, if (checked) p.accentStrong else p.muted, CircleShape),
    )
}

/** .small-action-button (and .secondary) */
@Composable
fun SmallAction(text: String, secondary: Boolean, modifier: Modifier = Modifier, enabled: Boolean = true, onClick: () -> Unit) {
    val p = LocalPwa.current
    T(
        text, 0.88.rsp, if (secondary) p.accentStrong else Color.White, weight = 700,
        align = androidx.compose.ui.text.style.TextAlign.Center,
        modifier = modifier.box(0.dp, if (secondary) Color.Transparent else p.accentStrong, pill = true)
            .then(if (enabled) Modifier.press(onClick = onClick) else Modifier).padding(horizontal = 0.9.rd, vertical = 0.5.rd),
    )
}

/** .repeat-field with a number input */
@Composable
fun NumberField(label: String, value: String, modifier: Modifier, onChange: (String) -> Unit) {
    val p = LocalPwa.current
    Column(modifier, verticalArrangement = Arrangement.spacedBy(0.3.rd)) {
        T(label, 0.8.rsp, p.muted, weight = 700)
        BasicTextField(
            value, { v -> onChange(v.filter(Char::isDigit).take(3)) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
            textStyle = TextStyle(color = p.ink, fontSize = 1.rsp),
            cursorBrush = androidx.compose.ui.graphics.SolidColor(p.accentStrong),
            decorationBox = { inner ->
                Box(Modifier.fillMaxWidth().heightIn(min = 2.5.rd).box(0.5.rd, p.paper).padding(horizontal = 0.6.rd), contentAlignment = Alignment.CenterStart) { inner() }
            },
        )
    }
}

/** .repeat-field with a select */
@Composable
fun SelectField(label: String, options: List<Pair<Int, String>>, value: Int, modifier: Modifier, onChange: (Int) -> Unit) {
    val p = LocalPwa.current
    var open by remember { mutableStateOf(false) }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(0.3.rd)) {
        T(label, 0.8.rsp, p.muted, weight = 700)
        Box {
            Row(
                Modifier.fillMaxWidth().heightIn(min = 2.5.rd).box(0.5.rd, p.paper).press { open = true }.padding(horizontal = 0.6.rd),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                T(options.firstOrNull { it.first == value }?.second ?: "", 1.rsp, p.ink, Modifier.weight(1f), maxLines = 1)
                T("▾", 0.8.rsp, p.muted)
            }
            DropdownMenu(open, onDismissRequest = { open = false }, containerColor = p.paperStrong) {
                options.forEach { (v, text) ->
                    DropdownMenuItem(text = { T(text, 0.9.rsp, p.ink) }, onClick = { onChange(v); open = false })
                }
            }
        }
    }
}

