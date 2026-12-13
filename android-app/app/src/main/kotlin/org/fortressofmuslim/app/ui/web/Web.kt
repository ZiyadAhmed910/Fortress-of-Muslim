package org.fortressofmuslim.app.ui.web

import android.graphics.BlurMaskFilter
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.ClipOp
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.ImageShader
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import org.fortressofmuslim.app.ui.theme.LocalPwa
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

// The website's CSS, written out in Compose. Values here are copied from pwa-website/css and are
// meant to stay identical to it: 1rem is 16 CSS pixels, which is 16dp (and 16sp for text).

val Double.rd: Dp get() = (this * 16).dp
val Int.rd: Dp get() = (this * 16).dp
val Double.rsp: TextUnit get() = (this * 16).sp
val Int.rsp: TextUnit get() = (this * 16).sp

/** CSS color-mix(in srgb, a p%, b), with premultiplied alpha as browsers do it. */
fun mix(a: Color, p: Float, b: Color = Color.Transparent): Color {
    val q = 1f - p
    val alpha = a.alpha * p + b.alpha * q
    if (alpha == 0f) return Color.Transparent
    fun ch(x: Float, xa: Float, y: Float, ya: Float) = (x * xa * p + y * ya * q) / alpha
    return Color(ch(a.red, a.alpha, b.red, b.alpha), ch(a.green, a.alpha, b.green, b.alpha), ch(a.blue, a.alpha, b.blue, b.alpha), alpha)
}

/** The page's text: Arial on the website, which Android maps to Roboto; line height "normal". */
val WebTextStyle = TextStyle(
    fontSize = 16.sp,
    letterSpacing = 0.sp,
    lineHeightStyle = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None),
)

/** "Traditional Arabic", "Scheherazade New", "Noto Naskh Arabic", serif: Noto Naskh on Android. */
val ArabicFamily: FontFamily = FontFamily.Serif

/** A run of text set the way a CSS rule sets it. lineHeight null is CSS "normal". */
@Composable
fun T(
    text: String,
    size: TextUnit,
    color: Color,
    modifier: Modifier = Modifier,
    weight: Int = 400,
    lineHeight: Double? = null,
    align: TextAlign? = null,
    maxLines: Int = Int.MAX_VALUE,
    italic: Boolean = false,
    letterSpacing: Double = 0.0,
    family: FontFamily? = null,
    style: TextStyle = TextStyle.Default,
    minLines: Int = 1,
) = T(AnnotatedString(text), size, color, modifier, weight, lineHeight, align, maxLines, italic, letterSpacing, family, style, minLines)

@Composable
fun T(
    text: AnnotatedString,
    size: TextUnit,
    color: Color,
    modifier: Modifier = Modifier,
    weight: Int = 400,
    lineHeight: Double? = null,
    align: TextAlign? = null,
    maxLines: Int = Int.MAX_VALUE,
    italic: Boolean = false,
    letterSpacing: Double = 0.0,
    family: FontFamily? = null,
    style: TextStyle = TextStyle.Default,
    minLines: Int = 1,
) {
    Text(
        text,
        modifier = modifier,
        color = color,
        fontSize = size,
        fontWeight = FontWeight(weight),
        fontStyle = if (italic) FontStyle.Italic else null,
        // CSS "normal" for Roboto/Arial is the font's own ascent plus descent, 1.172em; leaving it
        // unspecified would inherit Material's 24sp body line height instead.
        lineHeight = (lineHeight ?: 1.172).em,
        textAlign = align,
        maxLines = maxLines,
        minLines = minLines,
        overflow = if (maxLines == Int.MAX_VALUE) TextOverflow.Clip else TextOverflow.Ellipsis,
        // One line with an ellipsis is CSS white-space: nowrap plus text-overflow: ellipsis, which
        // cuts mid-word; wrapping first would drop the whole last word instead.
        softWrap = maxLines != 1,
        letterSpacing = letterSpacing.em,
        fontFamily = family,
        style = LocalTextStyle.current.merge(WebTextStyle).merge(style),
    )
}

/** highlightMatch: the first case-insensitive match wrapped in a <mark> (accent at 34%). */
fun highlight(value: String, query: String, mark: Color): AnnotatedString {
    val at = if (query.isEmpty()) -1 else value.lowercase().indexOf(query)
    if (at < 0) return AnnotatedString(value)
    return buildAnnotatedString {
        append(value.substring(0, at))
        withStyle(SpanStyle(background = mark)) { append(value.substring(at, at + query.length)) }
        append(value.substring(at + query.length))
    }
}

