package org.fortressofmuslim.app.ui.components

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.outlined.Article
import androidx.compose.material.icons.outlined.AutoStories
import androidx.compose.material.icons.outlined.Forum
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Mood
import androidx.compose.material.icons.outlined.NightsStay
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material.icons.outlined.StarBorder
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavHostController
import com.caverock.androidsvg.RenderOptions
import com.caverock.androidsvg.SVG
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.fortressofmuslim.app.ui.openTab
import org.fortressofmuslim.app.ui.theme.LocalPwa

// Pieces drawn to match the website (pwa-website/css), so the two apps look like one product.

/** The navigation controller, for the parts of the chrome that navigate on their own (settings, modes). */
val LocalNav = staticCompositionLocalOf<NavHostController?> { null }

/** The website's page background: soft paper light, or a near-black gradient in dark mode (base.css). */
fun Modifier.pageBackground(dark: Boolean, bg: Color): Modifier = drawBehind {
    drawRect(bg)
    if (dark) {
        drawRect(Brush.verticalGradient(0f to Color(0xFF090C0F), 0.45f to Color(0xFF0B0F12), 1f to Color(0xFF07090B)))
    } else {
        val rem = 16.dp.toPx()
        drawRect(Brush.linearGradient(listOf(Color(0xD1FFFFFF), Color(0xC7ECECE7)), start = Offset.Zero, end = Offset(size.width, size.height)))
        fun glow(x: Float, y: Float, color: Color, radiusRem: Float) {
            val c = Offset(size.width * x, size.height * y)
            drawCircle(Brush.radialGradient(listOf(color, Color.Transparent), center = c, radius = radiusRem * rem), radius = radiusRem * rem, center = c)
        }
        glow(0.42f, 0.74f, Color(0x38CDCFC8), 18f)
        glow(0.82f, 0.20f, Color(0x57D6D6CE), 20f)
        glow(0.18f, 0.08f, Color(0xEBFFFFFF), 17f)
    }
}

/** A bordered paper card with the website's soft shadow (.dua-row, .reader-card). */
@Composable
fun Modifier.pwaCard(shape: Shape = RoundedCornerShape(13.dp), strong: Boolean = false, elevation: Dp = 5.dp): Modifier {
    val p = LocalPwa.current
    return this
        .shadow(elevation, shape, ambientColor = p.shadow, spotColor = p.shadow)
        .clip(shape)
        .background(if (strong) p.paperStrong else if (p.dark) p.paper else Color(0xFFF7F7F3))
        .border(1.dp, p.line, shape)
}

/** The website's round outlined button (.icon-button, .tool-button). */
@Composable
fun CircleIconButton(icon: ImageVector, contentDescription: String?, onClick: () -> Unit, size: Dp = 40.dp, tint: Color? = null) {
    val p = LocalPwa.current
    Box(
        Modifier.size(size)
            .shadow(3.dp, CircleShape, ambientColor = p.shadow, spotColor = p.shadow)
            .clip(CircleShape)
            .background(p.paperStrong.copy(alpha = 0.9f))
            .border(1.dp, p.line, CircleShape)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, contentDescription, tint = tint ?: p.accentStrong, modifier = Modifier.size(size * 0.55f))
    }
}

/** The round star toggle the website puts on each dua (.row-star, .star-button). */
@Composable
fun StarButton(active: Boolean, onClick: () -> Unit, size: Dp = 38.dp) {
    val p = LocalPwa.current
    Box(
        Modifier.size(size).clip(CircleShape).border(1.dp, p.line, CircleShape).clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            if (active) Icons.Filled.Star else Icons.Outlined.StarBorder,
            if (active) "Remove from favourites" else "Add to favourites",
            tint = if (active) p.star else p.accentStrong,
            modifier = Modifier.size(size * 0.58f),
        )
    }
}

/** A list row card: title and meta on the left, a trailing control on the right (.dua-row). */
@Composable
fun PwaRow(onClick: () -> Unit, modifier: Modifier = Modifier, content: @Composable RowScope.() -> Unit) {
    Row(
        modifier.fillMaxWidth().pwaCard().clickable(onClick = onClick).padding(start = 15.dp, end = 11.dp, top = 12.dp, bottom = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        content = content,
    )
}

/** Row title and muted meta line, as the website sets them. */
@Composable
fun RowText(title: String, meta: String?, modifier: Modifier = Modifier, titleLines: Int = 1) {
    val p = LocalPwa.current
    Column(modifier) {
        Text(title, color = p.ink, fontSize = 16.sp, fontWeight = FontWeight.Bold, maxLines = titleLines, overflow = TextOverflow.Ellipsis, lineHeight = 21.sp)
        if (!meta.isNullOrBlank()) Text(meta, color = p.muted, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 3.dp))
    }
}

