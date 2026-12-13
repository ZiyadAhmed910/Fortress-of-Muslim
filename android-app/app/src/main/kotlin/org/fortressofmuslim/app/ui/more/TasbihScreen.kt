package org.fortressofmuslim.app.ui.more

import android.view.HapticFeedbackConstants
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.ui.quran.SmallAction
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.ArabicFamily
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.Glyph
import org.fortressofmuslim.app.ui.web.ModeSwitch
import org.fortressofmuslim.app.ui.web.RoundButton
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.TextButton
import org.fortressofmuslim.app.ui.web.WebLazyPage
import org.fortressofmuslim.app.ui.web.WebTextStyle
import org.fortressofmuslim.app.ui.web.WorshipPageBottom
import org.fortressofmuslim.app.ui.web.WorshipSubnav
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.app.ui.web.themeShadow
import kotlin.math.abs
import kotlin.math.min

/** One phrase, in the same shape as the website's js/tasbih.js presets. */
@Serializable
data class TasbihPreset(val id: String, val label: String, val labelArabic: String = "", val count: Int = 0, val target: Int = 33)

@Serializable
private data class TasbihData(val presets: List<TasbihPreset> = DEFAULT_PRESETS, val activePresetId: String = "subhanallah")

private val DEFAULT_PRESETS = listOf(
    TasbihPreset("subhanallah", "SubhanAllah", "سُبْحَانَ اللَّه", 0, 33),
    TasbihPreset("alhamdulillah", "Alhamdulillah", "الْحَمْدُ لِلَّه", 0, 33),
    TasbihPreset("allahuakbar", "Allahu Akbar", "اللَّهُ أَكْبَر", 0, 34),
)
private val DEFAULT_IDS = DEFAULT_PRESETS.map { it.id }.toSet()
private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

private fun load(raw: String): TasbihData =
    runCatching { json.decodeFromString(TasbihData.serializer(), raw) }.getOrNull()?.takeIf { it.presets.isNotEmpty() } ?: TasbihData()

/** The website's Tasbih Counter tab, element for element. */
@Composable
fun TasbihScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val view = LocalView.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    var data by remember { mutableStateOf(load(app.settings.current.tasbihJson)) }
    var lifetime by remember { mutableLongStateOf(app.settings.current.tasbihLifetime) }
    var adding by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    val active = data.presets.firstOrNull { it.id == data.activePresetId } ?: data.presets.first()

    fun persist(next: TasbihData, total: Long = lifetime) {
        data = next; lifetime = total
        app.settings.setTasbih(json.encodeToString(TasbihData.serializer(), next), total)
    }
    fun update(preset: TasbihPreset, total: Long = lifetime) =
        persist(data.copy(presets = data.presets.map { if (it.id == preset.id) preset else it }), total)
    fun switchPreset(direction: Int) {
        val ids = data.presets.map { it.id }
        val next = ids[(ids.indexOf(active.id) + direction + ids.size) % ids.size]
        persist(data.copy(activePresetId = next))
    }
    fun increment() {
        val reached = active.count + 1 == active.target
        update(active.copy(count = active.count + 1), lifetime + 1)
        view.performHapticFeedback(if (reached) HapticFeedbackConstants.LONG_PRESS else HapticFeedbackConstants.KEYBOARD_TAP)
    }

    WebLazyPage(
        Bar("Tasbih Counter", "Offline dhikr counter"),
        bottom = WorshipPageBottom,
        overlay = { WorshipSubnav("tasbih", nav) },
    ) {
        item(key = "mode") { ModeSwitch("worship") }
        item(key = "home") {
            Column(
                Modifier.widthIn(max = 46.rd).fillMaxWidth().padding(top = 0.2.rd, bottom = 1.5.rd),
                verticalArrangement = Arrangement.spacedBy(1.rd),
            ) {
                PresetTabs(data.presets, active.id) { persist(data.copy(activePresetId = it)) }
                Actions(
                    canDelete = active.id !in DEFAULT_IDS,
                    onReset = { update(active.copy(count = 0)); view.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP) },
                    onAdd = { adding = true },
                    onDelete = { deleting = true },
                )
                TapArea(active, if (s.largeArabic) 1.16f else 1f, ::increment, ::switchPreset)
                T("%,d total taps across all phrases".format(lifetime), 0.8.rsp, p.muted, Modifier.fillMaxWidth(), align = TextAlign.Center)
            }
        }
    }

    if (adding) AddPhraseDialog(onClose = { adding = false }) { label, arabic, target ->
        val id = "custom-${System.currentTimeMillis().toString(36)}"
        persist(TasbihData(data.presets + TasbihPreset(id, label, arabic, 0, target), id))
        adding = false
    }
    if (deleting) ConfirmDialog("Delete \"${active.label}\"? This can't be undone.", onClose = { deleting = false }) {
        val rest = data.presets.filter { it.id != active.id }.ifEmpty { DEFAULT_PRESETS }
        persist(TasbihData(rest, rest.first().id))
        deleting = false
    }
}