/** CSS box-shadow: 0 [y] [blur] [color], drawn outside the box only, as browsers draw it. */
fun Modifier.boxShadow(radius: Dp, y: Dp, blur: Dp, color: Color, pill: Boolean = false): Modifier = drawBehind {
    val r = if (pill) size.minDimension / 2 else radius.toPx()
    val sigma = blur.toPx() / 2f
    val outline = Path().apply { addRoundRect(RoundRect(0f, 0f, size.width, size.height, CornerRadius(r))) }
    clipPath(outline, ClipOp.Difference) {
        drawIntoCanvas { canvas ->
            val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
                this.color = color.toArgb()
                if (sigma > 0.5f) maskFilter = BlurMaskFilter((sigma - 0.5f) / 0.57735f, BlurMaskFilter.Blur.NORMAL)
            }
            val dy = y.toPx()
            canvas.nativeCanvas.drawRoundRect(0f, dy, size.width, size.height + dy, r, r, paint)
        }
    }
}

/** var(--shadow): 0 14px 34px rgba(55,58,55,.11), or 0 18px 42px rgba(0,0,0,.55) in dark mode. */
@Composable
fun Modifier.themeShadow(radius: Dp, pill: Boolean = false): Modifier {
    val p = LocalPwa.current
    return if (p.dark) boxShadow(radius, 18.dp, 42.dp, Color(0x8C000000), pill) else boxShadow(radius, 14.dp, 34.dp, Color(0x1C373A37), pill)
}

/** A bordered box: CSS border 1px var(--line) plus a radius and background. */
@Composable
fun Modifier.box(radius: Dp, background: Color, pill: Boolean = false, border: Color? = LocalPwa.current.line): Modifier {
    val shape = if (pill) CircleShape else RoundedCornerShape(radius)
    var m = this.clip(shape).background(background)
    // A CSS border takes up space: 1px each side on top of the padding inside it.
    if (border != null) m = m.border(1.dp, border, shape).padding(1.dp)
    return m
}

/** A button with no ripple, as a browser button has none. */
fun Modifier.press(enabled: Boolean = true, onClick: () -> Unit): Modifier =
    if (!enabled) this else this.clickable(interactionSource = MutableInteractionSource(), indication = null, onClick = onClick)

// ---- The page background (base.css body and body::before) ----

@Composable
fun Modifier.webPageBackground(): Modifier {
    val p = LocalPwa.current
    val density = LocalDensity.current
    val textures = remember(p.dark, density.density) {
        if (p.dark) listOf(lineTile(35f, 34, Color(0x05FFFFFF), density.density), lineTile(115f, 46, Color(0x03FFFFFF), density.density)) to 0.38f
        else listOf(lineTile(35f, 34, Color(0x0974746E), density.density), lineTile(115f, 46, Color(0x73FFFFFF), density.density)) to 0.75f
    }
    return drawBehind {
        drawRect(p.bg)
        if (p.dark) {
            drawRect(Brush.verticalGradient(0f to Color(0xFF090C0F), 0.45f to Color(0xFF0B0F12), 1f to Color(0xFF07090B)))
        } else {
            drawRect(cssLinear(115f, size, listOf(0f to Color(0xD1FFFFFF), 1f to Color(0xC7ECECE7))))
            val rem = 16.dp.toPx()
            fun glow(x: Float, y: Float, color: Color, radiusRem: Float) {
                val c = Offset(size.width * x, size.height * y)
                drawRect(Brush.radialGradient(listOf(color, color.copy(alpha = 0f)), center = c, radius = radiusRem * rem))
            }
            glow(0.42f, 0.74f, Color(0x38CDCFC8), 18f)
            glow(0.82f, 0.20f, Color(0x57D6D6CE), 20f)
            glow(0.18f, 0.08f, Color(0xEBFFFFFF), 17f)
        }
        textures.first.forEach { drawRect(ShaderBrush(ImageShader(it, TileMode.Repeated, TileMode.Repeated)), alpha = textures.second) }
    }
}