/** Muted section heading with an optional text action on the right (.section-head). */
@Composable
fun SectionHead(text: String, modifier: Modifier = Modifier, action: String? = null, onAction: () -> Unit = {}) {
    val p = LocalPwa.current
    Row(modifier.fillMaxWidth().padding(top = 4.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(text, color = p.muted, fontSize = 14.5.sp, modifier = Modifier.weight(1f))
        if (action != null) Text(action, color = p.accentStrong, fontWeight = FontWeight.Bold, fontSize = 14.5.sp, modifier = Modifier.clip(RoundedCornerShape(6.dp)).clickable(onClick = onAction).padding(6.dp))
    }
}

/** The website's search box: a white rounded field with a blue magnifier (.search-wrap). */
@Composable
fun PwaSearchField(value: String, onValueChange: (String) -> Unit, placeholder: String, modifier: Modifier = Modifier) {
    val p = LocalPwa.current
    val shape = RoundedCornerShape(18.dp)
    Row(
        modifier.fillMaxWidth()
            .shadow(8.dp, shape, ambientColor = p.shadow, spotColor = p.shadow)
            .clip(shape)
            .background(p.paperStrong)
            .border(1.dp, p.line, shape)
            .heightIn(min = 50.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.Search, null, tint = p.accentStrong, modifier = Modifier.padding(start = 12.dp, end = 8.dp).size(24.dp))
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            singleLine = true,
            textStyle = TextStyle(color = p.ink, fontSize = 16.sp),
            cursorBrush = SolidColor(p.accent),
            modifier = Modifier.weight(1f).padding(vertical = 14.dp),
            decorationBox = { inner ->
                Box {
                    if (value.isEmpty()) Text(placeholder, color = p.muted, fontSize = 16.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    inner()
                }
            },
        )
        if (value.isNotEmpty()) {
            Box(Modifier.size(44.dp).clip(CircleShape).clickable { onValueChange("") }, contentAlignment = Alignment.Center) {
                Icon(Icons.Filled.Close, "Clear search", tint = p.muted, modifier = Modifier.size(20.dp))
            }
        } else {
            Spacer(Modifier.width(12.dp))
        }
    }
}

/**
 * A pill filter chip in the website's style (.filter-chip): outlined paper when off, filled blue when
 * on. Named and shaped like Material's so screens use it without other changes.
 */
@Composable
fun FilterChip(
    selected: Boolean,
    onClick: () -> Unit,
    label: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    leadingIcon: (@Composable () -> Unit)? = null,
) {
    val p = LocalPwa.current
    val shape = RoundedCornerShape(50)
    Row(
        modifier
            .clip(shape)
            .background(if (selected) p.accentStrong else p.paperStrong.copy(alpha = 0.88f))
            .border(1.dp, if (selected) p.accentStrong.copy(alpha = 0.6f) else p.line, shape)
            .clickable(onClick = onClick)
            .heightIn(min = 36.dp)
            .padding(horizontal = 12.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        CompositionLocalProvider(
            LocalContentColor provides if (selected) p.onAccentStrong else p.muted,
            LocalTextStyle provides TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Bold),
        ) {
            leadingIcon?.invoke()
            label()
        }
    }
}

private data class Mode(val route: String, val label: String, val icon: ImageVector)

private val modes = listOf(
    Mode("home", "Duas", Icons.Outlined.AutoStories),
    Mode("quran", "Quran", Icons.AutoMirrored.Outlined.MenuBook),
    Mode("hadith", "Hadith", Icons.Outlined.Article),
    Mode("ask", "Ask", Icons.Outlined.Forum),
    Mode("prayer", "Prayer", Icons.Outlined.Schedule),
)

/** The website's switch between Duas, Quran, Hadith, Ask and Prayer (.content-mode-switch). */
@Composable
fun ModeSwitch(current: String, modifier: Modifier = Modifier) {
    val p = LocalPwa.current
    val nav = LocalNav.current
    val shape = RoundedCornerShape(12.dp)
    BoxWithConstraints(modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 4.dp), contentAlignment = Alignment.Center) {
        val showIcons = maxWidth >= 350.dp
        Row(
            Modifier.widthIn(max = 480.dp).fillMaxWidth()
                .clip(shape)
                .background(p.paperStrong.copy(alpha = 0.92f))
                .border(1.dp, p.line, shape)
                .padding(4.dp),
            horizontalArrangement = Arrangement.spacedBy(3.dp),
        ) {
            modes.forEach { m ->
                val active = m.route == current
                val color = if (active) p.onAccentStrong else p.muted
                Row(
                    Modifier.weight(1f).height(41.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (active) p.accentStrong else Color.Transparent)
                        .clickable { if (!active) nav?.openTab(m.route) },
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center,
                ) {
                    if (showIcons) {
                        Icon(m.icon, null, tint = color, modifier = Modifier.size(17.dp))
                        Spacer(Modifier.width(5.dp))
                    }
                    Text(m.label, color = color, fontSize = 13.5.sp, fontWeight = FontWeight.ExtraBold, maxLines = 1, softWrap = false)
                }
            }
        }
    }
}

