package org.fortressofmuslim.app.ui.theme

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp

// The PWA's own palette (css/base.css): warm paper, near-black ink, a clear blue accent.
private val Light = lightColorScheme(
    primary = Color(0xFF0D7ABF),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFD6ECFA),
    onPrimaryContainer = Color(0xFF075B91),
    secondary = Color(0xFF245D60),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFD5E8E6),
    onSecondaryContainer = Color(0xFF123E41),
    background = Color(0xFFF3F3F0),
    onBackground = Color(0xFF1F211F),
    surface = Color(0xFFF6F6F2),
    onSurface = Color(0xFF1F211F),
    surfaceVariant = Color(0xFFE8E7E1),
    onSurfaceVariant = Color(0xFF62635F),
    surfaceContainer = Color(0xFFFFFFFF),
    surfaceContainerHigh = Color(0xFFFFFFFF),
    surfaceContainerHighest = Color(0xFFF8F8F5),
    surfaceContainerLow = Color(0xFFF8F8F5),
    surfaceContainerLowest = Color(0xFFFFFFFF),
    outline = Color(0xFFC9C8C1),
    outlineVariant = Color(0x47827968),
)

private val Dark = darkColorScheme(
    primary = Color(0xFF6FB6E8),
    onPrimary = Color(0xFF062B44),
    primaryContainer = Color(0xFF0E3B5A),
    onPrimaryContainer = Color(0xFFB7DCF5),
    secondary = Color(0xFF8FC9C4),
    onSecondary = Color(0xFF0B2D2F),
    secondaryContainer = Color(0xFF1C4447),
    onSecondaryContainer = Color(0xFFD5E8E6),
    background = Color(0xFF080B0D),
    onBackground = Color(0xFFF7F3EA),
    surface = Color(0xFF111518),
    onSurface = Color(0xFFF7F3EA),
    surfaceVariant = Color(0xFF1E2428),
    onSurfaceVariant = Color(0xFFC5BEB1),
    surfaceContainer = Color(0xFF171C20),
    surfaceContainerHigh = Color(0xFF1B2125),
    surfaceContainerHighest = Color(0xFF151A1D),
    surfaceContainerLow = Color(0xFF151A1D),
    surfaceContainerLowest = Color(0xFF111518),
    outline = Color(0xFF3A4247),
    outlineVariant = Color(0x24FFF4DE),
)

/**
 * The PWA's own design tokens (css/base.css), for the parts of the app drawn to match the website:
 * paper and paper-strong surfaces, ink and muted text, the hairline, and the two blues.
 */
data class Pwa(
    val bg: Color,
    val paper: Color,
    val paperStrong: Color,
    val ink: Color,
    val muted: Color,
    val line: Color,
    val accent: Color,
    val accentStrong: Color,
    /** Text on an accent-strong fill (active chips, the mode switch, the favourites button). */
    val onAccentStrong: Color,
    val star: Color,
    val shadow: Color,
    val dark: Boolean,
)

private val PwaLight = Pwa(
    bg = Color(0xFFF3F3F0), paper = Color(0xFFF6F6F2), paperStrong = Color.White,
    ink = Color(0xFF1F211F), muted = Color(0xFF62635F), line = Color(0x47827968),
    accent = Color(0xFF0D7ABF), accentStrong = Color(0xFF075B91), onAccentStrong = Color.White,
    star = Color(0xFFD99A1F), shadow = Color(0x2E373A37), dark = false,
)

private val PwaDark = Pwa(
    bg = Color(0xFF080B0D), paper = Color(0xFF111518), paperStrong = Color(0xFF171C20),
    ink = Color(0xFFF7F3EA), muted = Color(0xFFC5BEB1), line = Color(0x24FFF4DE),
    accent = Color(0xFF6FB6E8), accentStrong = Color(0xFFB7DCF5), onAccentStrong = Color(0xFF062B44),
    star = Color(0xFFE3A93A), shadow = Color(0x8C000000), dark = true,
)

val LocalPwa = staticCompositionLocalOf { PwaLight }

/** Whether the app is drawing dark right now, for things colour schemes don't cover (tajweed). */
val LocalDarkTheme = staticCompositionLocalOf { false }

@Composable
fun FortressTheme(theme: String, content: @Composable () -> Unit) {
    val dark = when (theme) {
        "dark" -> true
        "light" -> false
        else -> isSystemInDarkTheme()
    }
    val scheme = when {
        theme == "dynamic" && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (isSystemInDarkTheme()) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        dark -> Dark
        else -> Light
    }
    val isDark = if (theme == "dynamic") isSystemInDarkTheme() else dark
    val shapes = androidx.compose.material3.Shapes(
        extraSmall = androidx.compose.foundation.shape.RoundedCornerShape(8.dp),
        small = androidx.compose.foundation.shape.RoundedCornerShape(50),
        medium = androidx.compose.foundation.shape.RoundedCornerShape(13.dp),
        large = androidx.compose.foundation.shape.RoundedCornerShape(15.dp),
        extraLarge = androidx.compose.foundation.shape.RoundedCornerShape(18.dp),
    )
    androidx.compose.runtime.CompositionLocalProvider(
        LocalDarkTheme provides isDark,
        LocalPwa provides if (isDark) PwaDark else PwaLight,
    ) {
        MaterialTheme(colorScheme = scheme, shapes = shapes, content = content)
    }
}