/** CSS linear-gradient(<angle>deg, ...) over a box of [size]. */
fun cssLinear(angle: Float, size: Size, stops: List<Pair<Float, Color>>): Brush {
    val rad = Math.toRadians(angle.toDouble())
    val dx = sin(rad).toFloat()
    val dy = -cos(rad).toFloat()
    val len = abs(size.width * dx) + abs(size.height * dy)
    val c = Offset(size.width / 2, size.height / 2)
    return Brush.linearGradient(*stops.toTypedArray(), start = c - Offset(dx, dy) * (len / 2), end = c + Offset(dx, dy) * (len / 2))
}

/** One tile of linear-gradient(<angle>deg, color 1px, transparent 1px) at background-size [cssPx]. */
private fun lineTile(angle: Float, cssPx: Int, color: Color, density: Float): ImageBitmap {
    val px = (cssPx * density).toInt().coerceAtLeast(1)
    val bitmap = android.graphics.Bitmap.createBitmap(px, px, android.graphics.Bitmap.Config.ARGB_8888)
    val canvas = android.graphics.Canvas(bitmap)
    val rad = Math.toRadians(angle.toDouble())
    val dx = sin(rad).toFloat()
    val dy = -cos(rad).toFloat()
    val len = abs(px * dx) + abs(px * dy)
    val sx = px / 2f - dx * len / 2
    val sy = px / 2f - dy * len / 2
    val band = density
    val shader = android.graphics.LinearGradient(
        sx, sy, sx + dx * len, sy + dy * len,
        intArrayOf(color.toArgb(), color.toArgb(), 0, 0),
        floatArrayOf(0f, band / len, band / len, 1f),
        android.graphics.Shader.TileMode.CLAMP,
    )
    canvas.drawRect(0f, 0f, px.toFloat(), px.toFloat(), android.graphics.Paint().apply { this.shader = shader })
    return bitmap.asImageBitmap()
}

// ---- Icons: the website's inline SVGs, path for path (24 by 24 viewBox) ----

/** One SVG: each path, and whether it is filled rather than stroked. */
class WebIcon(vararg val paths: Pair<String, Boolean>)

private fun s(vararg d: String) = d.map { it to false }.toTypedArray()
private fun circle(cx: Float, cy: Float, r: Float) = "M${cx - r} ${cy}a$r $r 0 1 0 ${2 * r} 0a$r $r 0 1 0 ${-2 * r} 0Z"
private fun rect(x: Float, y: Float, w: Float, h: Float, rx: Float) =
    "M${x + rx} ${y}h${w - 2 * rx}a$rx $rx 0 0 1 $rx ${rx}v${h - 2 * rx}a$rx $rx 0 0 1 ${-rx} ${rx}h${-(w - 2 * rx)}a$rx $rx 0 0 1 ${-rx} ${-rx}v${-(h - 2 * rx)}a$rx $rx 0 0 1 $rx ${-rx}Z"

