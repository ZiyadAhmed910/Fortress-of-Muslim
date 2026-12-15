package org.fortressofmuslim.app.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.fortressofmuslim.app.ui.web.ArabicFamily
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * The launch intro. It starts on exactly what the splash screen ends on (the gold logo glyph on the
 * logo tile's teal, at the splash icon's size and place), so the hand-over can't be seen. Then a
 * ring of the dua cards' eight-point stars opens out, the glyph lifts, the name comes in, and the
 * whole layer fades up and away to show the app. A tap skips to the end. About 1.8 seconds.
 */
@Composable
fun Intro(onDone: () -> Unit) {
    val t = remember { Animatable(0f) }
    // A tap jumps to the fade-out; the effect restarts from there, so it still ends with onDone.
    var skipTo by remember { mutableFloatStateOf(0f) }
    LaunchedEffect(skipTo) {
        if (skipTo > t.value) t.snapTo(skipTo)
        t.animateTo(TOTAL, tween((TOTAL - t.value).toInt().coerceAtLeast(1), easing = LinearEasing))
        onDone()
    }
    val glyph = remember { GLYPH.map { PathParser().parsePathString(it.first).toPath() to it.second } }
    val ms = t.value
    val exit = seg(ms, 1480f, TOTAL, FastOutSlowInEasing)
    Box(
        Modifier
            .fillMaxSize()
            .graphicsLayer { alpha = 1f - exit; scaleX = 1f + 0.08f * exit; scaleY = 1f + 0.08f * exit }
            .pointerInput(Unit) {
                detectTapGestures {
                    if (t.value < 1480f) skipTo = 1480f
                }
            },
    ) {
        Canvas(Modifier.fillMaxSize()) {
            // The flat splash colour, then the logo tile's own gradient coming up under it.
            drawRect(SPLASH)
            drawRect(
                Brush.radialGradient(listOf(TEAL_LIGHT, SPLASH, TEAL_DEEP), center, size.maxDimension * 0.7f),
                alpha = seg(ms, 0f, 500f),
            )
            val c = center
            val lift = seg(ms, 600f, 1050f, FastOutSlowInEasing) * 52.dp.toPx()
            val glyphCentre = Offset(c.x, c.y - lift)
            // A warm glow that swells behind the glyph and settles.
            val glow = seg(ms, 0f, 450f) * (1f - 0.55f * seg(ms, 450f, 1100f))
            drawCircle(
                Brush.radialGradient(listOf(GOLD_MID.copy(alpha = 0.42f * glow), Color.Transparent), glyphCentre, 150.dp.toPx()),
                150.dp.toPx(), glyphCentre,
            )
            // One gold ring that opens out and fades.
            val ring = seg(ms, 80f, 900f, EaseOut)
            if (ring in 0.001f..0.999f) drawCircle(
                GOLD_LIGHT.copy(alpha = 0.55f * (1f - ring)), (70 + 230 * ring).dp.toPx(), glyphCentre,
                style = Stroke((2.5f * (1f - ring) + 0.5f).dp.toPx()),
            )
            // Eight stars burst out from behind the glyph, turning as they go.
            val burst = seg(ms, 150f, 1150f, EaseOut)
            if (burst in 0.001f..0.999f) for (i in 0 until 8) {
                val a = (i * PI / 4 - PI / 2).toFloat() + 0.6f * burst
                val r = (64 + 150 * burst).dp.toPx()
                val p = Offset(glyphCentre.x + r * cos(a), glyphCentre.y + r * sin(a))
                val fade = if (burst < 0.25f) burst / 0.25f else 1f - (burst - 0.25f) / 0.75f
                star(p, (if (i % 2 == 0) 9f else 6f).dp.toPx(), 90f * burst, GOLD_MID.copy(alpha = 0.9f * fade))
            }
            // The glyph: the same paths, size and gradient as the splash icon (288dp for 128 units, at 0.55).
            val unit = 288.dp.toPx() / 128f
            val shrink = 1f - 0.18f * seg(ms, 600f, 1050f, FastOutSlowInEasing)
            drawGlyph(glyph, glyphCentre, unit * 0.55f * shrink)
        }
        // The name, under the lifted glyph.
        val words = seg(ms, 720f, 1180f, FastOutSlowInEasing)
        Column(
            Modifier
                .align(Alignment.Center)
                .offset(y = (92 + 14 * (1f - words)).dp)
                .graphicsLayer { alpha = words },
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                "Fortress of Muslim",
                style = TextStyle(color = GOLD_LIGHT, fontSize = 26.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.3.sp, textAlign = TextAlign.Center),
            )
            Text(
                "حصن المسلم",
                Modifier.padding(top = 6.dp),
                style = TextStyle(color = GOLD_MID, fontSize = 22.sp, fontFamily = ArabicFamily, textAlign = TextAlign.Center, textDirection = TextDirection.Rtl),
            )
        }
    }
}

