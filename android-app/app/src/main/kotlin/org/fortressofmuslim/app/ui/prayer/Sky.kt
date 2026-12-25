package org.fortressofmuslim.app.ui.prayer

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import org.fortressofmuslim.core.PrayerTimes
import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

// sky.js: a clock-driven sky behind the next-prayer card. Solar colours follow the real altitude;
// the sun's arc runs between the same horizon crossings as Sunrise and Maghrib, Dhuhr at its peak.
// The moon marks progress through the night. Only light, haze and stars loop.

private class Stop(val altitude: Double, val top: Long, val bottom: Long, val glow: Long)

private val SKY_STOPS = listOf(
    Stop(-18.0, 0x050b18, 0x0a1526, 0x0a1526),
    Stop(-12.0, 0x071023, 0x122238, 0x1d3352),
    Stop(-6.0, 0x0d1b33, 0x38385c, 0x8a5a7a),
    Stop(-1.0, 0x1b3358, 0x8c5b6b, 0xe08a5a),
    Stop(4.0, 0x2f5d93, 0xd98a5e, 0xffb774),
    Stop(14.0, 0x2f7cc0, 0x8fc4e6, 0xffd9a0),
    Stop(40.0, 0x1f6fc4, 0x79c0ea, 0xfff2c4),
    Stop(90.0, 0x1766bd, 0x8fd2f2, 0xfff8dc),
)

private fun clamp(v: Double, lo: Double, hi: Double) = max(lo, min(hi, v))

private fun mixHex(from: Long, to: Long, t: Double): Long {
    fun ch(c: Long, s: Int) = ((c shr s) and 0xff).toDouble()
    fun mix(s: Int) = (ch(from, s) + (ch(to, s) - ch(from, s)) * t).roundToInt().toLong()
    return (mix(16) shl 16) or (mix(8) shl 8) or mix(0)
}

private fun rgb(hex: Long, alpha: Float = 1f) = Color((0xFF000000 or hex).toInt()).copy(alpha = alpha)

private class Palette(val top: Long, val bottom: Long, val glow: Long)

private fun skyPalette(altitude: Double): Palette {
    val value = clamp(altitude, SKY_STOPS.first().altitude, SKY_STOPS.last().altitude)
    for (i in 0 until SKY_STOPS.size - 1) {
        val low = SKY_STOPS[i]; val high = SKY_STOPS[i + 1]
        if (value > high.altitude) continue
        val span = high.altitude - low.altitude
        val t = if (span == 0.0) 0.0 else (value - low.altitude) / span
        return Palette(mixHex(low.top, high.top, t), mixHex(low.bottom, high.bottom, t), mixHex(low.glow, high.glow, t))
    }
    val last = SKY_STOPS.last()
    return Palette(last.top, last.bottom, last.glow)
}

private class Point(val x: Double, val height: Double)

private fun arcPosition(progress: Double): Point {
    val t = clamp(progress, 0.0, 1.0)
    return Point(0.5 - 0.42 * cos(PI * t), sin(PI * t))
}

private class SkyState(
    val altitude: Double, val polar: Boolean, val day: Boolean,
    val sun: Point, val moon: Point, val sunProgress: Double, val moonProgress: Double,
)

private fun skyState(latitude: Double, longitude: Double, now: LocalDateTime): SkyState {
    val offset = ZoneId.systemDefault().rules.getOffset(now).totalSeconds / 3600.0
    val clock = now.hour + now.minute / 60.0 + now.second / 3600.0
    val solar = PrayerTimes.solarPosition(latitude, longitude, now.year, now.monthValue, now.dayOfMonth, clock, offset)
    val angle = ((solar.hourAngle + 180) % 360 + 360) % 360 - 180
    val horizon = solar.horizonHourAngle
    if (horizon == null || horizon <= 0 || horizon >= 180) {
        val x = 50 + clamp(angle, -120.0, 120.0) / 120 * 46
        val y = if (solar.altitude >= 0) 27 - clamp(solar.altitude, 0.0, 90.0) / 90 * (27 - 6.5)
        else 27 + clamp(-solar.altitude, 0.0, 18.0) / 18 * 6
        return SkyState(
            solar.altitude, true, solar.altitude >= -0.833,
            Point(x / 100, clamp((27 - y) / 20.5, 0.0, 1.0)), arcPosition(((angle + 360) % 360) / 360), 0.5, 0.5,
        )
    }
    val sunProgress = (angle + horizon) / (2 * horizon)
    val moonProgress = ((angle - horizon + 360) % 360) / (360 - 2 * horizon)
    return SkyState(solar.altitude, false, abs(angle) <= horizon, arcPosition(sunProgress), arcPosition(moonProgress), sunProgress, moonProgress)
}