object Icons {
    val Duas = WebIcon(*s("M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z", "M20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5A2.5 2.5 0 0 1 20 22V5.5Z"))
    val Quran = WebIcon(*s("M12 6.5S9.5 4 6 4a2 2 0 0 0-2 2v11a2 2 0 0 1 2-2c3.5 0 6 2.5 6 2.5", "M12 6.5S14.5 4 18 4a2 2 0 0 1 2 2v11a2 2 0 0 0-2-2c-3.5 0-6 2.5-6 2.5", "M12 6.5V17"))
    val Hadith = WebIcon(*s("M5 4h14v16H5z", "M8 8h8M8 12h8M8 16h5"))
    val Ask = WebIcon(*s("M12 3a7 7 0 0 0-4 12.7V20l4-2 4 2v-4.3A7 7 0 0 0 12 3Z", "M9.5 10a2.5 2.5 0 1 1 4.2 1.8c-.9.7-1.7 1.1-1.7 2.2M12 16h.01"))
    val Prayer = WebIcon(*s("M12 3a9 9 0 1 0 9 9", "M12 7v5l3 2"))
    val Favourites = WebIcon(*s("M20.8 8.6c0 5.4-8.8 10.2-8.8 10.2S3.2 14 3.2 8.6A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.8 1.9Z"))
    val Morning = WebIcon(*s("M4 18h16", "M7 15a5 5 0 0 1 10 0", "M12 3v3M5.6 8.6 7.8 10.8M18.4 8.6 16.2 10.8"))
    val Evening = WebIcon(*s("M18 15.4A7 7 0 0 1 8.6 6a7.6 7.6 0 1 0 9.4 9.4Z", "M4 20h16"))
    val Moods = WebIcon(*s("M5 13c0-5 3-8 7-8s7 3 7 8c0 4-3 7-7 7s-7-3-7-7Z", "M9 12c1 1 2 1.5 3 1.5s2-.5 3-1.5", "M9 9h.01M15 9h.01"))
    val Ruqyah = WebIcon(*s("M12 3 19 6v6c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z", "M9 12h6M12 9v6"))
    val Previous = WebIcon(*s("m15 18-6-6 6-6"))
    val Next = WebIcon(*s("m9 18 6-6-6-6"))
    val Share = WebIcon("M18 8a3 3 0 1 0-2.82-4H15a3 3 0 0 0 .28 1.26L8.92 8.8a3 3 0 1 0 0 6.4l6.36 3.54A3 3 0 1 0 16.72 17l-6.36-3.54a3.05 3.05 0 0 0 0-2.92L16.72 7A2.98 2.98 0 0 0 18 8Z" to true)
    val Copy = WebIcon(*s("M8 8h10v12H8z", "M6 16H4V4h12v2"))
    val ZoomOut = WebIcon(*s(circle(10.5f, 10.5f, 6.5f), "m16 16 5 5M7.5 10.5h6"))
    val ZoomIn = WebIcon(*s(circle(10.5f, 10.5f, 6.5f), "m16 16 5 5M10.5 7.5v6M7.5 10.5h6"))
    val Search = WebIcon(*s(circle(10.5f, 10.5f, 6.5f), "m16 16 5 5"))
    val Chevron = WebIcon(*s("m8 5 7 7-7 7"))
    val Send = WebIcon(*s("m4 12 16-8-5 16-3-6-8-2Z", "m12 14 8-10"))
    val Times = WebIcon(*s(circle(12f, 12f, 9f), "M12 7v5l3 2"))
    val Qibla = WebIcon(*s("m12 2 2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2Z"))
    val Tasbih = WebIcon(*s(circle(12f, 12f, 8f), circle(12f, 4f, 1.6f), circle(20f, 12f, 1.6f), circle(12f, 20f, 1.6f), circle(4f, 12f, 1.6f)))
    val Calendar = WebIcon(*s(rect(3.5f, 5f, 17f, 15.5f, 2.2f), "M3.5 10h17M8 3v4M16 3v4"))
    val Play = WebIcon("M8 5.5v13l10.5-6.5z" to true)
    val Pause = WebIcon("M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z" to true)
    val Forward = WebIcon(*s("m8 5 7 7-7 7"))
    /** The Quran strip's play and share glyphs, stroked like the website's tool buttons. */
    val PlayOutline = WebIcon(*s("M8 5v14l11-7z"))
    val ShareOutline = WebIcon(*s(circle(18f, 5f, 3f), circle(6f, 12f, 3f), circle(18f, 19f, 3f), "M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"))
}

/** An inline SVG at [size], stroked at [stroke] (in viewBox units) with round caps and joins. */
@Composable
fun SvgIcon(icon: WebIcon, size: Dp, color: Color, stroke: Float = 2f, modifier: Modifier = Modifier) {
    val paths = remember(icon) { icon.paths.map { (d, fill) -> PathParser().parsePathString(d).toPath() to fill } }
    Canvas(modifier.size(size)) {
        val scale = this.size.width / 24f
        drawContext.transform.scale(scale, scale, Offset.Zero)
        paths.forEach { (path, fill) ->
            if (fill) drawPath(path, color)
            else drawPath(path, color, style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
    }
}

/** A text glyph centred in a box, for the website's ‹ ⚙ ⌕ ⌂ ☆ ★ buttons. */
@Composable
fun Glyph(text: String, size: TextUnit, color: Color, modifier: Modifier = Modifier) {
    Box(modifier, contentAlignment = Alignment.Center) {
        T(text, size, color, lineHeight = 1.0)
    }
}

/** .icon-button / .tool-button / .star-button: the round bordered button. */
@Composable
fun RoundButton(size: Dp, onClick: () -> Unit, enabled: Boolean = true, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val p = LocalPwa.current
    Box(
        modifier.alpha(if (enabled) 1f else 0.42f).size(size)
            .boxShadow(0.dp, 4.dp, 16.dp, Color(0x14282219), pill = true)
            .box(0.dp, mix(p.paperStrong, 0.86f), pill = true)
            .press(enabled, onClick),
        contentAlignment = Alignment.Center,
    ) { content() }
}