/** .tasbih-preset-tabs: a scrolling strip of pills that fades out on the right while there is more. */
@Composable
private fun PresetTabs(presets: List<TasbihPreset>, activeId: String, onPick: (String) -> Unit) {
    val p = LocalPwa.current
    val scroll = rememberScrollState()
    val atEnd = scroll.maxValue == 0 || scroll.value >= scroll.maxValue - 2
    val fade = if (atEnd) Modifier else Modifier
        .graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
        .drawWithContent {
            drawContent()
            // mask-image: linear-gradient(to right, #000 calc(100% - 2rem), transparent 100%)
            val edge = 2.rd.toPx()
            drawRect(
                Brush.horizontalGradient(listOf(Color.Black, Color.Transparent), startX = size.width - edge, endX = size.width),
                blendMode = BlendMode.DstIn,
            )
        }
    Row(
        Modifier.fillMaxWidth().then(fade).horizontalScroll(scroll).padding(vertical = 0.1.rd),
        horizontalArrangement = Arrangement.spacedBy(0.5.rd),
    ) {
        presets.forEach { preset ->
            val on = preset.id == activeId
            T(
                preset.label, 1.rsp, if (on) Color.White else p.muted, weight = 750, maxLines = 1,
                modifier = Modifier
                    .box(0.dp, if (on) p.accentStrong else p.paperStrong, pill = true, border = if (on) p.accentStrong else p.line)
                    .press { onPick(preset.id) }
                    .padding(horizontal = 0.9.rd, vertical = 0.5.rd),
            )
        }
    }
}

/** .tasbih-actions */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Actions(canDelete: Boolean, onReset: () -> Unit, onAdd: () -> Unit, onDelete: () -> Unit) {
    // .tasbih-actions is styled twice in online.css; the later rule adds margin-bottom .9rem.
    FlowRow(
        Modifier.fillMaxWidth().padding(bottom = 0.9.rd),
        horizontalArrangement = Arrangement.spacedBy(0.5.rd, Alignment.CenterHorizontally),
        verticalArrangement = Arrangement.spacedBy(0.5.rd),
    ) {
        TextButton("Reset this count", onReset, 1.rsp)
        TextButton("Add phrase", onAdd, 1.rsp)
        if (canDelete) TextButton("Delete phrase", onDelete, 1.rsp)
    }
}