private class Star(val x: Float, val y: Float, val r: Float, val delay: Float)

private val STARS = List(34) { i ->
    val golden = (i * 137.508) % 360
    Star(
        (golden / 360 * 96 + 2).toFloat(), ((i * 41) % 22 + 2).toFloat(),
        if (i % 7 == 0) 0.7f else if (i % 3 == 0) 0.5f else 0.35f, (i % 9) * 0.55f,
    )
}

private fun path(d: String): Path = PathParser().parsePathString(d).toPath()

private val MOON = path("M1.2-3.5A3.8 3.8 0 1 0 3.6 1.8A3.4 3.4 0 0 1 1.2-3.5Z")
private val MOON_EDGE = path("M1.2-3.5A3.8 3.8 0 0 0-2.8 2")
private val HAZE_A = path("M-10 0Q9-2 24 0T66 0T112 0L112 1Q80 3 55 1T-10 2Z")
private val HAZE_B = path("M-5 6Q20 4 43 6T110 5V6Q70 9 42 7T-5 8Z")

/**
 * The sky, filling the card. [labelTop] is where the "Next prayer" label starts, in px from the top
 * of the card, because the horizon sits just above it. [animate] is false for the Still setting.
 */
@Composable
fun Sky(latitude: Double, longitude: Double, now: LocalDateTime, labelTop: Float, modifier: Modifier = Modifier, animate: Boolean = true) {
    val state = remember(latitude, longitude, now) { skyState(latitude, longitude, now) }
    val palette = remember(state) { skyPalette(state.altitude) }
    val t = rememberInfiniteTransition(label = "sky")
    // One clock for every loop: each effect reads its own phase from it, as the CSS animations do.
    val seconds by t.animateFloat(0f, 90f, infiniteRepeatable(tween(90_000, easing = LinearEasing), RepeatMode.Restart), label = "clock")
    val clock = if (animate) seconds else 0f

    Canvas(modifier) {
        val w = size.width
        val unit = w / 100f
        val height = size.height / unit
        val horizon = max(12f, if (labelTop > 0) (labelTop - 14 * density) / unit else height - 90 * density / unit)
        val peak = 30 * density / unit
        val radiusScale = clamp(400.0 / (w / density), 0.5, 1.0).toFloat()

        fun wave(period: Float, delay: Float): Float {
            if (!animate) return 0.5f
            val phase = ((clock + delay) % period) / period
            return ((1 - cos(2 * PI * phase)) / 2).toFloat()
        }

        scale(unit, unit, pivot = Offset.Zero) {
            // The backdrop: top, then bottom at 65%, then the glow at the foot.
            drawRect(
                Brush.verticalGradient(0f to rgb(palette.top), 0.65f to rgb(palette.bottom), 1f to rgb(palette.glow), startY = 0f, endY = height),
                size = Size(100f, height),
            )
            // Stars fade in as the sun drops past -1°, each twinkling on its own beat.
            val starAlpha = clamp((-state.altitude - 1) / 13, 0.0, 1.0).toFloat()
            if (starAlpha > 0f) STARS.forEach { star ->
                val twinkle = if (animate) 0.22f + 0.68f * wave(5f, star.delay) else 1f
                drawCircle(rgb(0xf4f3e7, starAlpha * twinkle), star.r * 0.25f, Offset(star.x, star.y / 26f * horizon))
            }

            val sunHeight = if (state.polar) state.sun.height else sin(PI * clamp(state.sunProgress, -0.1, 1.1))
            val sunX = (state.sun.x * 100).toFloat()
            val sunY = (horizon - sunHeight * (horizon - peak)).toFloat()

            clipRect(0f, 0f, 100f, horizon) {
                // Daylight: a broad wash around the sun, and soft shafts angled with the clock.
                val daylight = clamp((state.altitude + 3) / 14, 0.0, 1.0).toFloat()
                if (daylight > 0f) {
                    drawRect(
                        Brush.radialGradient(
                            0f to Color(0x3DFFF5D9), 0.4f to Color(0x1CFFF1CF), 1f to Color(0x00FFE6BF),
                            center = Offset(sunX, sunY), radius = 65f,
                        ),
                        size = Size(100f, horizon), alpha = daylight,
                    )
                    rotate(((state.sun.x - 0.5) * 60).toFloat(), pivot = Offset(50f, horizon / 2)) {
                        listOf(-45, -20, 4, 32, 63, 94, 122).forEachIndexed { i, x0 ->
                            val x = x0.toFloat(); val spread = 12f + (i % 3) * 4
                            val ray = Path().apply {
                                moveTo(x, -35f)
                                quadraticTo(x - 4, horizon * 0.4f, x - 8, horizon + 35)
                                lineTo(x + spread, horizon + 35)
                                quadraticTo(x + spread - 3, horizon * 0.4f, x + spread - 5, -35f)
                                close()
                            }
                            val light = if (animate) 0.25f + 0.55f * wave(9f, i * 1.1f) else 0.55f
                            drawPath(
                                ray,
                                Brush.verticalGradient(
                                    0f to Color(0x00FFFBE4), 0.38f to Color(0x38FFF4D0), 0.68f to Color(0x1FFFEAC1), 1f to Color(0x00FFE6B6),
                                    startY = -35f, endY = horizon + 35,
                                ),
                                alpha = daylight * light * 0.7f,
                            )
                        }
                    }
                }
                // The dotted orbit the sun travels.
                if (!state.polar) drawArc(
                    Color(0xFFFFF3D5).copy(alpha = 0.16f * 0.8f), 180f, 180f, false,
                    topLeft = Offset(8f, peak), size = Size(84f, 2 * (horizon - peak)),
                    style = Stroke(0.2f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(0.5f, 1.6f))),
                )
                // The sun: its halo breathing, a corona, and the disc.
                val sunAlpha = if (state.polar) (if (state.day) 1f else 0f)
                else clamp(min(1 + state.sunProgress / 0.04, 1 + (1 - state.sunProgress) / 0.04), 0.0, 1.0).toFloat()
                if (sunAlpha > 0f) translate(sunX, sunY) {
                    scale(radiusScale, radiusScale, pivot = Offset.Zero) {
                        val aura = wave(8f, 0f)
                        val auraScale = if (animate) 0.88f + 0.24f * aura else 1f
                        drawCircle(
                            Brush.radialGradient(0f to Color(0xCCFFF6D1), 0.24f to Color(0x59FFD6A0), 1f to Color(0x00FFC28A), center = Offset.Zero, radius = 19f * auraScale),
                            19f * auraScale, Offset.Zero, alpha = sunAlpha * (if (animate) 0.6f + 0.4f * aura else 0.8f),
                        )
                        val corona = wave(6f, 0f)
                        drawCircle(
                            Color(0xFFFFF3CF), 4.4f * (if (animate) 1f + 0.22f * corona else 1f), Offset.Zero,
                            alpha = sunAlpha * (if (animate) 0.12f + 0.16f * corona else 0.18f),
                        )
                        drawCircle(if (state.altitude < 8) Color(0xFFFFDA9B) else Color(0xFFFFF7DD), 3.3f, Offset.Zero, alpha = sunAlpha)
                    }
                }
                // The moon, through the night only.
                val moonAlpha = if (state.day) 0f else if (state.polar) 1f
                else clamp(min(state.moonProgress, 1 - state.moonProgress) / 0.035, 0.0, 1.0).toFloat()
                if (moonAlpha > 0f) translate((state.moon.x * 100).toFloat(), (horizon - state.moon.height * (horizon - peak)).toFloat()) {
                    scale(radiusScale, radiusScale, pivot = Offset.Zero) {
                        val glow = wave(10f, 0f)
                        val glowScale = if (animate) 0.88f + 0.24f * glow else 1f
                        drawCircle(
                            Brush.radialGradient(0f to Color(0x66D0E6FF), 0.3f to Color(0x1FBAD5FF), 1f to Color(0x00AAC9EF), center = Offset.Zero, radius = 13f * glowScale),
                            13f * glowScale, Offset.Zero, alpha = moonAlpha * (if (animate) 0.6f + 0.4f * glow else 0.8f),
                        )
                        drawPath(MOON, Color(0xFFE8F2FF), alpha = moonAlpha)
                        drawPath(MOON_EDGE, Color.White, alpha = moonAlpha * 0.5f, style = Stroke(0.2f))
                    }
                }
                // Haze low over the land.
                translate(0f, horizon * 0.68f) {
                    drawPath(HAZE_A, Color(0xFFFFE6CD), alpha = 0.16f)
                    drawPath(HAZE_B, Color(0xFFFFE6CD), alpha = 0.16f * 0.55f)
                }
            }

            // Two ridges, then a veil that darkens the foreground under the clock.
            val far = Path().apply {
                moveTo(0f, horizon + 1); quadraticTo(12f, horizon - 3, 27f, horizon + 1)
                quadraticTo(42f, horizon + 5, 58f, horizon); quadraticTo(74f, horizon - 5, 100f, horizon - 1)
                lineTo(100f, height); lineTo(0f, height); close()
            }
            drawPath(far, rgb(mixHex(palette.bottom, 0x10283b, 0.7)))
            val near = Path().apply {
                moveTo(0f, horizon + 4); quadraticTo(20f, horizon + 1, 40f, horizon + 5)
                quadraticTo(60f, horizon + 9, 75f, horizon + 3); quadraticTo(90f, horizon - 3, 100f, horizon + 4)
                lineTo(100f, height); lineTo(0f, height); close()
            }
            drawPath(near, rgb(mixHex(palette.top, 0x061621, 0.84)))
            drawRect(
                Brush.verticalGradient(0f to Color(0x00071728), 1f to Color(0xF5061726), startY = horizon - 5, endY = height),
                topLeft = Offset(0f, horizon - 5), size = Size(100f, height - horizon + 5),
            )
        }
    }
}