private const val TOTAL = 1820f
private val SPLASH = Color(0xFF113F45)
private val TEAL_LIGHT = Color(0xFF245D60)
private val TEAL_DEEP = Color(0xFF092C35)
private val GOLD_LIGHT = Color(0xFFFFF0C5)
private val GOLD_MID = Color(0xFFE7C581)
private val GOLD_DARK = Color(0xFFBD8C4E)
private val EaseOut: Easing = CubicBezierEasing(0.16f, 1f, 0.3f, 1f)

/** 0 before [from], 1 after [to], eased in between. */
private fun seg(ms: Float, from: Float, to: Float, easing: Easing = LinearEasing): Float =
    easing.transform(((ms - from) / (to - from)).coerceIn(0f, 1f))

/** icons/logo.svg's three shapes, each with the bounding box its gold gradient spans. */
private val GLYPH = listOf(
    "M64.26 17.06A45 45 0 1 0 106.94 59.74A40 40 0 1 1 64.26 17.06Z" to floatArrayOf(19f, 17f, 107f, 109f),
    "M65 74V63C65 53 74 50 78 44C82 50 91 53 91 63V74H84V63C84 59 80 57 78 55C76 57 72 59 72 63V74Z" to floatArrayOf(65f, 44f, 91f, 74f),
    "M94 24L97 31 104 34 97 37 94 44 91 37 84 34 91 31Z" to floatArrayOf(84f, 24f, 104f, 44f),
)

/** Draws the glyph centred on [at], [k] pixels to a logo unit, with the logo's gold gradient. */
private fun DrawScope.drawGlyph(glyph: List<Pair<Path, FloatArray>>, at: Offset, k: Float) {
    translate(at.x - 64f * k, at.y - 64f * k) {
        scale(k, k, pivot = Offset.Zero) {
            for ((path, box) in glyph) {
                val w = box[2] - box[0]
                drawPath(
                    path,
                    Brush.linearGradient(
                        0f to GOLD_LIGHT, 0.45f to GOLD_MID, 1f to GOLD_DARK,
                        start = Offset(box[0] + 0.15f * w, box[1]), end = Offset(box[0] + 0.75f * w, box[3]),
                    ),
                )
            }
        }
    }
}

/** The dua cards' eight-point star (two squares, one turned 45°), as one outline so it fades evenly. */
private fun DrawScope.star(at: Offset, r: Float, turn: Float, color: Color) {
    val outer = r * 1.414f
    val inner = outer * 0.7654f
    val outline = Path().apply {
        for (i in 0 until 16) {
            val a = (i * PI / 8).toFloat()
            val radius = if (i % 2 == 0) outer else inner
            val x = at.x + radius * cos(a)
            val y = at.y + radius * sin(a)
            if (i == 0) moveTo(x, y) else lineTo(x, y)
        }
        close()
    }
    rotate(turn, at) { drawPath(outline, color) }
}