/** .tasbih-tap-area: the whole card counts a tap, a sideways swipe changes phrase. */
@Composable
private fun TapArea(preset: TasbihPreset, arabicScale: Float, onTap: () -> Unit, onSwipe: (Int) -> Unit) {
    val p = LocalPwa.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val reached = preset.count >= preset.target
    val background by animateColorAsState(
        when {
            reached -> mix(p.accentStrong, 0.09f, p.paperStrong)
            pressed -> mix(p.accentStrong, 0.06f, p.paperStrong)
            else -> p.paperStrong
        },
        tween(200), label = "tap",
    )
    val border by animateColorAsState(if (reached) p.accentStrong else p.line, tween(200), label = "edge")
    val minHeight = min(LocalConfiguration.current.screenHeightDp * 0.56f, 26 * 16f).dp
    var dragged by remember { mutableFloatStateOf(0f) }
    StretchGrid(
        Modifier.fillMaxWidth().heightIn(min = minHeight)
            .box(1.1.rd, background, border = border)
            .pointerInput(preset.id) {
                detectHorizontalDragGestures(
                    onDragStart = { dragged = 0f },
                    onDragEnd = { if (abs(dragged) > 48.dp.toPx()) onSwipe(if (dragged < 0) 1 else -1) },
                ) { _, delta -> dragged += delta }
            }
            .clickable(interaction, indication = null, onClick = onTap)
            .padding(horizontal = 1.rd, vertical = 1.5.rd),
        gap = 0.5.rd,
    ) {
        ProgressRing(preset.count, preset.target)
        T(
            preset.labelArabic, (1.6 * arabicScale).rsp, p.ink, lineHeight = 1.6, family = ArabicFamily, align = TextAlign.Center,
            style = WebTextStyle.copy(textDirection = TextDirection.Rtl),
        )
        T(preset.label, 1.15.rsp, p.ink, weight = 800, align = TextAlign.Center)
        T("Tap anywhere to count · swipe to switch phrase", 0.83.rsp, p.muted, align = TextAlign.Center)
    }
}

/**
 * CSS display: grid with justify-items: center and a min-height: the rows share any spare height
 * equally (align-content: normal stretches auto rows) and each item sits at the top of its row.
 */
@Composable
private fun StretchGrid(modifier: Modifier, gap: Dp, content: @Composable () -> Unit) {
    Layout(content, modifier) { measurables, constraints ->
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val placeables = measurables.map { it.measure(loose) }
        val gapPx = gap.roundToPx()
        val used = placeables.sumOf { it.height } + gapPx * (placeables.size - 1).coerceAtLeast(0)
        val height = maxOf(used, constraints.minHeight).coerceAtMost(constraints.maxHeight)
        val extra = if (placeables.isEmpty()) 0 else (height - used) / placeables.size
        val width = constraints.maxWidth.takeIf { it != Constraints.Infinity } ?: placeables.maxOfOrNull { it.width } ?: 0
        layout(width, height) {
            var y = 0
            placeables.forEach {
                it.place((width - it.width) / 2, y)
                y += it.height + extra + gapPx
            }
        }
    }
}

/** .tasbih-progress-ring: an 11rem ring, track and fill at stroke 8 in a 120 box, the count inside. */
@Composable
private fun ProgressRing(count: Int, target: Int) {
    val p = LocalPwa.current
    val progress by animateFloatAsState((count.toFloat() / target.coerceAtLeast(1)).coerceIn(0f, 1f), tween(250), label = "ring")
    Box(Modifier.size(11.rd)) {
        Canvas(Modifier.fillMaxSize()) {
            val unit = size.width / 120f
            val stroke = 8 * unit
            val radius = 52 * unit
            drawCircle(p.line, radius, style = Stroke(stroke))
            if (progress > 0f) drawArc(
                p.accentStrong, -90f, 360f * progress, false,
                Offset(center.x - radius, center.y - radius), Size(radius * 2, radius * 2),
                style = Stroke(stroke, cap = StrokeCap.Round),
            )
        }
        // display: grid; place-items: center -- the count and the target share the ring's height.
        Column(Modifier.fillMaxSize()) {
            Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                T("$count", 2.6.rsp, p.ink, weight = 700, lineHeight = 1.1)
            }
            Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                T("/ $target", 1.rsp, p.muted, lineHeight = 1.1)
            }
        }
    }
}