/**
 * The same sky as one still frame, for drawing outside Compose (the prayer widget draws it with
 * android.graphics in widget/WidgetSky.kt). Colours are ARGB ints; x and heights are 0..1 of the arc.
 */
internal class SkyFrame(
    val altitude: Double, val polar: Boolean, val day: Boolean,
    val top: Int, val bottom: Int, val glow: Int,
    val sunX: Double, val sunHeight: Double, val sunAlpha: Float,
    val moonX: Double, val moonHeight: Double, val moonAlpha: Float,
    val starAlpha: Float, val daylight: Float,
)

internal fun skyFrame(latitude: Double, longitude: Double, now: LocalDateTime): SkyFrame {
    val state = skyState(latitude, longitude, now)
    val palette = skyPalette(state.altitude)
    fun argb(hex: Long) = (0xFF000000 or hex).toInt()
    val sunHeight = if (state.polar) state.sun.height else sin(PI * clamp(state.sunProgress, -0.1, 1.1))
    val sunAlpha = if (state.polar) (if (state.day) 1f else 0f)
    else clamp(min(1 + state.sunProgress / 0.04, 1 + (1 - state.sunProgress) / 0.04), 0.0, 1.0).toFloat()
    val moonAlpha = if (state.day) 0f else if (state.polar) 1f
    else clamp(min(state.moonProgress, 1 - state.moonProgress) / 0.035, 0.0, 1.0).toFloat()
    return SkyFrame(
        state.altitude, state.polar, state.day,
        argb(palette.top), argb(palette.bottom), argb(palette.glow),
        state.sun.x, sunHeight, sunAlpha,
        state.moon.x, state.moon.height, moonAlpha,
        clamp((-state.altitude - 1) / 13, 0.0, 1.0).toFloat(),
        clamp((state.altitude + 3) / 14, 0.0, 1.0).toFloat(),
    )
}

/** Mixes two ARGB colours, keeping the first one's alpha. */
internal fun mixArgb(from: Int, to: Int, t: Double): Int =
    (from and 0xFF000000.toInt()) or mixHex(from.toLong() and 0xffffff, to.toLong() and 0xffffff, t).toInt()

/** The stars as (x 0..100, y 0..26 above the horizon, radius) in the sky's own units. */
internal fun skyStars(): List<Triple<Float, Float, Float>> = STARS.map { Triple(it.x, it.y, it.r) }

/** Where to read the sun from: the place's clock, now. */
fun skyNow(): LocalDateTime = LocalDateTime.now()
