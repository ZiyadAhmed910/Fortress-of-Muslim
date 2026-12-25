package org.fortressofmuslim.app.widget

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import androidx.core.graphics.PathParser
import org.fortressofmuslim.app.ui.prayer.mixArgb
import org.fortressofmuslim.app.ui.prayer.skyFrame
import org.fortressofmuslim.app.ui.prayer.skyStars
import java.time.LocalDateTime
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * The Prayer Times screen's sky (ui/prayer/Sky.kt) as a still picture for the next-prayer widget.
 * A home screen can't run the app's animation, so the widget redraws this picture when it updates
 * (every prayer time, midnight, and the system's half-hourly widget update): the sun or moon moves
 * along its arc and the colours follow the time of day, while the stars, light and haze stay still.
 */
object WidgetSky {
    /** Where the land meets the sky and how high the arc climbs, as parts of the picture's height. */
    class Shape(val horizon: Float, val peak: Float)

    val WIDE = Shape(horizon = 0.60f, peak = 0.20f)
    val SMALL = Shape(horizon = 0.70f, peak = 0.18f)

    private val MOON: Path = PathParser.createPathFromPathData("M1.2-3.5A3.8 3.8 0 1 0 3.6 1.8A3.4 3.4 0 0 1 1.2-3.5Z")
    private val HAZE_A: Path = PathParser.createPathFromPathData("M-10 0Q9-2 24 0T66 0T112 0L112 1Q80 3 55 1T-10 2Z")
    private val HAZE_B: Path = PathParser.createPathFromPathData("M-5 6Q20 4 43 6T110 5V6Q70 9 42 7T-5 8Z")

    /**
     * Draws the sky into a [widthPx] by [heightPx] picture. [cornerPx] rounds its corners, for
     * launchers before Android 12 that don't clip a widget to its rounded background.
     */
    fun draw(widthPx: Int, heightPx: Int, latitude: Double, longitude: Double, now: LocalDateTime, shape: Shape, cornerPx: Float = 0f): Bitmap {
        val bitmap = Bitmap.createBitmap(max(1, widthPx), max(1, heightPx), Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        if (cornerPx > 0f) {
            val clip = Path().apply { addRoundRect(RectF(0f, 0f, widthPx.toFloat(), heightPx.toFloat()), cornerPx, cornerPx, Path.Direction.CW) }
            canvas.clipPath(clip)
        }
        val f = skyFrame(latitude, longitude, now)
        val unit = widthPx / 100f
        val height = heightPx / unit
        val horizon = height * shape.horizon
        val peak = height * shape.peak
        val paint = Paint(Paint.ANTI_ALIAS_FLAG)

        canvas.save()
        canvas.scale(unit, unit)

        // The backdrop: top, then bottom at 65%, then the glow at the foot.
        paint.shader = LinearGradient(0f, 0f, 0f, height, intArrayOf(f.top, f.bottom, f.glow), floatArrayOf(0f, 0.65f, 1f), Shader.TileMode.CLAMP)
        canvas.drawRect(0f, 0f, 100f, height, paint)
        paint.shader = null

        // Stars as the sun goes down.
        if (f.starAlpha > 0f) {
            paint.color = 0xFFF4F3E7.toInt()
            for ((x, y, r) in skyStars()) {
                paint.alpha = (255 * f.starAlpha * 0.8f).roundToInt()
                canvas.drawCircle(x, y / 26f * horizon, r * 0.3f, paint)
            }
            paint.alpha = 255
        }

        val sunX = (f.sunX * 100).toFloat()
        val sunY = (horizon - f.sunHeight * (horizon - peak)).toFloat()

        canvas.save()
        canvas.clipRect(0f, 0f, 100f, horizon)
        if (f.daylight > 0f) {
            // A broad wash of light around the sun, and still shafts angled with the clock.
            paint.shader = RadialGradient(sunX, sunY, 65f, intArrayOf(0x3DFFF5D9, 0x1CFFF1CF, 0x00FFE6BF), floatArrayOf(0f, 0.4f, 1f), Shader.TileMode.CLAMP)
            paint.alpha = (255 * f.daylight).roundToInt()
            canvas.drawRect(0f, 0f, 100f, horizon, paint)
            canvas.save()
            canvas.rotate(((f.sunX - 0.5) * 60).toFloat(), 50f, horizon / 2)
            listOf(-45, -20, 4, 32, 63, 94, 122).forEachIndexed { i, x0 ->
                val x = x0.toFloat(); val spread = 12f + (i % 3) * 4
                val ray = Path().apply {
                    moveTo(x, -35f)
                    quadTo(x - 4, horizon * 0.4f, x - 8, horizon + 35)
                    lineTo(x + spread, horizon + 35)
                    quadTo(x + spread - 3, horizon * 0.4f, x + spread - 5, -35f)
                    close()
                }
                paint.shader = LinearGradient(
                    0f, -35f, 0f, horizon + 35,
                    intArrayOf(0x00FFFBE4, 0x38FFF4D0, 0x1FFFEAC1, 0x00FFE6B6), floatArrayOf(0f, 0.38f, 0.68f, 1f), Shader.TileMode.CLAMP,
                )
                paint.alpha = (255 * f.daylight * 0.55f * 0.7f).roundToInt()
                canvas.drawPath(ray, paint)
            }
            canvas.restore()
            paint.shader = null
            paint.alpha = 255
        }

        // The dotted orbit the sun travels.
        if (!f.polar) {
            val orbit = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE
                strokeWidth = 0.3f
                color = 0x33FFF3D5
                pathEffect = DashPathEffect(floatArrayOf(0.6f, 1.6f), 0f)
            }
            canvas.drawArc(RectF(8f, peak, 92f, peak + 2 * (horizon - peak)), 180f, 180f, false, orbit)
        }

        // The sun: a soft halo, a corona and the disc.
        if (f.sunAlpha > 0f) {
            canvas.save()
            canvas.translate(sunX, sunY)
            paint.shader = RadialGradient(0f, 0f, 19f, intArrayOf(0xCCFFF6D1.toInt(), 0x59FFD6A0, 0x00FFC28A), floatArrayOf(0f, 0.24f, 1f), Shader.TileMode.CLAMP)
            paint.alpha = (255 * f.sunAlpha * 0.85f).roundToInt()
            canvas.drawCircle(0f, 0f, 19f, paint)
            paint.shader = null
            paint.color = 0xFFFFF3CF.toInt(); paint.alpha = (255 * f.sunAlpha * 0.2f).roundToInt()
            canvas.drawCircle(0f, 0f, 5f, paint)
            paint.color = if (f.altitude < 8) 0xFFFFDA9B.toInt() else 0xFFFFF7DD.toInt(); paint.alpha = (255 * f.sunAlpha).roundToInt()
            canvas.drawCircle(0f, 0f, 3.6f, paint)
            canvas.restore()
            paint.alpha = 255
        }

        // The moon, through the night only.
        if (f.moonAlpha > 0f) {
            canvas.save()
            canvas.translate((f.moonX * 100).toFloat(), (horizon - f.moonHeight * (horizon - peak)).toFloat())
            paint.shader = RadialGradient(0f, 0f, 13f, intArrayOf(0x66D0E6FF, 0x1FBAD5FF, 0x00AAC9EF), floatArrayOf(0f, 0.3f, 1f), Shader.TileMode.CLAMP)
            paint.alpha = (255 * f.moonAlpha * 0.85f).roundToInt()
            canvas.drawCircle(0f, 0f, 13f, paint)
            paint.shader = null
            paint.color = 0xFFE8F2FF.toInt(); paint.alpha = (255 * f.moonAlpha).roundToInt()
            canvas.drawPath(MOON, paint)
            canvas.restore()
            paint.alpha = 255
        }

        // Haze low over the land.
        canvas.save()
        canvas.translate(0f, horizon * 0.68f)
        paint.color = 0xFFFFE6CD.toInt(); paint.alpha = (255 * 0.10f).roundToInt()
        canvas.drawPath(HAZE_A, paint)
        paint.alpha = (255 * 0.10f * 0.55f).roundToInt()
        canvas.drawPath(HAZE_B, paint)
        canvas.restore()
        canvas.restore() // the clip to the sky
        paint.alpha = 255

        // Two ridges, then a veil that darkens the foreground under the times.
        val far = Path().apply {
            moveTo(0f, horizon + 1); quadTo(12f, horizon - 3, 27f, horizon + 1)
            quadTo(42f, horizon + 5, 58f, horizon); quadTo(74f, horizon - 5, 100f, horizon - 1)
            lineTo(100f, height); lineTo(0f, height); close()
        }
        paint.color = mixArgb(f.bottom, 0xFF10283B.toInt(), 0.7)
        canvas.drawPath(far, paint)
        val near = Path().apply {
            moveTo(0f, horizon + 4); quadTo(20f, horizon + 1, 40f, horizon + 5)
            quadTo(60f, horizon + 9, 75f, horizon + 3); quadTo(90f, horizon - 3, 100f, horizon + 4)
            lineTo(100f, height); lineTo(0f, height); close()
        }
        paint.color = mixArgb(f.top, 0xFF061621.toInt(), 0.84)
        canvas.drawPath(near, paint)
        paint.shader = LinearGradient(0f, horizon - 5, 0f, height, 0x00071728, 0xF5061726.toInt(), Shader.TileMode.CLAMP)
        canvas.drawRect(0f, horizon - 5, 100f, height, paint)

        // A light shade at the top so the words stay readable on a bright midday sky.
        paint.shader = LinearGradient(0f, 0f, 0f, horizon * 0.75f, 0x59061726, 0x00061726, Shader.TileMode.CLAMP)
        canvas.drawRect(0f, 0f, 100f, horizon * 0.75f, paint)
        paint.shader = null

        canvas.restore()
        return bitmap
    }
}