/** .settings-dialog as used for the tasbih forms. */
@Composable
internal fun WebDialog(title: String?, onClose: () -> Unit, content: @Composable () -> Unit) {
    val p = LocalPwa.current
    Dialog(onClose, DialogProperties(usePlatformDefaultWidth = false)) {
        Box(
            Modifier.fillMaxSize().clickable(remember { MutableInteractionSource() }, indication = null, onClick = onClose),
            contentAlignment = Alignment.Center,
        ) {
            Column(
                Modifier.widthIn(max = 27.rd).fillMaxWidth(0.92f)
                    .themeShadow(1.rd).box(1.rd, p.paperStrong)
                    .clickable(remember { MutableInteractionSource() }, indication = null) {}
                    .padding(1.rd),
            ) {
                if (title != null) {
                    Row(Modifier.fillMaxWidth().padding(bottom = 0.75.rd), verticalAlignment = Alignment.CenterVertically) {
                        T(title, 1.2.rsp, p.ink, Modifier.weight(1f), weight = 700)
                        RoundButton(2.5.rd, onClose) { Glyph("×", 1.45.rsp, p.accentStrong) }
                    }
                }
                content()
            }
        }
    }
}

@Composable
private fun AddPhraseDialog(onClose: () -> Unit, onSave: (String, String, Int) -> Unit) {
    var label by remember { mutableStateOf("") }
    var arabic by remember { mutableStateOf("") }
    var target by remember { mutableStateOf("33") }
    WebDialog("Add a phrase", onClose) {
        Field("Label", label, rtl = false) { label = it.take(60) }
        Field("Arabic (optional)", arabic, rtl = true) { arabic = it.take(60) }
        Field("Target count", target, rtl = false, number = true) { target = it.filter(Char::isDigit).take(4) }
        Row(Modifier.fillMaxWidth().padding(top = 0.4.rd), horizontalArrangement = Arrangement.spacedBy(0.6.rd, Alignment.End)) {
            SmallAction("Cancel", secondary = true, onClick = onClose)
            SmallAction("Save", secondary = false) {
                val name = label.trim()
                if (name.isNotEmpty()) onSave(name, arabic.trim(), (target.toIntOrNull() ?: 33).coerceIn(1, 9999))
            }
        }
    }
}

@Composable
internal fun ConfirmDialog(text: String, onClose: () -> Unit, confirm: String = "Delete", onConfirm: () -> Unit) {
    val p = LocalPwa.current
    WebDialog(null, onClose) {
        T(text, 1.rsp, p.ink, Modifier.padding(bottom = 1.rd))
        Row(Modifier.fillMaxWidth().padding(top = 0.4.rd), horizontalArrangement = Arrangement.spacedBy(0.6.rd, Alignment.End)) {
            SmallAction("Cancel", secondary = true, onClick = onClose)
            SmallAction(confirm, secondary = false, onClick = onConfirm)
        }
    }
}

/** .tasbih-preset-field */
@Composable
private fun Field(label: String, value: String, rtl: Boolean, number: Boolean = false, onChange: (String) -> Unit) {
    val p = LocalPwa.current
    Column(Modifier.fillMaxWidth().padding(bottom = 0.9.rd), verticalArrangement = Arrangement.spacedBy(0.3.rd)) {
        T(label, 0.82.rsp, p.muted, weight = 700)
        BasicTextField(
            value, onChange,
            singleLine = true,
            keyboardOptions = if (number) KeyboardOptions(keyboardType = KeyboardType.Number) else KeyboardOptions.Default,
            textStyle = WebTextStyle.copy(color = p.ink, fontSize = 0.82.rsp, textDirection = if (rtl) TextDirection.Rtl else TextDirection.Content),
            cursorBrush = SolidColor(p.ink),
            decorationBox = { inner ->
                Box(
                    Modifier.fillMaxWidth().heightIn(min = 2.6.rd).box(0.5.rd, p.paper).padding(horizontal = 0.7.rd),
                    contentAlignment = Alignment.CenterStart,
                ) { inner() }
            },
        )
    }
}