data class NavItem(val key: String, val label: String, val icon: ImageVector? = null)

/**
 * The website's floating bottom bar (.advanced-bottom-nav), or with [pill] the rounder text-only bar
 * it uses for the prayer tools (.worship-subnav).
 */
@Composable
fun FloatingNav(items: List<NavItem>, selected: String?, onSelect: (String) -> Unit, modifier: Modifier = Modifier, pill: Boolean = false) {
    val p = LocalPwa.current
    val shape = if (pill) RoundedCornerShape(50) else RoundedCornerShape(18.dp)
    Box(modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 10.dp), contentAlignment = Alignment.BottomCenter) {
        Row(
            Modifier.widthIn(max = if (pill) 352.dp else 496.dp).fillMaxWidth()
                .shadow(14.dp, shape, ambientColor = p.shadow, spotColor = p.shadow)
                .clip(shape)
                .background(p.paperStrong.copy(alpha = 0.96f))
                .border(1.dp, p.line, shape)
                .padding(horizontal = if (pill) 5.dp else 6.dp, vertical = 5.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            items.forEach { item ->
                val active = item.key == selected
                if (pill) {
                    Box(
                        Modifier.weight(1f).clip(RoundedCornerShape(50))
                            .background(if (active) p.accentStrong else Color.Transparent)
                            .clickable { onSelect(item.key) }
                            .padding(vertical = 9.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(item.label, color = if (active) p.onAccentStrong else p.muted, fontSize = 12.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                    }
                } else {
                    val color = if (active) p.accentStrong else p.muted
                    Column(
                        Modifier.weight(1f).clip(RoundedCornerShape(12.dp)).clickable { onSelect(item.key) }.padding(vertical = 4.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        if (item.icon != null) Icon(item.icon, null, tint = color, modifier = Modifier.size(21.dp))
                        Text(
                            item.label, color = color, fontSize = 10.5.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                            fontWeight = if (active) FontWeight.ExtraBold else FontWeight.Bold,
                            modifier = Modifier.padding(top = 2.dp),
                        )
                    }
                }
            }
        }
    }
}

val DuasNavItems = listOf(
    NavItem("home", "Home", Icons.Outlined.Home),
    NavItem("favourites", "Favourites", Icons.Outlined.StarBorder),
    NavItem("morning", "Morning", Icons.Outlined.WbSunny),
    NavItem("evening", "Evening", Icons.Outlined.NightsStay),
    NavItem("moods", "Moods", Icons.Outlined.Mood),
    NavItem("ruqyah", "Ruqyah", Icons.Outlined.Shield),
)

/** Times, Qibla, Tasbih and Calendar, the bar the website shows under its Prayer mode. */
@Composable
fun WorshipNav(selected: String, modifier: Modifier = Modifier) {
    val nav = LocalNav.current
    FloatingNav(
        items = listOf(NavItem("prayer", "Times"), NavItem("qibla", "Qibla"), NavItem("tasbih", "Tasbih"), NavItem("calendar", "Calendar")),
        selected = selected,
        onSelect = { if (it != selected) nav?.openTab(it) },
        modifier = modifier,
        pill = true,
    )
}

/** Height to leave under a list so its last row clears a floating bar. */
val FloatingNavClearance = 92.dp

/** Renders the website's SVG artwork from the app's assets, off the main thread, once per size. */
object SvgArt {
    private val cache = HashMap<String, ImageBitmap>()

    fun cached(path: String, width: Int): ImageBitmap? = synchronized(cache) { cache["$path@$width"] }

    suspend fun load(context: Context, path: String, width: Int, height: Int): ImageBitmap? = withContext(Dispatchers.Default) {
        cached(path, width) ?: (rendered(context, path, width) ?: runCatching {
            val svg = context.assets.open(path).use { SVG.getFromInputStream(it) }
            val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
            svg.renderToCanvas(Canvas(bitmap), RenderOptions().viewPort(0f, 0f, width.toFloat(), height.toFloat()))
            bitmap.asImageBitmap()
        }.getOrNull())?.also { synchronized(cache) { cache["$path@$width"] = it } }
    }

    /**
     * The card pictures as Chrome drew them at build time (art/cards-png), when the build had Chrome.
     * Decoded at no more than twice the size asked for, without transparency, to keep memory down.
     */
    private fun rendered(context: Context, path: String, width: Int): ImageBitmap? {
        val name = path.removePrefix("art/cards/").takeIf { it != path }?.removeSuffix(".svg") ?: return null
        return runCatching {
            val asset = "art/cards-png/$name.png"
            val bounds = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.assets.open(asset).use { android.graphics.BitmapFactory.decodeStream(it, null, bounds) }
            var sample = 1
            while (bounds.outWidth / (sample * 2) >= width) sample *= 2
            val options = android.graphics.BitmapFactory.Options().apply {
                inSampleSize = sample
                inPreferredConfig = Bitmap.Config.RGB_565
            }
            context.assets.open(asset).use { android.graphics.BitmapFactory.decodeStream(it, null, options) }?.asImageBitmap()
        }.getOrNull()
    }
}

@Composable
fun rememberSvgArt(path: String, width: Int, height: Int): ImageBitmap? {
    val context = LocalContext.current.applicationContext
    val art by produceState(SvgArt.cached(path, width), path, width, height) {
        if (value == null) value = SvgArt.load(context, path, width, height)
    }
    return art
}

/** The website's logo (icons/logo.svg). */
@Composable
fun Logo(size: Dp = 32.dp) {
    val art = rememberSvgArt("art/logo.svg", 128, 128)
    if (art != null) Image(art, null, Modifier.size(size), contentScale = ContentScale.Fit)
    else Spacer(Modifier.size(size))
}

/**
 * One row of a joined list (.surah-list): paper rows inside a single rounded, outlined box, with a
 * hairline between rows. [first] and [last] round the ends.
 */
@Composable
fun Modifier.groupedRow(first: Boolean, last: Boolean): Modifier {
    val p = LocalPwa.current
    val r = 14.dp
    val shape = RoundedCornerShape(
        topStart = if (first) r else 0.dp, topEnd = if (first) r else 0.dp,
        bottomStart = if (last) r else 0.dp, bottomEnd = if (last) r else 0.dp,
    )
    return this.clip(shape).background(if (p.dark) p.paper else Color(0xFFF7F7F3)).drawBehind {
        val w = 1.dp.toPx()
        drawLine(p.line, Offset(w / 2, 0f), Offset(w / 2, size.height), w)
        drawLine(p.line, Offset(size.width - w / 2, 0f), Offset(size.width - w / 2, size.height), w)
        drawLine(p.line, Offset(0f, w / 2), Offset(size.width, w / 2), w)
        if (last) drawLine(p.line, Offset(0f, size.height - w / 2), Offset(size.width, size.height - w / 2), w)
    }.then(if (first || last) Modifier.border(1.dp, p.line, shape) else Modifier)
}

/** The website's outlined toggle chip (.chip-toggle): tinted blue outline when on. */
@Composable
fun ChipToggle(label: String, selected: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val p = LocalPwa.current
    val shape = RoundedCornerShape(50)
    Box(
        modifier.clip(shape)
            .background(if (selected) p.accent.copy(alpha = 0.15f) else p.paperStrong)
            .border(1.dp, if (selected) p.accentStrong else p.line, shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 8.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(label, color = if (selected) p.accentStrong else p.muted, fontSize = 13.6.sp, fontWeight = FontWeight.Bold, maxLines = 1)
    }
}

/** The filled blue "continue" card (.resume-card). */
@Composable
fun ResumeCard(small: String, title: String, onClick: () -> Unit) {
    val p = LocalPwa.current
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(13.dp)).background(p.accentStrong).clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 13.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(small, color = p.onAccentStrong.copy(alpha = 0.85f), fontSize = 12.sp)
            Text(title, color = p.onAccentStrong, fontSize = 16.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 2.dp))
        }
        Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, null, tint = p.onAccentStrong)
    }
}

/** A number in a tinted circle (.surah-number). */
@Composable
fun NumberBadge(text: String, size: Dp = 35.dp) {
    val p = LocalPwa.current
    Box(Modifier.size(size).clip(CircleShape).background(p.accent.copy(alpha = 0.16f)), contentAlignment = Alignment.Center) {
        Text(text, color = p.accentStrong, fontSize = 13.5.sp, fontWeight = FontWeight.Bold, maxLines = 1)
    }
}

/** The borderless star on Quran rows (.star-toggle). */
@Composable
fun StarToggle(active: Boolean, onClick: () -> Unit) {
    val p = LocalPwa.current
    Box(Modifier.size(38.dp).clip(CircleShape).clickable(onClick = onClick), contentAlignment = Alignment.Center) {
        Icon(
            if (active) Icons.Filled.Star else Icons.Outlined.StarBorder,
            if (active) "Remove from favourites" else "Add to favourites",
            tint = if (active) Color(0xFFD0A215) else p.muted,
            modifier = Modifier.size(22.dp),
        )
    }
}
